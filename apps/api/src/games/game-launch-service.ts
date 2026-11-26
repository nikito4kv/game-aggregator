import type { GameId } from '@game-aggregator/game-contracts'
import { NotFoundError } from './errors.js'
import type { GameRepository } from './repository.js'

export interface LaunchResult {
  readonly gameId: GameId
  readonly launchUrl: string
}

export class GameLaunchService {
  constructor(private readonly repository: GameRepository) {}

  async launch(gameId: GameId): Promise<LaunchResult> {
    const game = await this.repository.getById(gameId)
    if (game === null) throw new NotFoundError('Game not found')
    return {
      gameId,
      launchUrl: `https://games.example/launch/${encodeURIComponent(game.aggregator)}/${encodeURIComponent(game.externalId)}`,
    }
  }
}
