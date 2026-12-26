class HttpError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message)
  }
}

export class BadRequestError extends HttpError {
  constructor(message = 'Dados inválidos') {
    super(400, message)
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message = 'Token ausente ou inválido') {
    super(401, message)
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = 'Sem permissão') {
    super(403, message)
  }
}

export class NotFoundError extends HttpError {
  constructor(message = 'Recurso não encontrado') {
    super(404, message)
  }
}

export class ConflictError extends HttpError {
  constructor(message = 'Conflito com o estado atual') {
    super(409, message)
  }
}

export class ServiceUnavailableError extends HttpError {
  constructor(message = 'Serviço indisponível') {
    super(503, message)
  }
}

export class GatewayTimeoutError extends HttpError {
  constructor(message = 'O serviço não respondeu a tempo') {
    super(504, message)
  }
}

export class InternalServerError extends HttpError {
  constructor(message = 'Erro interno no servidor') {
    super(500, message)
  }
}
