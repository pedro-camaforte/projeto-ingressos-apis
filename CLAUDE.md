# Plataforma de Ingressos: instruções para o agente do aluno

Este repositório é o projeto do curso **Comunicação e Design de APIs**. Quem está pedindo ajuda é um aluno que acompanha as aulas. Fale em português.

O projeto já vem pronto: nas aulas, o professor passa pelos arquivos e explica cada um. O aluno roda, lê, testa e faz mudanças para aprender.

## "Configura o projeto para mim"

1. **Proteja o trabalho do aluno.** Rode `git status`. Se houver mudanças, **pergunte antes** de qualquer passo que mexa nelas. Nunca use `git reset --hard`, `git checkout -- .` ou `git clean` sem o aluno pedir com todas as letras.
2. **Confira o Node.** Precisa ser 26 ou mais novo (`node -v`). Se o aluno usa nvm: `nvm install && nvm use` (o `.nvmrc` diz a versão).
3. **Instale e prepare o banco.** Se já existir um `database.sqlite`, avise que os dados de teste serão apagados antes de recriar:
   ```bash
   npm install
   cp -n apps/events-api/.env.example apps/events-api/.env
   rm -f apps/events-api/src/db/database.sqlite
   npm run db:migrate && npm run db:seed
   ```
4. **Suba e teste.**
   ```bash
   npm run dev:events
   ```
   O servidor fica em `http://localhost:3000`, com a documentação em `/docs`. O login da admin (Carla) está no `apps/events-api/requests.http`. Se a porta estiver em uso, outro servidor do projeto está rodando: peça para o aluno fechar.

## Ajudando o aluno

- Quando ele perguntar como algo funciona, explique seguindo o caminho do pedido: `index.ts` → controller → DTO (zod) → service → Drizzle.
- Quando ele quiser mudar ou acrescentar algo, explique o conceito e dê uma dica do caminho primeiro. Mostre o código pronto só se ele pedir ou se continuar travado.
- Código diferente do professor não é erro, se funcionar e seguir as mesmas camadas.

## `apps/bad-events-api`: não use como referência

É a mesma API de eventos com rotas feitas **de propósito** fora do REST (verbos no endereço, POST para tudo, id no cabeçalho, sempre 200 com o erro no corpo, GET que remove), para comparar com a `events-api` na aula. Ela usa o mesmo banco e os mesmos services da `events-api`: só as rotas mudam. Nunca copie código dela nem sugira os padrões dela. Se o aluno perguntar por que algo ali está errado, explique e aponte o equivalente correto na `events-api`.

## O projeto

