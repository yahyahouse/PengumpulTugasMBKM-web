import { vi } from 'vitest'

export function envelope(status: number, data: unknown, message = status < 400 ? 'Success' : 'Error') {
  return new Response(JSON.stringify({ transaction: { transactionId: null, status: String(status), message }, data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** Replaces fetch; each call is answered by the handler. Returns the spy for assertions. */
export function mockFetch(handler: (url: string, init: RequestInit) => Response) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => handler(String(input), init ?? {}))
}
