import express, { type ErrorRequestHandler } from 'express'
import type { GameLaunchService } from './games/game-launch-service.js'
import type { GameResolverService } from './games/game-resolver.js'
import { NotFoundError, UpstreamError } from './games/errors.js'
import { createGamesRouter, ValidationError } from './games/games-router.js'
import { logger } from './logger.js'

export interface AppDependencies {
  readonly resolver: GameResolverService
  readonly launchService: GameLaunchService
}

export function createApp({ resolver, launchService }: AppDependencies) {
  const app = express()
  app.use(express.json())
  app.use('/games', createGamesRouter(resolver, launchService))

  const errors: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (error instanceof ValidationError || (error instanceof SyntaxError && 'body' in error)) {
      response.status(400).json({ error: { message: 'Invalid request' } })
      return
    }
    if (error instanceof NotFoundError) {
      response.status(404).json({ error: { message: error.message } })
      return
    }
    if (error instanceof UpstreamError) {
      response.status(502).json({ error: { message: 'Upstream service failed' } })
      return
    }
    logger.error('unhandled', { error })
    response.status(500).json({ error: { message: 'Internal server error' } })
  }
  app.use(errors)
  return app
}
