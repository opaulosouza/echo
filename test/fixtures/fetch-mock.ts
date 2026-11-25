import { vi } from 'vitest'

export interface RecordedRequest {
  method: string
  url: URL
  headers: Headers
  body: string | null
}

export type Responder = (request: RecordedRequest) => Response | Promise<Response>

export function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
}

export function emptyResponse(status = 200, headers: Record<string, string> = {}): Response {
  return new Response(null, { status, headers })
}

export function createFetchMock(...responders: Responder[]) {
  const requests: RecordedRequest[] = []
  const queue = [...responders]
  const fetchImpl = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const request: RecordedRequest = {
      method: init.method ?? 'GET',
      url: new URL(
        input instanceof Request ? input.url : input.toString(),
        'http://127.0.0.1:3000',
      ),
      headers: new Headers(init.headers),
      body: typeof init.body === 'string' ? init.body : init.body ? String(init.body) : null,
    }
    requests.push(request)
    const responder = queue.shift()
    if (!responder) throw new Error(`Unexpected request ${request.method} ${request.url}`)
    return responder(request)
  })
  return { fetchImpl: fetchImpl as unknown as typeof fetch, requests, pending: () => queue.length }
}
