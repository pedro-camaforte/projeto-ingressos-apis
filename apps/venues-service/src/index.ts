import { Server, ServerCredentials } from '@grpc/grpc-js'
import { VenuesServiceService } from './gen/venues.ts'
import { createVenuesHandlers } from './venues.handlers.ts'

const PORT = process.env.PORT ?? '50051'
const DELAY_MS = Number(process.env.VENUES_DELAY_MS ?? 0)

const server = new Server()

// Liga o serviço descrito no .proto (VenuesServiceService) à nossa implementação
server.addService(VenuesServiceService, createVenuesHandlers(DELAY_MS))

// Sem TLS: serve para localhost. Em produção, a conexão entre serviços usa TLS.
server.bindAsync(`0.0.0.0:${PORT}`, ServerCredentials.createInsecure(), (error, port) => {
  if (error) {
    console.error(error)
    process.exit(1)
  }

  console.log(`venues-service (gRPC) na porta ${port}`)
})
