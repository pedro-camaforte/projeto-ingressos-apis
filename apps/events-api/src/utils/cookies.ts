// Lê um cookie pelo nome a partir do cabeçalho "Cookie: a=1; auth-token=xyz"
export function getCookie(header: string | undefined, name: string): string | undefined {
  for (const pair of header?.split(';') ?? []) {
    const [key, ...rest] = pair.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return undefined
}

type CookieOptions = {
  maxAge: number // em segundos
  secure: boolean // só viaja por HTTPS
}

// Monta o valor do cabeçalho Set-Cookie
export function serializeCookie(name: string, value: string, { maxAge, secure }: CookieOptions): string {
  const cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax`
  return secure ? `${cookie}; Secure` : cookie
}
