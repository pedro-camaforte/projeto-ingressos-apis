import { status } from '@grpc/grpc-js'
import type { VenuesServiceServer } from './gen/venues.ts'
import { layouts } from './layouts.ts'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Implementa o que o .proto promete: a interface VenuesServiceServer foi gerada a partir dele.
// delayMs simula um venues lento, para ver o deadline do cliente funcionando.
export const createVenuesHandlers = (delayMs: number): VenuesServiceServer => ({
  // Só id, nome e capacidade: quem não vai desenhar o mapa não precisa baixar 10.000 assentos
  getVenue: (call, callback) => {
    const layout = layouts.get(call.request.venueId)

    if (!layout) {
      return callback({ code: status.NOT_FOUND, details: `Local ${call.request.venueId} não encontrado` })
    }

    callback(null, { venueId: layout.venueId, name: layout.name, capacity: layout.seats.length })
  },

  getLayout: async (call, callback) => {
    const { venueId } = call.request

    if (delayMs > 0) {
      await sleep(delayMs)
    }

    // O deadline do cliente acabou: o gRPC cancela a chamada e avisa o servidor. Não adianta responder.
    if (call.cancelled) {
      console.log(`GetLayout(${venueId}) cancelado: o prazo do cliente acabou`)
      return
    }

    const layout = layouts.get(venueId)

    if (!layout) {
      return callback({ code: status.NOT_FOUND, details: `Local ${venueId} não encontrado` })
    }

    callback(null, layout)
  },

  getSeats: (call, callback) => {
    const { venueId, seatIds } = call.request
    const layout = layouts.get(venueId)

    if (!layout) {
      return callback({ code: status.NOT_FOUND, details: `Local ${venueId} não encontrado` })
    }

    callback(null, { seats: layout.seats.filter((seat) => seatIds.includes(seat.id)) })
  },
})
