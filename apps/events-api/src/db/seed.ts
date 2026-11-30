import { db } from './client.ts'
import { usersTable } from './schema.ts'
import { hashPassword } from '../auth/password.ts'
import { Role } from '../auth/roles.ts'

// Cria a Carla, admin da plataforma. Rode uma vez: npm run db:seed
await db.insert(usersTable).values({
  name: 'Carla',
  email: 'carla@ingressos.com.br',
  password: await hashPassword('sua-senha'),
  role: Role.ADMIN,
}).onConflictDoNothing()

console.log('Usuária admin pronta: carla@ingressos.com.br')
