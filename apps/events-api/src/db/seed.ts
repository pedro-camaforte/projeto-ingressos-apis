import { db } from './client.ts'
import { partnersTable, usersTable } from './schema.ts'
import { hashApiKey } from '../partners/partners.service.ts'
import { hashPassword } from '../auth/password.ts'
import { Role } from '../auth/roles.ts'

// Cria a Carla (admin), a Ana (compradora), a conta do robô da demo e um parceiro da API GraphQL.
// Pode rodar de novo: quem já existe fica como está. npm run db:seed
await db.insert(usersTable).values({
  name: 'Carla',
  email: 'carla@ingressos.com.br',
  password: await hashPassword('sua-senha'),
  role: Role.ADMIN,
}).onConflictDoNothing()

console.log('Usuária admin pronta: carla@ingressos.com.br')

await db.insert(usersTable).values({
  name: 'Ana',
  email: 'ana@exemplo.com',
  password: await hashPassword('sua-senha'),
  role: Role.USER,
}).onConflictDoNothing()

console.log('Compradora pronta: ana@exemplo.com')

// A conta que o npm run demo:robot usa para clicar rápido demais e ser bloqueada
await db.insert(usersTable).values({
  name: 'Robô',
  email: 'robo@exemplo.com',
  password: await hashPassword('sua-senha'),
  role: Role.USER,
}).onConflictDoNothing()

console.log('Robô da demo pronto: robo@exemplo.com')

// Em produção, a chave seria aleatória e entregue uma vez só ao parceiro
await db.insert(partnersTable).values({
  name: 'Portal de Agenda SP',
  apiKeyHash: hashApiKey('chave-do-portal'),
}).onConflictDoNothing()

console.log('Parceiro pronto: Portal de Agenda SP')
