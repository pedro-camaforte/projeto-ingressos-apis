import { db } from './client.ts'
import { partnersTable, usersTable } from './schema.ts'
import { hashApiKey } from '../partners/partners.service.ts'
import { hashPassword } from '../auth/password.ts'
import { Role } from '../auth/roles.ts'

// Cria a Carla, admin da plataforma, e um parceiro da API GraphQL. Rode uma vez: npm run db:seed
await db.insert(usersTable).values({
  name: 'Carla',
  email: 'carla@ingressos.com.br',
  password: await hashPassword('sua-senha'),
  role: Role.ADMIN,
}).onConflictDoNothing()

console.log('Usuária admin pronta: carla@ingressos.com.br')

// Em produção, a chave seria aleatória e entregue uma vez só ao parceiro
await db.insert(partnersTable).values({
  name: 'Portal de Agenda SP',
  apiKeyHash: hashApiKey('chave-do-portal'),
}).onConflictDoNothing()

console.log('Parceiro pronto: Portal de Agenda SP')
