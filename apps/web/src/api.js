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
  click: (slug) => request('POST', `/events/${slug}/clicks`),
  purchase: (slug, sectors) => request('POST', `/events/${slug}/purchases`, { sectors }),
}

// Rotas da Carla: precisam do login de admin
export const adminApi = {
  updateUserStatus: (id, status) => request('PATCH', `/admin/users/${id}`, { status }),
  listEvents: (page) => request('GET', `/admin/events?page=${page}&limit=20`),
  createEvent: (data) => request('POST', '/admin/events', data),
  updateEvent: (id, data) => request('PATCH', `/admin/events/${id}`, data),
  deleteEvent: (id) => request('DELETE', `/admin/events/${id}`),
  listArtists: (page, limit = 20) => request('GET', `/admin/artists?page=${page}&limit=${limit}`),
  createArtist: (data) => request('POST', '/admin/artists', data),
  updateArtist: (id, data) => request('PATCH', `/admin/artists/${id}`, data),
  listSectors: (eventId) => request('GET', `/admin/events/${eventId}/sectors`),
  createSector: (eventId, data) => request('POST', `/admin/events/${eventId}/sectors`, data),
  updateSector: (eventId, id, data) => request('PATCH', `/admin/events/${eventId}/sectors/${id}`, data),
  deleteSector: (eventId, id) => request('DELETE', `/admin/events/${eventId}/sectors/${id}`),
}
