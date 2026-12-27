# Plataforma de Ingressos

Projeto do curso **Comunicação e Design de APIs**. Ao longo do curso, construímos uma plataforma de venda de ingressos para shows, uma peça por aula, usando REST, gRPC, GraphQL e mensageria.

Quem usa a plataforma:

- **Ana** compra pelo app no celular.
- **Bruno** compra pelo site.
- **Carla** é admin da plataforma: cadastra e mantém os eventos.

## O que você precisa

| Ferramenta | Versão | Para quê |
| ---------- | ------ | -------- |
| Node.js    | 26 (LTS) ou mais nova | rodar o projeto |
| npm        | vem junto com o Node | instalar os pacotes |
| Git        | qualquer uma recente | clonar o repositório |
| Docker     | qualquer uma recente | rodar o RabbitMQ e o Mailpit (compra de ingresso) e o Kafka (cliques) |

TypeScript **não** precisa ser instalado na máquina: ele vem como pacote do projeto (passo 4).

## 1. Instalar o Node.js

Primeiro, veja se você já tem:

```bash
node -v
```

Se aparecer `v26.x.x` ou maior, pule para o passo 2. Se aparecer um número menor, ou "command not found", instale como explicado abaixo.

### macOS e Linux (recomendado: nvm)

O [nvm](https://github.com/nvm-sh/nvm) deixa você ter várias versões do Node e trocar entre elas.

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

Feche e abra o terminal de novo. Depois:

```bash
nvm install 26
nvm use 26
```

> Dentro da pasta do projeto, basta rodar `nvm use`: o arquivo `.nvmrc` já diz qual versão usar.

### Windows

Opção 1: baixe o instalador **LTS** em [nodejs.org](https://nodejs.org) e siga o assistente.

Opção 2: use o [nvm-windows](https://github.com/coreybutler/nvm-windows/releases) e depois rode:

```powershell
nvm install 26
nvm use 26
```

### Conferir

```bash
node -v   # v26.x.x
npm -v    # 11.x ou maior
```

## 2. Clonar o repositório

```bash
git clone <URL-DO-REPOSITORIO>
cd projeto-ingressos-apis
```

## 3. Instalar os pacotes

Usamos o **npm**, que já vem com o Node.

```bash
npm install
```

Esse comando lê o `package.json` e baixa tudo para a pasta `node_modules/`, inclusive o TypeScript.

> Prefere Yarn ou pnpm? Funciona (`yarn` ou `pnpm install`), mas as aulas usam npm. O arquivo de travamento de versões é o `package-lock.json`.

## 4. Como o projeto está organizado

O repositório é um **monorepo**: vários serviços na mesma pasta, cada um em `apps/`. O `npm install` da raiz instala as dependências de todos (recurso de *workspaces* do npm).

```text
projeto-ingressos-apis/
├── apps/
│   ├── events-api/        API de eventos: REST para a Carla e o público, GraphQL para os parceiros
│   │   ├── src/
│   │   │   ├── db/        conexão com o SQLite (Drizzle), tabelas (eventos, artistas, setores, compras, ingressos, usuários, parceiros) e migrations/
│   │   │   ├── auth/      login (JWT no cookie auth-token) e o hook authenticate das rotas privadas
│   │   │   ├── events/    controllers (admin e público), service (regras), dtos/ e os resolvers e loaders do GraphQL
│   │   │   ├── artists/   mesma estrutura, para os artistas (com a mutation de exemplo do GraphQL)
│   │   │   ├── errors/    erros HTTP (400, 401, 403, 404, 409, 500, 503, 504)
│   │   │   ├── sectors/   o preço de cada setor em cada evento
│   │   │   ├── purchases/ a compra: grava os ingressos e publica purchase.created
│   │   │   ├── messaging/ conexão com o RabbitMQ e publicação das mensagens
│   │   │   ├── clicks/    cliques no Kafka: publica, lê os avisos de bloqueio e alimenta o painel ao vivo
│   │   │   ├── users/     status do usuário: bloqueado não compra
│   │   │   ├── tickets/   vendidos e receita por evento (campos de admin no GraphQL)
│   │   │   ├── partners/  parceiros e as chaves de API deles
│   │   │   ├── venues/    cliente gRPC do venues-service e o formato do layout (dtos/)
│   │   │   ├── pagination/ ?page e ?limit das listas do admin, e o formato da resposta paginada
│   │   │   ├── gen/       código gerado a partir de proto/venues.proto (não edite)
│   │   │   ├── utils/     funções auxiliares (slugify, cookies)
│   │   │   ├── graphql/   schema.graphql (o contrato), registro do Mercurius e o context (quem pede e os DataLoaders)
│   │   │   └── index.ts   sobe o servidor Fastify
│   │   ├── drizzle.config.ts
│   │   ├── requests.http  pedidos REST para testar no VS Code (extensão REST Client)
│   │   ├── graphql.http   consultas GraphQL, também pelo REST Client
│   │   └── purchases.http setores e compra de ingresso
│   ├── bad-events-api/    a mesma API de eventos com rotas fora do REST, só para comparar (não copie)
│   ├── notifications-worker/  consome as compras do RabbitMQ e envia o e-mail
│   │   └── src/
│   │       ├── topology.ts         exchange, fila (com retry) e DLQ
│   │       ├── emails.consumer.ts  consome, confirma (ack) e trata as falhas
│   │       ├── purchase-email.ts   formato da mensagem e o envio do e-mail
│   │       └── index.ts            conecta no RabbitMQ (sem porta HTTP)
│   ├── clicks-worker/     lê os cliques do Kafka
│   │   └── src/
│   │       ├── kafka.ts            tópicos e o consumidor (grupo e offset)
│   │       ├── topics.ts           cria os tópicos
│   │       └── antibot.ts          avisa quem clica rápido demais
│   ├── web/               site em Vue: busca, mapa de assentos, compra e a administração em /admin (só para ver a API em uso)
│   └── venues-service/    serviço de locais (gRPC): o layout de assentos de cada local
│       └── src/
│           ├── gen/                código gerado a partir de proto/venues.proto (não edite)
│           ├── layouts.ts          os locais e os layouts, em memória (ids UUID v7 fixos)
│           ├── venues.handlers.ts  implementa o GetVenue, o GetLayout e o GetSeats do .proto
│           └── index.ts            sobe o servidor gRPC
├── proto/                 contratos .proto, usados por quem chama e por quem responde
├── compose.yaml           RabbitMQ, Kafka e Mailpit (servidor de e-mail de teste)
├── buf.gen.yaml           diz para onde vai o código gerado a partir do proto/
├── benchmarks/            teste REST × gRPC da aula de gRPC (precisa de Go, fora do fluxo do curso)
├── demos/                 robô que simula a abertura da venda e o replay dos cliques (fora do projeto)
└── package.json           workspaces e scripts da raiz
```

| Arquivo / pacote | Papel |
| ---------------- | ----- |
| `typescript`     | o compilador (`tsc`): confere os tipos e gera JavaScript em `dist/` |
| `tsx`            | roda arquivos `.ts` direto, sem compilar antes (usado no dia a dia) |
| `fastify`        | servidor HTTP: rotas, validação e plugins |
| `drizzle-orm` + `better-sqlite3` | acesso ao banco SQLite com tipos do TypeScript |
| `drizzle-kit`    | gera as migrações a partir de `src/db/schema.ts` e aplica no banco |
| `zod` + `fastify-type-provider-zod` | validação dos pedidos, com os tipos saindo do schema |
| `@fastify/swagger` + `@fastify/swagger-ui` | documentação OpenAPI gerada dos schemas, na página `/docs` |
| `jose` | cria e confere os tokens JWT |
| `@grpc/grpc-js` | cliente e servidor gRPC para Node |
| `@bufbuild/protobuf` | lê e escreve as mensagens Protobuf (binário) |
| `@bufbuild/buf` + `ts-proto` | geram o código TypeScript a partir do `.proto` |
| `mercurius` + `graphql` | servidor GraphQL como plugin do Fastify, com o playground GraphiQL em `/graphiql` |
| `amqplib` | cliente do RabbitMQ: publica e consome mensagens |
| `@platformatic/kafka` | cliente do Kafka: publica e lê os tópicos |
| `nodemailer` | envia o e-mail por SMTP |
| `dataloader` | junta as buscas dos resolvers numa só (evita o N+1) |

## 5. Rodar o projeto

Na raiz do repositório:

| Comando              | O que faz |
| -------------------- | --------- |
| `npm run db:migrate` | aplica as migrações pendentes (cria as tabelas na primeira vez) |
| `npm run db:seed` | cria a admin (Carla: `carla@ingressos.com.br` / `sua-senha`), a compradora (Ana: `ana@exemplo.com` / `sua-senha`), a conta do robô da demo (`robo@exemplo.com`) e um parceiro do GraphQL (chave `chave-do-portal`) |
| `npm run db:generate` | gera uma migração nova depois de mudar o `schema.ts` |
| `npm run dev:events` | sobe a API de eventos em `http://localhost:3000` e reinicia sozinha a cada alteração |
| `npm run dev:bad` | sobe a API sem padrão em `http://localhost:3001`, para comparar |
| `npm run dev:venues` | sobe o serviço de locais (gRPC) na porta `50051` |
| `npm run dev:notifications` | sobe o worker que envia os e-mails das compras |
| `npm run dev:web` | sobe o site em `http://localhost:5173`, com a administração em `/admin` (precisa da `events-api` e do `venues-service`) |
| `npm run kafka:topics` | cria os tópicos do Kafka |
| `npm run dev:antibot` | sobe o antibot |
| `npm run demo:robot` | simula a abertura da venda, com um robô que acelera |
| `npm run demo:report` | lê todos os cliques desde o início, num grupo novo |
| `npm run demo:data -w web` | cadastra eventos e setores de demonstração pela API |
| `npm run proto:generate` | gera de novo o código a partir de `proto/venues.proto` (depois de mudar o contrato) |
| `npm run typecheck`  | confere os tipos de todos os apps |

Antes da primeira vez, crie o arquivo de configuração (segredo do JWT e `COOKIE_SECURE`):

```bash
cp apps/events-api/.env.example apps/events-api/.env
```

Teste agora:

```bash
npm run db:migrate
npm run db:seed
npm run dev:events
```

Abra `http://localhost:3000/docs`: é a documentação da API (Swagger). Para parar, use `Ctrl + C`.

As rotas de admin (`/admin/...`) pedem login. Instale a extensão **REST Client** no VS Code, abra `apps/events-api/requests.http` e rode o pedido de login primeiro: a extensão guarda o cookie `auth-token` e manda nos pedidos seguintes.

### O serviço de locais (gRPC)

O mapa de assentos (`GET /events/:slug/seats`) passa por dois serviços: a Ana pede em REST para a `events-api`, e a `events-api` busca o layout no `venues-service` por gRPC. Para testar, deixe os dois no ar, cada um num terminal:

```bash
npm run dev:venues
npm run dev:events
```

Rode os pedidos da seção "Mapa de assentos" do `requests.http`. Ao cadastrar ou mudar o local de um evento, a `events-api` pergunta ao `venues-service` se ele existe (`GetVenue`); se não existir, responde 400. Para ver os outros erros: pare o `venues-service` (a rota responde 503) ou suba ele lento, com `VENUES_DELAY_MS=3000 npm run dev:venues` (o prazo de 2 s acaba e a rota responde 504).

### A API dos parceiros (GraphQL)

Portais de agenda, apps de turismo e hotéis consultam os eventos por GraphQL, num endpoint só: `POST /graphql`. É só leitura. O contrato está em `apps/events-api/src/graphql/schema.graphql`. Os resolvers e os DataLoaders ficam em cada módulo (`events/`, `artists/`, `venues/`, `tickets/`) e usam os mesmos services do REST. `createArtist` é uma mutation de exemplo, só para a Carla.

Com `npm run dev:venues` e `npm run dev:events` no ar, rode as consultas do `apps/events-api/graphql.http` ou abra o playground em `http://localhost:3000/graphiql`. No playground, coloque a chave na aba **Headers**:

```json
{ "Authorization": "Bearer chave-do-portal" }
```

Sem chave, a resposta é 401. `ticketsSold` e `revenue` são só da Carla: o parceiro recebe `null` e o motivo em `errors`. Consultas fundas demais (mais de 7 níveis) são recusadas antes de rodar.

### A compra e o e-mail (RabbitMQ)

A Ana compra em `POST /events/:slug/purchases`. A `events-api` pergunta ao `venues-service` quais são os assentos (gRPC, `GetSeats`), grava a compra com os ingressos, publica `purchase.created` no RabbitMQ e responde. O `notifications-worker` consome a mensagem e envia o e-mail. A API e o worker não se conhecem: só a mensagem é comum aos dois.

```bash
docker compose up -d          # RabbitMQ e Mailpit (em algumas instalações: docker-compose up -d)
npm run db:migrate
npm run db:seed               # cria a Ana; quem já existe fica como está
npm run dev:notifications     # num terminal. Suba ele primeiro: é ele que cria a fila
npm run dev:venues            # em outro: sem ele, a compra responde 503
npm run dev:events            # em outro
```

Compre pelo site (`npm run dev:web`) ou rode os pedidos do `apps/events-api/purchases.http`. Os e-mails aparecem em `http://localhost:8025` (Mailpit: nada sai da sua máquina) e as filas em `http://localhost:15672` (usuário e senha `guest`).

Se o envio falhar, o worker devolve a mensagem (`reject`) e o próprio RabbitMQ segura e entrega de novo: 5 s, 10 s e 15 s depois. Na quarta falha, ele manda a mensagem para a `emails.dlq`. É o [delayed retry](https://www.rabbitmq.com/docs/quorum-queues#delayed-retry), das filas quorum (RabbitMQ 4.3 ou mais novo). Para ver: `docker compose stop mailpit`, faça uma compra e acompanhe o terminal do worker.

Se o RabbitMQ não subir na primeira vez com erro no `.erlang.cookie`, rode `docker compose down -v` e suba de novo.

### Os cliques ao vivo (Kafka)

Na abertura de um show disputado, cada clique de quem está logado vai para o tópico `cliques` do Kafka, sem passar pelo banco. Dois grupos leem os mesmos cliques: o painel da Carla e o antibot. Quando alguém passa de 20 cliques em 5 segundos, o antibot publica um aviso no tópico `bloqueios`. A `events-api` lê o aviso e muda o status do usuário para bloqueado no banco, e a compra dele passa a responder 403.

```bash
npm run db:migrate && npm run db:seed   # cria a conta do robô
docker compose up -d          # espere uns 10 segundos: o Kafka demora a subir
npm run kafka:topics          # uma vez só
npm run dev:venues            # num terminal
npm run dev:events            # em outro
npm run dev:web               # em outro
npm run dev:antibot           # em outro
npm run demo:robot            # em outro: 45 segundos de venda aberta
```

Acompanhe em `http://localhost:5173/admin` (login da Carla). Para rodar o robô de novo, desbloqueie a conta dele no painel. Depois, rode `npm run demo:report`: um grupo que não existia lê todos os cliques desde o início.

Para começar do zero: `docker compose rm -sfv kafka`, suba de novo, rode `npm run kafka:topics` e reinicie a `events-api` e o antibot.

> A `events-api` roda com `node --import tsx/esm` em vez de `tsx`: o cliente do Kafka mistura `import` e `require`, e o `tsx` completo carrega duas cópias dele, o que dá erro.

> A `bad-events-api` (porta 3001) usa o mesmo banco e as mesmas regras da `events-api`, mas com rotas que não seguem o REST. Rode os dois `requests.http` lado a lado para comparar.

## Andamento do curso

| Aula | Tema | O que entra no projeto |
| ---- | ---- | ---------------------- |
| 1 | REST | (só conceito) |
| 2 | Prática REST | `apps/events-api`: API REST de eventos com Fastify, SQLite e Swagger e `apps/bad-events-api` para comparar |
| 3 | gRPC | `benchmarks/venues-rest-vs-grpc`: o mesmo layout por REST e por gRPC |
| 4 | Prática gRPC | `proto/venues.proto`, `apps/venues-service` e a rota `GET /events/:slug/seats` na `events-api` |
| 5 | GraphQL | (só conceito) |
| 6 | Prática GraphQL | `apps/events-api/src/graphql`: API dos parceiros com Mercurius, DataLoader, chave de API e campos só de admin; `capacity` no `GetVenue` |
| 7 | Síncrono × assíncrono | (só conceito) |

**Módulo 2**

| Aula | Tema | O que entra no projeto |
| ---- | ---- | ---------------------- |
| 1 | Message brokers | (só conceito) |
| 2 | Prática com message brokers | `compose.yaml`, setores, compra com assentos na `events-api` (`GetSeats` no `venues-service`), `apps/notifications-worker` com retry e DLQ |
| 3 | Event streaming | (só conceito) |
| 4 | Prática de streaming | Kafka no `compose.yaml`, `clicks/` na `events-api`, `apps/clicks-worker` (antibot), `demos/` (robô e replay) e a administração em `/admin` no site |

As próximas aulas entram nesta tabela conforme forem acontecendo.
