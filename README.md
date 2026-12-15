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
│   │   │   ├── db/        conexão com o SQLite (Drizzle), tabelas (eventos, artistas, ingressos, usuários, parceiros) e migrations/
│   │   │   ├── auth/      login (JWT no cookie auth-token) e o hook authenticate das rotas privadas
│   │   │   ├── events/    controllers (admin e público), service (regras), dtos/ e os resolvers e loaders do GraphQL
│   │   │   ├── artists/   mesma estrutura, para os artistas (com a mutation de exemplo do GraphQL)
│   │   │   ├── errors/    erros HTTP (400, 401, 403, 404, 500, 503, 504)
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
│   │   └── graphql.http   consultas GraphQL, também pelo REST Client
│   ├── bad-events-api/    a mesma API de eventos com rotas fora do REST, só para comparar (não copie)
│   └── venues-service/    serviço de locais (gRPC): o layout de assentos de cada local
│       └── src/
│           ├── gen/                código gerado a partir de proto/venues.proto (não edite)
│           ├── layouts.ts          os locais e os layouts, em memória (ids UUID v7 fixos)
│           ├── venues.handlers.ts  implementa o GetVenue e o GetLayout do .proto
│           └── index.ts            sobe o servidor gRPC
├── proto/                 contratos .proto, usados por quem chama e por quem responde
├── buf.gen.yaml           diz para onde vai o código gerado a partir do proto/
├── benchmarks/            teste REST × gRPC da aula de gRPC (precisa de Go, fora do fluxo do curso)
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
| `dataloader` | junta as buscas dos resolvers numa só (evita o N+1) |

## 5. Rodar o projeto

Na raiz do repositório:

| Comando              | O que faz |
| -------------------- | --------- |
| `npm run db:migrate` | aplica as migrações pendentes (cria as tabelas na primeira vez) |
| `npm run db:seed` | cria a usuária admin (Carla: `carla@ingressos.com.br` / `sua-senha`) e um parceiro do GraphQL (chave `chave-do-portal`) |
| `npm run db:generate` | gera uma migração nova depois de mudar o `schema.ts` |
| `npm run dev:events` | sobe a API de eventos em `http://localhost:3000` e reinicia sozinha a cada alteração |
| `npm run dev:bad` | sobe a API sem padrão em `http://localhost:3001`, para comparar |
| `npm run dev:venues` | sobe o serviço de locais (gRPC) na porta `50051` |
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
| 7 | Síncrono × assíncrono | (a definir) |

As aulas dos módulos 2 e 3 entram nesta tabela conforme forem acontecendo.