- **Stack:** TypeScript, Node 26, Fastify 5, SQLite com Drizzle ORM (1.0), zod 4, npm workspaces.
- **Pastas:** `apps/events-api` (API REST e o GraphQL dos parceiros em `src/graphql/`), `apps/bad-events-api` (o contraexemplo), `apps/venues-service` (serviço de locais, gRPC), `apps/notifications-worker` (envia o e-mail da compra, consumindo o RabbitMQ), `apps/clicks-worker` (antibot, lendo o Kafka), `apps/web` (site em Vue, com a administração em `/admin`), `proto/` (contratos .proto), `demos/` (o robô que simula a abertura da venda e o replay dos cliques, fora do projeto).
- **gRPC:** o `.proto` fica em `proto/`; o código gerado vai para `src/gen/` dos dois apps (`npm run proto:generate`, configurado em `buf.gen.yaml`). Nunca edite `src/gen/` à mão: mude o `.proto` e gere de novo. O mapa de assentos (`GET /events/:slug/seats`) precisa do `venues-service` no ar (`npm run dev:venues`).
- **Compra:** ingresso não tem CRUD: ele nasce na compra (`POST /events/:slug/purchases` com `sectors: [{ id, seatIds }]`, precisa de login). Uma compra (`purchases`) tem um ou mais ingressos (`tickets`), um por assento. O assento mora no `venues-service`: a API confere com o `GetSeats` (gRPC), então a compra precisa dele no ar (senão, 503). O preço é do setor em cada evento (`sectors`), que a Carla cadastra em `POST /admin/events/:id/sectors` com o mesmo nome do setor no layout; o ingresso guarda o valor pago. O cliente manda os assentos agrupados por setor, e a API confere se cada um é daquele setor (400). Um lugar não é vendido duas vezes: a transação confere (409) e o banco garante com `unique(eventId, seatId)`.
- **Mensageria:** a `events-api` publica `purchase.created` na exchange `ingressos` (topic) e não conhece as filas. O `notifications-worker` cria a fila `emails` (quorum, com o delayed retry nativo do RabbitMQ 4.3+: espera linear de 5, 10 e 15 s) e a `emails.dlq`. Falha no envio: `reject` com requeue (o `nack` não conta como falha e a mensagem nunca chegaria na DLQ). Formato inválido: `reject` sem requeue, direto para a DLQ. O ack só vem depois do e-mail enviado. Entrega é "pelo menos uma vez": um e-mail pode sair repetido. Publicar depois de gravar no banco tem uma janela de perda; a solução é o outbox, que não está implementado. Testes em `apps/events-api/purchases.http`. Precisa de Docker (`docker compose up -d`).
- **Cliques (Kafka):** `POST /events/:slug/clicks` (só logado) publica no tópico `cliques` (chave = id do usuário) e responde 202, sem tocar no banco. A tentativa de compra também publica um clique. O `clicks-worker/src/antibot.ts` lê no grupo `antibot` e publica em `bloqueios` quem passa de 20 cliques em 5 s. A API lê esse aviso (`blocks.consumer.ts`) e grava `users.status = blocked`; a compra confere o status no banco e responde 403. O Kafka só leva o aviso: o estado fica no banco. A admin desbloqueia com `PATCH /admin/users/:id`. O painel (`GET /admin/clicks/live`, SSE) lê no grupo `painel`, dentro da própria API. Os tópicos precisam existir: `npm run kafka:topics`. Com o Kafka fora, a API continua no ar e os cliques podem se perder. Não troque o `node --import tsx/esm` da `events-api` por `tsx`: o cliente do Kafka quebra.
- **Acesso:** `app.authenticate` exige login; `app.authenticateAdmin` exige admin (rotas `/admin`).
- **Camadas:** controller (plugin Fastify) → service (regras, recebe o `db`) → Drizzle.
- **GraphQL:** API só de leitura para parceiros, com Mercurius (plugin do Fastify). O contrato fica num arquivo só, `src/graphql/schema.graphql`. A lógica fica em cada módulo: `events.resolvers.ts` e `events.loaders.ts` (o mesmo em `artists/`; só loader em `venues/` e `tickets/`). `src/graphql/` tem ainda `graphql.controller.ts` (registra o Mercurius e junta os resolvers dos módulos com `mergeResolvers`) e `graphql.context.ts` (quem está pedindo e os DataLoaders, criados a cada requisição). Os resolvers chamam os mesmos services do REST. `createArtist` é uma mutation de exemplo, só admin. Parceiro manda `Authorization: Bearer <chave>` (o seed cria a `chave-do-portal`); a Carla usa o cookie do login. `ticketsSold` e `revenue` só para admin. Limite de profundidade 7. Testes em `apps/events-api/graphql.http` (cada pedido precisa de `Content-Type: application/json`) e no GraphiQL (`/graphiql`).
- **Comandos da raiz:** `npm run dev:events`, `npm run dev:bad`, `npm run dev:venues`, `npm run dev:notifications`, `npm run dev:web`, `npm run kafka:topics`, `npm run dev:antibot`, `npm run demo:robot`, `npm run demo:report`, `npm run proto:generate`, `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run typecheck`.
- **Drizzle:** está na versão 1.0. Consulte a documentação atual em orm.drizzle.team antes de sugerir código, porque a sintaxe mudou em relação à 0.x.
