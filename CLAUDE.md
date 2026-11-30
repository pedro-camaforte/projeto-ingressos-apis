# Plataforma de Ingressos: instruções para o agente do aluno

Este repositório é o projeto do curso **Comunicação e Design de APIs**. Quem está pedindo ajuda é um aluno que acompanha as aulas. Fale em português.

## Checkpoints das aulas (tags)

Cada aula tem duas tags no git:

| Tag | O que é |
| --- | ------- |
| `aula-NN-inicio` | o ponto de partida da aula: exatamente o código que o professor tem quando começa a gravar |
| `aula-NN-fim` | o resultado final da aula, para o aluno comparar com o que ele fez |

Para listar as aulas disponíveis:

```bash
git fetch --tags && git tag -l 'aula-*'
```

Se o aluno pedir uma aula que não tem tag, diga que ela ainda não foi publicada.

## "Configura o início da aula N"

Siga nesta ordem. Use o número com dois dígitos (aula 2 → `aula-02-inicio`).

1. **Proteja o trabalho do aluno.** Rode `git status`. Se houver mudanças, **pergunte antes** e guarde numa branch dele:
   ```bash
   git switch -c minhas-mudancas-antes-da-aula-NN && git add -A && git commit -m "Minhas mudanças antes da aula NN"
   ```
   Nunca use `git reset --hard`, `git checkout -- .` ou `git clean` sem o aluno pedir com todas as letras.
2. **Crie uma branch de trabalho a partir do início da aula.** Se o nome já existir, use outro (ex.: `aula-NN-tentativa-2`):
   ```bash
   git fetch --tags && git switch -c aula-NN aula-NN-inicio
   ```
3. **Confira o Node.** Precisa ser 26 ou mais novo (`node -v`). Se o aluno usa nvm: `nvm install && nvm use` (o `.nvmrc` diz a versão).
4. **Instale e prepare o banco.** O banco (`database.sqlite`) fica fora do git, então ele pode estar num formato de outra aula. Avise o aluno que os dados de teste serão apagados e recrie:
   ```bash
   npm install
   cp -n apps/events-api/.env.example apps/events-api/.env
   rm -f apps/events-api/src/db/database.sqlite
   npm run db:migrate && npm run db:seed
   ```
5. **Suba e teste.**
   ```bash
   npm run dev:events
   ```
   O servidor fica em `http://localhost:3000`. Se a porta estiver em uso, outro servidor do projeto está rodando: peça para o aluno fechar. O login da admin (Carla) está no `apps/events-api/requests.http`.
6. Diga ao aluno o que vem pronto e o que ele vai escrever: a lista está em `docs/NN-checklist-*.md`.

## "Compara o meu código com o fim da aula N"

Não troque de branch e não apague nada. Só compare:

```bash
git diff aula-NN-fim -- apps/
```

Para ver um arquivo da versão final sem mexer no do aluno:

```bash
git show aula-NN-fim:apps/events-api/src/events/events.service.ts
```

Explique as diferenças: o que falta, o que está diferente mas também funciona, e o que está errado. Código diferente do professor não é erro, se cumprir os itens da checklist.

## "Quero ver o fim da aula N rodando"

Se o aluno quiser só ver funcionando, sem perder o que fez: guarde o trabalho dele (passo 1 acima), depois `git switch -c aula-NN-fim-pronto aula-NN-fim` e repita o passo 4. Para voltar: `git switch aula-NN`.

## Ajudando nos exercícios

O aluno está aprendendo. Quando ele pedir ajuda num item da checklist:

- primeiro explique o conceito e dê uma dica do caminho;
- mostre o código pronto só se ele pedir ou se continuar travado.

## O projeto

- **Stack:** TypeScript, Node 26, Fastify 5, SQLite com Drizzle ORM (1.0), zod 4, npm workspaces.
- **Pastas:** `apps/events-api` (API REST), `docs/` (contrato e checklist de cada aula), `proto/` (aulas de gRPC).
- **Camadas:** controller (plugin Fastify) → service (regras, recebe o `db`) → Drizzle.
- **Comandos da raiz:** `npm run dev:events`, `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run typecheck`.
- **Drizzle:** está na versão 1.0. Consulte a documentação atual em orm.drizzle.team antes de sugerir código, porque a sintaxe mudou em relação à 0.x.
