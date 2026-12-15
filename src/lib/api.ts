import type { BaseResponse } from './types'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')

export const SESSION_STORAGE_KEY = 'mbkm.session'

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
}

let onUnauthorized: (() => void) | null = null

/** Registered by the auth provider so an expired token logs the user out everywhere. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export function readStoredToken(): string | null {
  const raw = localStorage.getItem(SESSION_STORAGE_KEY)
  if (!raw) return null
  try {
    return (JSON.parse(raw) as { token?: string }).token ?? null
  } catch {
    return null
  }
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
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = readStoredToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  } else if (options.form) {
    body = options.form
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, options.query), { method: options.method ?? 'GET', headers, body })
  } catch {
    throw new ApiError(0, 'Tidak dapat terhubung ke server. Pastikan backend berjalan.')
  }

  const payload = (await response.json().catch(() => null)) as BaseResponse<T> | null
  const message = payload?.transaction?.message || response.statusText || 'Terjadi kesalahan'

  if (!response.ok) {
    if (response.status === 401 && token) onUnauthorized?.()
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
