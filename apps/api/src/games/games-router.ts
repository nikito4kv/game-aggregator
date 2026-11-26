import {
  gameIdSchema,
  gameQuerySchema,
  syncRequestSchema,
  syncResultsSchema,
  type GameResponse,
  type LaunchResponse,
} from '@game-aggregator/game-contracts'
import { Router, type NextFunction, type Request, type Response } from 'express'
import type { z } from 'zod'
import type { Game } from './game.js'
import type { GameLaunchService } from './game-launch-service.js'
import type { GameResolverService } from './game-resolver.js'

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

function toGameResponse(game: Game): GameResponse {
  return {
    id: game.id,
    aggregator: game.aggregator,
    externalId: game.externalId,
    name: game.name,
    provider: game.provider,
    category: game.category,
  }
}

export function createGamesRouter(
  resolver: GameResolverService,
  launchService: GameLaunchService,
): Router {
  const router = Router()
  router.get(
    '/',
    route(async (request, response) => {
      const query = parse(gameQuerySchema, request.query)
      const page = await resolver.find(query)
      response.json({ items: page.items.map(toGameResponse), total: page.total })
    }),
  )
  router.get(
    '/:id',
    route(async (request, response) => {
      const game = await resolver.getById(parse(gameIdSchema, request.params.id))
      response.json(toGameResponse(game))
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
      const result = await launchService.launch(parse(gameIdSchema, request.params.id))
      const body: LaunchResponse = { gameId: result.gameId, launchUrl: result.launchUrl }
      response.json(body)
    }),
  )
  return router
}
