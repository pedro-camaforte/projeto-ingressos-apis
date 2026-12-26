const TZ = 'America/Sao_Paulo'
const format = (options) => {
  const formatter = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...options })
  return (iso) => formatter.format(new Date(iso))
}

export const day = format({ day: '2-digit' })
export const month = (iso) => format({ month: 'short' })(iso).replace('.', '')
export const longDate = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const shortDate = format({ day: 'numeric', month: 'short', year: 'numeric' })
export const time = format({ hour: '2-digit', minute: '2-digit' })

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const money = (cents) => brl.format(cents / 100)

// Sem fotos na API: cada evento ganha uma capa própria, sempre a mesma para o mesmo slug
export function coverStyle(slug) {
  let hash = 0
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const palettes = [
    ['#4a0d2b', '#be185d', '#fb923c'], ['#0b2545', '#13629b', '#5eead4'], ['#3b0a0a', '#b45309', '#fde047'],
    ['#052e2b', '#0f766e', '#bef264'], ['#1e1b4b', '#4338ca', '#f472b6'], ['#292524', '#9f1239', '#fda4af'],
  ]
  const [dark, mid, light] = palettes[hash % palettes.length]
  return { '--c1': dark, '--c2': mid, '--c3': light, '--x': `${20 + (hash % 60)}%`, '--r': `${(hash >> 5) % 50 - 25}deg` }
}
