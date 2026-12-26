import { credentials, Metadata, status, type ServiceError } from '@grpc/grpc-js'
import { VenuesServiceClient, type Layout, type Seat, type Venue } from '../gen/venues.ts'
import { GatewayTimeoutError, InternalServerError, NotFoundError, ServiceUnavailableError } from '../errors/http-errors.ts'

// Prazo de cada chamada ao venues. Sem deadline, um venues travado deixaria a Ana esperando para sempre.
const DEADLINE_MS = 2000

export class VenuesClient {
  private readonly client: VenuesServiceClient

  constructor(address: string) {
    // Cliente gerado a partir do .proto. Sem TLS: serve para localhost.
    this.client = new VenuesServiceClient(address, credentials.createInsecure(), {
      // Se o venues cair, tenta reconectar a cada 1 a 2 s (o padrão vai crescendo até 2 min)
      'grpc.initial_reconnect_backoff_ms': 1000,
      'grpc.max_reconnect_backoff_ms': 2000,
    })
  }

  // O local existe? Devolve null quando o venues responde NOT_FOUND.
  findVenue(venueId: string): Promise<Venue | null> {
    const deadline = Date.now() + DEADLINE_MS

    return new Promise((resolve, reject) => {
      this.client.getVenue({ venueId }, new Metadata(), { deadline }, (error, venue) => {
        if (error?.code === status.NOT_FOUND) {
          return resolve(null)
        }

        if (error) {
          return reject(toHttpError(error, venueId))
        }

        resolve(venue)
      })
    })
  }

  getLayout(venueId: string): Promise<Layout> {
    const deadline = Date.now() + DEADLINE_MS

    return new Promise((resolve, reject) => {
      this.client.getLayout({ venueId }, new Metadata(), { deadline }, (error, layout) => {
        if (error) {
          return reject(toHttpError(error, venueId))
        }

        resolve(layout)
      })
    })
  }

  // Só os assentos pedidos. Os que não existem não voltam.
  findSeats(venueId: string, seatIds: number[]): Promise<Seat[]> {
    const deadline = Date.now() + DEADLINE_MS

    return new Promise((resolve, reject) => {
      this.client.getSeats({ venueId, seatIds }, new Metadata(), { deadline }, (error, response) => {
        if (error) {
          return reject(toHttpError(error, venueId))
        }

        resolve(response.seats)
      })
    })
  }
}

// O gRPC tem os seus próprios status. Para a Ana, que fala REST, viram status HTTP.
const toHttpError = (error: ServiceError, venueId: string) => {
  switch (error.code) {
    case status.NOT_FOUND:
      return new NotFoundError(`Local ${venueId} não encontrado`)
    case status.DEADLINE_EXCEEDED:
      return new GatewayTimeoutError('O serviço de locais não respondeu a tempo')
    case status.UNAVAILABLE:
      return new ServiceUnavailableError('O serviço de locais está fora do ar')
    default:
      return new InternalServerError('Erro ao falar com o serviço de locais')
  }
}
