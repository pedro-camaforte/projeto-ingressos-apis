import { randomUUIDv7 } from 'node:crypto'
import { sqliteTable, integer, text, unique } from 'drizzle-orm/sqlite-core'
import { Role } from '../auth/roles.ts'
import { UserStatus } from '../users/user-status.ts'

export const usersTable = sqliteTable('users', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  name: text().notNull(),
  email: text().unique().notNull(),
  password: text().notNull(),
  role: text({ enum: [Role.ADMIN, Role.USER] }).notNull().default(Role.USER),
  status: text({ enum: [UserStatus.ACTIVE, UserStatus.BLOCKED] }).notNull().default(UserStatus.ACTIVE), // o antibot bloqueia, a Carla desbloqueia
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
  // id do local no venues-service (UUID v7). Sem chave estrangeira: o local mora em outro serviço.
  venueId: text(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
})

export type Event = typeof eventsTable.$inferSelect
export type NewEvent = typeof eventsTable.$inferInsert

// O preço de cada setor num evento: o mesmo local recebe shows com preços diferentes.
// name é o nome do setor no layout do venues (ex.: Pista Premium).
export const sectorsTable = sqliteTable('sectors', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  eventId: text().notNull().references(() => eventsTable.id),
  name: text().notNull(),
  price: integer().notNull(), // em centavos: R$ 150,00 = 15000
}, (table) => [unique().on(table.eventId, table.name)])

export type Sector = typeof sectorsTable.$inferSelect

// Uma compra tem um ou mais ingressos
export const purchasesTable = sqliteTable('purchases', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  userId: text().notNull().references(() => usersTable.id),
  purchasedAt: text().notNull().$defaultFn(() => new Date().toISOString()),
})

export type Purchase = typeof purchasesTable.$inferSelect

export const ticketsTable = sqliteTable('tickets', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  purchaseId: text().notNull().references(() => purchasesTable.id),
  eventId: text().notNull().references(() => eventsTable.id),
  seatId: integer().notNull(), // id do assento no venues-service. Sem chave estrangeira, como o venueId
  price: integer().notNull(), // em centavos. O valor pago: não muda se o preço do setor mudar depois
}, (table) => [unique().on(table.eventId, table.seatId)]) // o mesmo lugar não é vendido duas vezes

export type Ticket = typeof ticketsTable.$inferSelect

// Parceiros da API GraphQL. Só o hash da chave fica no banco.
export const partnersTable = sqliteTable('partners', {
  id: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  name: text().notNull(),
  apiKeyHash: text().notNull().unique(),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
})

export type Partner = typeof partnersTable.$inferSelect
