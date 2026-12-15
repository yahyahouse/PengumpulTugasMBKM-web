import { describe, expect, it, vi } from 'vitest'
import { ApiError, SESSION_STORAGE_KEY, request, requestMessage, setUnauthorizedHandler } from './api'
import { api } from './endpoints'
import { envelope, mockFetch } from '../test/helpers'

describe('request', () => {
  it('unwraps data and sends the stored bearer token', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 'abc' }))
    const fetchSpy = mockFetch(() => envelope(200, { userId: 'u1' }))

    await expect(request('/api/v1/users/me')).resolves.toEqual({ userId: 'u1' })

    const init = fetchSpy.mock.calls[0][1] as RequestInit
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc')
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

  it('calls the unauthorized handler on 401 when a token was sent', async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token: 'expired' }))
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    mockFetch(() => envelope(401, null, 'Full authentication is required'))

    await expect(request('/x')).rejects.toBeInstanceOf(ApiError)
    expect(handler).toHaveBeenCalledOnce()
    setUnauthorizedHandler(null)
  })

  it('does not log out on 401 from an anonymous call such as a failed login', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    mockFetch(() => envelope(401, null, 'Invalid password'))

    await expect(request('/api/v1/auth/login', { method: 'POST', json: {} })).rejects.toThrow('Invalid password')
    expect(handler).not.toHaveBeenCalled()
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
