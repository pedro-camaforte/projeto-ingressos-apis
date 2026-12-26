export const PURCHASE_CREATED = 'purchase.created'

// O contrato com quem consome. Leva o que o e-mail precisa: o worker não acessa o banco da API.
export type PurchaseCreatedMessage = {
  purchaseId: string
  buyer: { name: string; email: string }
  event: { name: string; date: string; city: string }
  tickets: { sector: string; row: string; number: number; price: number }[] // preço em centavos
}
