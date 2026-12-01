import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'

// O mesmo banco da events-api: as duas APIs mostram os mesmos dados.
// Rode antes o npm run db:migrate (ele cria o arquivo).
const DB_FILE = fileURLToPath(new URL('../../events-api/src/db/database.sqlite', import.meta.url))

export const db = drizzle({ client: new Database(DB_FILE, { fileMustExist: true }) })
