import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'

// Caminho relativo à pasta do app (apps/events-api). O arquivo é criado na primeira conexão.
export const DB_FILE = 'src/db/database.sqlite'

export const db = drizzle({ client: new Database(DB_FILE) })

// Tipo do banco, para quem recebe o db por parâmetro (ex.: os services)
export type Db = typeof db
