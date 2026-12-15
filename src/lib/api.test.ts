import { describe, expect, it, vi } from 'vitest'
import { ApiError, request, requestMessage, setUnauthorizedHandler } from './api'
import { api } from './endpoints'
import { envelope, mockFetch } from '../test/helpers'

describe('request', () => {
  it('unwraps data, sends cookies, and never sends a token header', async () => {
    const fetchSpy = mockFetch(() => envelope(200, { userId: 'u1' }))

    await expect(request('/api/v1/users/me')).resolves.toEqual({ userId: 'u1' })

    const init = fetchSpy.mock.calls[0][1] as RequestInit
    expect(init.credentials).toBe('include')
    expect(init.headers as Record<string, string>).not.toHaveProperty('Authorization')
    expect(init.headers as Record<string, string>).not.toHaveProperty('X-XSRF-TOKEN')
  })

  it('echoes the XSRF-TOKEN cookie in a header on state-changing requests', async () => {
    document.cookie = 'XSRF-TOKEN=csrf%2Fvalue'
    const fetchSpy = mockFetch(() => envelope(200, null))

    await request('/api/v1/reports', { method: 'POST' })

    const headers = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>
    expect(headers['X-XSRF-TOKEN']).toBe('csrf/value')
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
  })

  it('encodes query params and skips empty ones', async () => {
    const fetchSpy = mockFetch(() => envelope(200, null))

    await request('/api/v1/reports', { method: 'POST', query: { laporan: 'a & b', dosenId: '', program_id: 2 } })

    expect(String(fetchSpy.mock.calls[0][0])).toBe('/api/v1/reports?laporan=a+%26+b&program_id=2')
  })

  it('throws ApiError with the backend message on failure', async () => {
    mockFetch(() => envelope(400, null, 'Wrong Password!'))

    await expect(request('/x')).rejects.toMatchObject({ name: 'ApiError', status: 400, message: 'Wrong Password!' })
  })

  it('calls the unauthorized handler on 401', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    mockFetch(() => envelope(401, null, 'Full authentication is required'))

    await expect(request('/x')).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledOnce()
    setUnauthorizedHandler(null)
  })


  it('reports network failures as status 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(request('/x')).rejects.toMatchObject({ status: 0 })
  })

  it('requestMessage returns the transaction message', async () => {
    mockFetch(() => envelope(200, null, 'Password successfully changed!'))

    await expect(requestMessage('/x', { method: 'PUT' })).resolves.toBe('Password successfully changed!')
  })
})

describe('endpoints', () => {
  it('treats 404 on list endpoints as an empty list', async () => {
    mockFetch(() => envelope(404, null, 'Tugas Akhir Not Found'))

    await expect(api.student.finalProjects()).resolves.toEqual([])
  })

  it('still surfaces other list errors', async () => {
    mockFetch(() => envelope(500, null, 'Internal Server Error'))

    await expect(api.student.reports()).rejects.toThrow('Internal Server Error')
  })

  it('sends the registration form without any role (the server assigns MAHASISWA)', async () => {
    const fetchSpy = mockFetch(() => envelope(200, null, 'User registered successfully'))

    await api.auth.register({ username: 'u', email: 'e@x.com', password: 'p', namaLengkap: 'N', npm: '123456789012', prodi: ['SI'] })

    const sent = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body))
    expect(sent).toMatchObject({ prodi: ['SI'], npm: '123456789012' })
    expect(sent).not.toHaveProperty('role')
  })

  it('sends only the provided final project files as multipart', async () => {
    const fetchSpy = mockFetch(() => envelope(200, {}))
    const file = new File(['x'], 'a.pdf', { type: 'application/pdf' })

    await api.student.updateFinalProject(7, 1, { nilai: file, sertifikat: null })

    const [url, init] = fetchSpy.mock.calls[0]
    expect(String(url)).toBe('/api/v1/final-projects/7?programId=1')
    const form = init?.body as FormData
    expect(form.get('nilai')).toBeInstanceOf(File)
    expect(form.has('sertifikat')).toBe(false)
  })
})

describe('upload progress', () => {
  it('reports progress through XMLHttpRequest and still unwraps the envelope', async () => {
    const sent: Array<{ method: string; url: string; headers: Record<string, string> }> = []
    class FakeXhr {
      upload: { onprogress: ((e: { lengthComputable: boolean; loaded: number; total: number }) => void) | null } = { onprogress: null }
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      status = 0
      statusText = ''
      responseText = ''
      private req = { method: '', url: '', headers: {} as Record<string, string> }
      withCredentials = false
      open(method: string, url: string) { this.req.method = method; this.req.url = url }
      setRequestHeader(key: string, value: string) { this.req.headers[key] = value }
      send() {
        sent.push({ ...this.req, credentials: this.withCredentials } as typeof this.req)
        this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 })
        this.status = 200
        this.responseText = JSON.stringify({ transaction: { status: '200', message: 'Success' }, data: { tugasAkhirId: 9 } })
        this.onload?.()
      }
    }
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    document.cookie = 'XSRF-TOKEN=tok'
    const progress: number[] = []

    const result = await api.student.updateFinalProject(9, 2, {}, (f) => progress.push(f))

    expect(result).toEqual({ tugasAkhirId: 9 })
    expect(progress).toEqual([0.5])
    expect(sent[0]).toMatchObject({ method: 'PUT', url: '/api/v1/final-projects/9?programId=2', headers: { 'X-XSRF-TOKEN': 'tok' }, credentials: true })
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    vi.unstubAllGlobals()
  })
})
