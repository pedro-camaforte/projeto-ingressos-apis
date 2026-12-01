import { randomUUIDv7 } from 'node:crypto'
import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core'
import { Role } from '../auth/roles.ts'

export const usersTable = sqliteTable('users', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  name: text().notNull(),
  email: text().unique().notNull(),
  password: text().notNull(),
  role: text({ enum: [Role.ADMIN, Role.USER] }).notNull().default(Role.USER),
})

export type User = typeof usersTable.$inferSelect

export const artistsTable = sqliteTable('artists', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  name: text().notNull(),
  genre: text().notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  registeredAt: text().notNull().$defaultFn(() => new Date().toISOString()),
})

export type Artist = typeof artistsTable.$inferSelect

export const eventsTable = sqliteTable('events', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  slug: text().notNull().unique(),
  name: text().notNull(),
  artistId: text().notNull().references(() => artistsTable.id),
  city: text().notNull(),
  date: text().notNull(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
})

export type Event = typeof eventsTable.$inferSelect
export type NewEvent = typeof eventsTable.$inferInsert

// Ingresso comprado: de qual evento e de quem. Ainda sem rotas: ele nasce na compra.
export const ticketsTable = sqliteTable('tickets', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  eventId: text().notNull().references(() => eventsTable.id),
  userId: text().notNull().references(() => usersTable.id),
  price: integer().notNull(), // em centavos: R$ 150,00 = 15000
  purchasedAt: text().notNull().$defaultFn(() => new Date().toISOString()),
})

export type Ticket = typeof ticketsTable.$inferSelect
