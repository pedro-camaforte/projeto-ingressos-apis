export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function request(method, path, body) {
  let response

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Sem conexão com o servidor.')
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Sem JSON, quem respondeu foi o proxy do Vite: a events-api está fora
    throw new ApiError(data ? response.status : 0, data?.message ?? 'O servidor não respondeu.')
  }

  return data
}

export const api = {
  login: (email, password) => request('POST', '/auth/login', { email, password }),
  listEvents: () => request('GET', '/events'),
  findEvent: (slug) => request('GET', `/events/${slug}`),
  listSectors: (slug) => request('GET', `/events/${slug}/sectors`),
  findSeatMap: (slug) => request('GET', `/events/${slug}/seats`),
  purchase: (slug, sectors) => request('POST', `/events/${slug}/purchases`, { sectors }),
}
