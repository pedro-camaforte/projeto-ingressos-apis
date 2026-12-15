import DataLoader from 'dataloader'
import type { Venue } from '../gen/venues.ts'
import type { VenuesClient } from './venues.client.ts'

export const createVenuesLoaders = (venuesClient: VenuesClient) => ({
  // Sem chamada em lote no venues: o ganho é não repetir local. Se um falhar, só ele vem com erro.
  venue: new DataLoader<string, Venue | null>(async (venueIds) =>
    Promise.all(venueIds.map((venueId) => venuesClient.findVenue(venueId).catch((error: Error) => error)))
  ),
})
