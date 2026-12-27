export const CLICKS_TOPIC = 'cliques'
export const BLOCKS_TOPIC = 'bloqueios'

// O contrato com quem lê os cliques
export type ClickMessage = {
  userId: string
  event: string // slug do evento
  at: string // quando a API recebeu o clique (ISO)
}
