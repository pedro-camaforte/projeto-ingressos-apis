import DataLoader from 'dataloader'
import type { Event } from '../db/schema.ts'
import type { EventsService } from './events.service.ts'

export const createEventsLoaders = (eventsService: EventsService) => ({
  eventsByArtist: new DataLoader<string, Event[]>(async (artistIds) => {
    const events = await eventsService.findManyActiveByArtistIds(artistIds)
    return artistIds.map((artistId) => events.filter((event) => event.artistId === artistId))
  }),
})
