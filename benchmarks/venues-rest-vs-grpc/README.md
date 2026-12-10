# Benchmark: REST × gRPC no serviço de locais

O mesmo layout de estádio (10.000 assentos) servido de duas formas por um serviço em Go:

- REST + JSON em `http://localhost:4001/venues/allianz-parque/layout`
- gRPC + Protobuf em `localhost:4002` (contrato em `proto/venues.proto`)

Usado na aula de gRPC (conceito). Precisa do Go instalado; o resto do projeto não precisa.

## Rodar

```bash
cd benchmarks/venues-rest-vs-grpc/server-go
go run . sizes        # tamanho do layout em JSON, JSON + gzip e Protobuf
go run .              # sobe os dois servidores (deixe este terminal aberto)
```

Em outro terminal:

```bash
cd benchmarks/venues-rest-vs-grpc/client-node
npm install
node bench.ts 2000 50  # cliente Node: 2.000 chamadas, uma por vez e 50 ao mesmo tempo
```

```bash
cd benchmarks/venues-rest-vs-grpc/server-go
go run . bench 2000 50 # o mesmo teste com um cliente em Go
```

Para gerar de novo o código Go a partir do `.proto` (precisa de `protoc`, `protoc-gen-go` e `protoc-gen-go-grpc`):

```bash
protoc -I ../../../proto --go_out=gen/venuesv1 --go_opt=paths=source_relative \
  --go_opt=Mvenues.proto=venues-bench/gen/venuesv1 \
  --go-grpc_out=gen/venuesv1 --go-grpc_opt=paths=source_relative \
  --go-grpc_opt=Mvenues.proto=venues-bench/gen/venuesv1 venues.proto
```

## Resultado medido (Mac, tudo em localhost)

| 2.000 chamadas | uma por vez | 50 ao mesmo tempo |
| --- | --- | --- |
| Node · REST + JSON | 9,5 s | 4,9 s |
| Node · REST + JSON + gzip | 15,8 s | 5,9 s |
| Node · gRPC | 8,3 s | 7,3 s |
| Go · REST + JSON | 18,0 s | 2,9 s |
| Go · gRPC | 4,3 s | 0,8 s |

Tamanho do layout: JSON 1,2 MB · Protobuf 484 KB · JSON + gzip 69 KB.
