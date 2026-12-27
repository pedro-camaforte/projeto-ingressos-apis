const KEY = 'ingressos:visitor'

// Um id por navegador, mesmo sem login
export function visitorId() {
  let id = localStorage.getItem(KEY)
  if (!id) {
    id = `site-${crypto.randomUUID().slice(0, 8)}`
    localStorage.setItem(KEY, id)
  }
  return id
}
