import { z } from 'zod'
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod'
import { ErrorResponseDto } from '../errors/error-response.dto.ts'
import { UpdateUserRequestDto, UserResponseDto } from './dtos/user.dto.ts'
import type { UsersService } from './users.service.ts'

type UsersControllerOptions = {
  usersService: UsersService
}

export const usersController: FastifyPluginAsyncZod<UsersControllerOptions> = async (app, { usersService }) => {

  // O antibot pode errar: a Carla desbloqueia quem foi bloqueado por engano
  app.patch('/admin/users/:id', {
    onRequest: [app.authenticateAdmin],
    schema: {
      params: z.object({ id: z.uuid() }),
      body: UpdateUserRequestDto,
      response: {
        200: UserResponseDto,
        400: ErrorResponseDto,
        401: ErrorResponseDto,
        403: ErrorResponseDto,
        404: ErrorResponseDto,
      },
    },
  }, async (request) => usersService.updateStatus(request.params.id, request.body.status))
}
