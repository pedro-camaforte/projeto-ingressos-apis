import { z } from 'zod'

// Lê o arquivo .env da pasta do app para o process.env (recurso nativo do Node)
try {
  process.loadEnvFile()
} catch {
  throw new Error('Arquivo .env não encontrado. Rode: cp .env.example .env')
}

// Confere as variáveis logo na subida: se faltar alguma, a API nem sobe
const envSchema = z.object({
  JWT_SECRET: z.string().min(32),
  // true em produção (HTTPS): o navegador só manda o cookie por conexão segura
  COOKIE_SECURE: z.stringbool().default(true),
  // Endereço do venues-service (gRPC)
  VENUES_ADDRESS: z.string().default('localhost:50051'),
  // RabbitMQ: recebe as mensagens das compras
  RABBITMQ_URL: z.string().default('amqp://localhost'),
  // Kafka: recebe os cliques. Em produção são vários brokers, separados por vírgula
  KAFKA_BROKERS: z.string().default('localhost:9092').transform((value) => value.split(',')),
})

export const env = envSchema.parse(process.env)
