# Checklist: API REST de eventos (Aula 2)

Nesta aula, o contrato da Aula 1 ([01-contrato-rest-v1.md](01-contrato-rest-v1.md)) vira código. Marque cada item quando funcionar.

## Já vem pronto no repositório

Não precisa escrever isto. Vale abrir os arquivos para entender o que cada um faz.

| Arquivo | O que faz |
| ------- | --------- |
| `src/index.ts` | sobe o Fastify, liga a validação com zod e registra o login |
| `src/db/schema.ts` | tabelas `users`, `events` e `artists` (Drizzle) |
| `src/db/migrations/` | migrações que criam as tabelas (`npm run db:migrate`) |
| `src/db/seed.ts` | cria a admin Carla (`npm run db:seed`) |
| `src/events/dtos/event.dto.ts` | formatos de entrada e saída do evento (zod) |
| `src/errors/http-errors.ts` | erros 400, 401, 404 e 500: é só dar `throw` |
| `src/utils/slugify.ts` | transforma o nome do evento no `slug` |
| `src/auth/` | login, JWT no cookie `auth-token` e o hook `app.authenticate` |
| `requests.http` | pedidos prontos para testar com a extensão REST Client |

Os arquivos `events.service.ts`, `events.controller.ts` e `public-events.controller.ts` estão vazios: é o que vamos escrever, junto com o registro deles no `index.ts`.

## Service: as regras (`events.service.ts`)

- [ ] `findMany()`: todos os eventos
- [ ] `findOne(id)`: um evento, ou `NotFoundError` (404)
- [ ] `create(data)`: gera o `slug` a partir do nome e recusa slug repetido (`BadRequestError`, 400)
- [ ] `update(id, data)`: recusa corpo vazio (400) e evento inexistente (404)
- [ ] `delete(id)`: remove, ou 404
- [ ] `findManyActive()`: só os eventos ativos, para a parte pública
- [ ] `findActiveBySlug(slug)`: um evento ativo pelo slug, ou 404

## Controller do admin (`events.controller.ts`)

Todas as rotas são privadas: `onRequest: [app.authenticate]`. Sem o cookie do login → 401.

- [ ] `GET /admin/events`: lista os eventos (200)
- [ ] `GET /admin/events/:id`: mostra um evento (200), ou 404
- [ ] `POST /admin/events`: cadastra e responde 201 + `Location`; corpo inválido → 400
- [ ] `PATCH /admin/events/:id`: muda uma parte, por exemplo desativar (200)
- [ ] `DELETE /admin/events/:id`: remove (204)

## Controller público (`public-events.controller.ts`)

Sem login. Quem usa: Ana (app) e Bruno (site).

- [ ] `GET /events`: só os eventos ativos (200)
- [ ] `GET /events/:slug`: um evento pelo slug (200), ou 404 se não existir ou estiver desativado
- [ ] `Cache-Control: public, max-age=60` no evento por slug

## Ligar tudo no `index.ts`

- [ ] `app.register(eventsController, { eventsService })` e o mesmo para o `publicEventsController`
- [ ] Fazer o login no `requests.http` e rodar os pedidos de admin

## Swagger

- [ ] Registrar `@fastify/swagger` (com `transform: jsonSchemaTransform`) e `@fastify/swagger-ui` em `/docs`
- [ ] Abrir `http://localhost:3000/docs`: todas as rotas aparecem, com os schemas de entrada e de resposta

## Sua vez: API de artistas

Mesmo caminho dos eventos: service, controller e registro no `index.ts`.

- [ ] Tabela `artists` (`id`, `name`, `genre`, `registeredAt` preenchido pela API)
- [ ] `GET /admin/artists` e `GET /admin/artists/:id`
- [ ] `POST /admin/artists` (201 + `Location`), `PATCH /admin/artists/:id` e `DELETE /admin/artists/:id`
- [ ] Rotas privadas, como as de eventos
- [ ] Status certos: 200, 201, 204, 400 e 404
- [ ] Tudo aparecendo no `/docs`

## Juntos: o evento aponta para o artista

Agora que o artista existe, o evento deixa de guardar o nome em texto e passa a guardar o `id` do artista (chave estrangeira).

- [ ] Apagar os eventos de teste: com eventos no banco, a coluna nova (`NOT NULL`) não tem valor e a migração falha
- [ ] No `schema.ts`: trocar `artist` por `artistId: text().notNull().references(() => artistsTable.id)`
- [ ] `npm run db:generate` (escolha **criar** a coluna `artistId`) e `npm run db:migrate`
- [ ] No `event.dto.ts`: `artistId: z.uuid()` no POST e `.optional()` no PATCH
- [ ] No service de eventos: artista inexistente → 400 (sem isso, o banco recusa e o cliente recebe 500)
- [ ] No `requests.http`: cadastrar o artista primeiro e usar o `id` dele no evento

## Juntos: remover artista sem apagar o histórico (soft delete)

Quem foi a um show precisa continuar vendo esse show no histórico. Se o artista for banido, ele não pode ser apagado: os eventos dele apontam para ele. Ele só é **desativado**.

- [ ] No `schema.ts`: coluna `active` em `artists` (`integer({ mode: 'boolean' })`, padrão `true`), depois `db:generate` e `db:migrate`
- [ ] No `artist.dto.ts`: tirar o `active` do POST (quem decide é a API, como no evento)
- [ ] No service de artistas: `softDelete(id)`, que só faz `update(id, { active: false })`, no lugar do delete de verdade
- [ ] `DELETE /admin/artists/:id` chama o `softDelete` e responde 204
- [ ] No service de eventos: artista desativado não recebe evento novo → 400
- [ ] Testar: remover o artista, ver que ele continua lá com `active: false` e que o evento dele continua existindo
