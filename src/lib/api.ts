import type { BaseResponse } from './types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

/** Non-secret profile of the signed-in user, for rendering. The session itself is an HttpOnly cookie. */
export const SESSION_STORAGE_KEY = 'mbkm.profile'

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type Query = Record<string, string | number | null | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Query
  json?: unknown
  form?: FormData
  /** Upload progress in 0..1. Uses XMLHttpRequest, since fetch cannot report upload progress. */
  onUploadProgress?: (fraction: number) => void
}

interface RawResponse {
  ok: boolean
  status: number
  statusText: string
  body: unknown
}

async function viaFetch(url: string, init: RequestInit): Promise<RawResponse> {
  const response = await fetch(url, init)
  return { ok: response.ok, status: response.status, statusText: response.statusText, body: await response.json().catch(() => null) }
}

function viaXhr(url: string, init: RequestInit, onProgress: (fraction: number) => void): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(init.method ?? 'GET', url)
    xhr.withCredentials = true
    for (const [key, value] of Object.entries(init.headers as Record<string, string>)) xhr.setRequestHeader(key, value)
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total)
    xhr.onload = () => {
      let body: unknown = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        body = null
      }
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, statusText: xhr.statusText, body })
    }
    xhr.onerror = () => reject(new TypeError('Network error'))
    xhr.send((init.body as XMLHttpRequestBodyInit | undefined) ?? null)
  })
}

let onUnauthorized: (() => void) | null = null

/** Registered by the auth provider so an expired session logs the user out everywhere. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

function readCookie(name: string): string | null {
  const match = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null
}

function buildUrl(path: string, query?: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') params.append(key, String(value))
  }
  const qs = params.toString()
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`
}

/**
 * Calls the backend and returns its BaseResponse envelope.
 * Throws ApiError carrying the backend's transaction message on any non-2xx status.
 */
async function send<T>(path: string, options: RequestOptions): Promise<{ data: T; message: string }> {
  const method = options.method ?? 'GET'
  const headers: Record<string, string> = { Accept: 'application/json' }
  // Double-submit CSRF: the backend checks this header against the XSRF-TOKEN cookie on state-changing requests.
  const csrf = method === 'GET' ? null : readCookie(CSRF_COOKIE)
  if (csrf) headers[CSRF_HEADER] = csrf

  let body: BodyInit | undefined
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  } else if (options.form) {
    body = options.form
  }

  const url = buildUrl(path, options.query)
  // include: send the HttpOnly session cookie even when VITE_API_BASE_URL points at another origin.
  const init: RequestInit = { method, headers, body, credentials: 'include' }
  let response: RawResponse
  try {
    response = options.onUploadProgress ? await viaXhr(url, init, options.onUploadProgress) : await viaFetch(url, init)
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend berjalan.')
  }

  const payload = response.body as BaseResponse<T> | null
  const message = payload?.transaction?.message || response.statusText || 'Terjadi kesalahan'

  if (!response.ok) {
    if (response.status === 401) onUnauthorized?.()
    throw new ApiError(response.status, message)
  }

  return { data: (payload?.data ?? null) as T, message }
}

/** Resolves to the envelope's data. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  return (await send<T>(path, options)).data
}

/** Resolves to the envelope's message, for endpoints that return no data. */
export async function requestMessage(path: string, options: RequestOptions = {}): Promise<string> {
  return (await send<unknown>(path, options)).message
}
