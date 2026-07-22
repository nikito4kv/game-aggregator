import {
  gameSchema,
  gamesSchema,
  launchResponseSchema,
  syncRequestSchema,
  syncResultsSchema,
} from '@betcraft/game-contracts'
import { Router, type NextFunction, type Request, type Response } from 'express'
import { z } from 'zod'
import type { GameLaunchService } from './game-launch-service.js'
import type { GameResolverService } from './game-resolver.js'

const idSchema = z.uuid()

export class ValidationError extends Error {}

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new ValidationError('Invalid request')
  return result.data
}

function route(handler: (request: Request, response: Response) => Promise<void>) {
  return (request: Request, response: Response, next: NextFunction): void => {
    handler(request, response).catch(next)
  }
}

export function createGamesRouter(
  resolver: GameResolverService,
  launchService: GameLaunchService,
): Router {
  const router = Router()
  router.get(
    '/',
    route(async (_request, response) => {
      response.json(gamesSchema.parse(await resolver.find()))
    }),
  )
  router.get(
    '/:id',
    route(async (request, response) => {
      response.json(gameSchema.parse(await resolver.getById(parse(idSchema, request.params.id))))
    }),
  )
  router.post(
    '/sync',
    route(async (request, response) => {
      const body = parse(syncRequestSchema, request.body)
      response.json(syncResultsSchema.parse(await resolver.sync(body.aggregator)))
    }),
  )
  router.post(
    '/:id/launch',
    route(async (request, response) => {
      response.json(
        launchResponseSchema.parse(await launchService.launch(parse(idSchema, request.params.id))),
      )
    }),
  )
  return router
}
