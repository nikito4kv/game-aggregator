import { NotFoundError } from './errors.js'
import type { Game } from './game.js'
import type { GameRepository } from './repository.js'
import type { GameSyncService, SyncResult } from './game-sync-service.js'

export abstract class GameResolverService {
  abstract getById(id: string): Promise<Game>
  abstract find(): Promise<readonly Game[]>
  abstract sync(aggregator?: string): Promise<readonly SyncResult[]>
  abstract addSyncService(service: GameSyncService): this
}

export class GameResolver extends GameResolverService {
  readonly #services = new Map<string, GameSyncService>()

  constructor(private readonly repository: GameRepository) {
    super()
  }

  async getById(id: string): Promise<Game> {
    const game = await this.repository.getById(id)
    if (game === null) throw new NotFoundError('Game not found')
    return game
  }

  find(): Promise<readonly Game[]> {
    return this.repository.find()
  }

  async sync(aggregator?: string): Promise<readonly SyncResult[]> {
    if (aggregator !== undefined) {
      const service = this.#services.get(aggregator)
      if (service === undefined) throw new NotFoundError(`Unknown aggregator: ${aggregator}`)
      return [await service.sync()]
    }
    return Promise.all([...this.#services.values()].map((service) => service.sync()))
  }

  addSyncService(service: GameSyncService): this {
    this.#services.set(service.aggregator, service)
    return this
  }
}
