import { createTransport } from 'nodemailer'
import { z } from 'zod'

// O que este worker espera receber. Se vier diferente, tentar de novo não resolve.
export const PurchaseCreatedMessage = z.object({
  purchaseId: z.uuid(),
  buyer: z.object({ name: z.string(), email: z.email() }),
  event: z.object({ name: z.string(), date: z.string(), city: z.string() }),
  tickets: z.array(z.object({
    sector: z.string(),
    row: z.string(),
    number: z.int(),
    price: z.int(), // em centavos
  })).min(1),
})
export type PurchaseCreatedMessage = z.infer<typeof PurchaseCreatedMessage>

// Mailpit: um servidor de e-mail de teste. Nada sai da máquina; os e-mails aparecem em localhost:8025.
const transport = createTransport({
  host: process.env.SMTP_HOST ?? 'localhost',
  port: Number(process.env.SMTP_PORT ?? 1025),
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10_000,
})

const formatPrice = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const formatDate = (date: string) =>
  new Date(date).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })

export const sendPurchaseEmail = async ({ purchaseId, buyer, event, tickets }: PurchaseCreatedMessage) => {
  const total = tickets.reduce((sum, { price }) => sum + price, 0)

  await transport.sendMail({
    from: 'Ingressos <nao-responda@ingressos.com.br>',
    to: buyer.email,
    subject: `Seus ingressos: ${event.name}`,
    text: [
      `Oi, ${buyer.name}! Sua compra foi confirmada.`,
      '',
      `Evento: ${event.name}`,
      `Data: ${formatDate(event.date)}`,
      `Cidade: ${event.city}`,
      '',
      ...tickets.map(({ sector, row, number, price }) =>
        `${sector}, fileira ${row}, assento ${number}: ${formatPrice(price)}`),
      '',
      `Total: ${formatPrice(total)}`,
      `Compra: ${purchaseId}`,
    ].join('\n'),
  })
}
