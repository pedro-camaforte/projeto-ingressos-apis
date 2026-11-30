# Contrato REST v1: eventos (Aula 1)

Desenho da API de administração de eventos, feito na Aula 1. A implementação acontece na aula prática de REST.

Quem usa: **Carla**, admin da plataforma, que cadastra e mantém os eventos.

## Recurso: evento

| Campo    | Tipo          | Exemplo                                  |
| -------- | ------------- | ---------------------------------------- |
| `id`     | número        | `42`                                     |
| `slug`   | texto         | `show-whindersson-nunes-sao-paulo-2026`  |
| `name`   | texto         | `Whindersson Nunes em São Paulo`         |
| `artist` | texto         | `Whindersson Nunes`                      |
| `city`   | texto         | `São Paulo`                              |
| `date`   | data ISO 8601 | `2026-08-15T21:00:00-03:00`              |
| `active` | booleano      | `true`                                   |

O admin acessa o evento pelo `id`. O `slug` é para a parte pública, que vem depois.

## Endpoints

| Método   | URI            | O que faz                         | Sucesso            |
| -------- | -------------- | --------------------------------- | ------------------ |
| `GET`    | `/events`      | lista os eventos                  | `200`              |
| `GET`    | `/events/{id}` | mostra um evento                  | `200`              |
| `POST`   | `/events`      | cadastra um evento                | `201` + `Location` |
| `PUT`    | `/events/{id}` | substitui o evento inteiro        | `200`              |
| `PATCH`  | `/events/{id}` | muda uma parte (ex.: desativar)   | `200`              |
| `DELETE` | `/events/{id}` | remove o evento                   | `204`              |

## Erros previstos

| Situação                         | Status |
| -------------------------------- | ------ |
| corpo inválido (ex.: sem `name`) | `400`  |
| sem token                        | `401`  |
| evento não existe                | `404`  |


## Exemplo: cadastrar um evento

```http
POST /events HTTP/1.1
Content-Type: application/json

{
  "name": "Whindersson Nunes em São Paulo",
  "artist": "Whindersson Nunes",
  "city": "São Paulo",
  "date": "2026-08-15T21:00:00-03:00"
}
```

```http
HTTP/1.1 201 Created
Location: /events/42

{
  "id": 42,
  "slug": "show-whindersson-nunes-sao-paulo-2026",
  "name": "Whindersson Nunes em São Paulo",
  "active": true
}
```

## Princípios aplicados

- **Cliente-servidor**: o painel admin só cuida da tela. As regras ficam na API.
- **Stateless**: todo pedido leva o token no cabeçalho `Authorization`.
- **Cache**: `GET /events/{id}` responde com `Cache-Control` e `ETag`.
- **Interface uniforme**: um recurso, métodos HTTP e status codes padronizados.

## O que mudou na implementação (Aula 2)

O desenho acima é o da Aula 1. Na hora de escrever o código, ajustamos algumas coisas:

| No desenho | No código | Por quê |
| ---------- | --------- | ------- |
| `id` numérico (`42`) | UUID v7 | não revela quantos eventos existem e pode ser gerado fora do banco |
| `/events/...` para o admin | `/admin/events/...` | as rotas do admin ficam separadas; `/events` virou a parte pública |
| `PUT /events/{id}` | só `PATCH` | o painel sempre muda uma parte do evento |
| token no cabeçalho `Authorization` | cookie `auth-token` (HttpOnly) | quem chama é o painel no navegador, e o JavaScript da página não consegue ler um cookie HttpOnly |
| `Cache-Control` e `ETag` em `GET /events/{id}` | só `Cache-Control`, em `GET /events/{slug}` (público) | quem mais lê é o público; o admin precisa ver o dado sempre atualizado |
| `artist` (texto com o nome) | `artistId` (chave estrangeira para `artists`) | o artista virou um recurso próprio; o evento aponta para ele, e o banco recusa um artista que não existe |
| slug só depois | `GET /events` e `GET /events/{slug}`, sem login | a parte pública já entrou nesta aula |
