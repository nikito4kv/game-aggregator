import type { GameQuery, SyncResult } from '@betcraft/game-contracts'
import { logger } from '../logger.js'
import { NotFoundError } from './errors.js'
import type { Game } from './game.js'
import type { GameRepository, Page } from './repository.js'
import type { GameSyncService } from './game-sync-service.js'

export abstract class GameResolverService {
  abstract getById(id: string): Promise<Game>
  abstract find(query: GameQuery): Promise<Page<Game>>
  abstract sync(aggregator?: string): Promise<readonly SyncResult[]>
  abstract addSyncService(service: GameSyncService): this
}

export class GameResolver extends GameResolverService {
  readonly #services = new Map<string, GameSyncService>()
  readonly #inFlight = new Map<string, Promise<SyncResult>>()

  constructor(private readonly repository: GameRepository) {
    super()
  }

  async getById(id: string): Promise<Game> {
    const game = await this.repository.getById(id)
    if (game === null) throw new NotFoundError('Game not found')
    return game
  }

  find(query: GameQuery): Promise<Page<Game>> {
    return this.repository.find(query)
  }

  async sync(aggregator?: string): Promise<readonly SyncResult[]> {
    if (aggregator !== undefined) {
      const service = this.#services.get(aggregator)
      if (service === undefined) throw new NotFoundError(`Unknown aggregator: ${aggregator}`)
      return [await this.#run(service)]
    }
    return Promise.all([...this.#services.values()].map((service) => this.#run(service)))
  }

  addSyncService(service: GameSyncService): this {
    this.#services.set(service.aggregator, service)
    return this
  }

  // Ошибки конкретного сервиса переводятся в статус 'failed', НЕ пробрасываются:
  // упавший агрегатор не должен ронять синхронизацию остальных.
  async #run(service: GameSyncService): Promise<SyncResult> {
    const existing = this.#inFlight.get(service.aggregator)
    if (existing !== undefined) return existing
    const task = service
      .sync()
      .then((result): SyncResult => ({ status: 'ok', ...result }))
      .catch((error: unknown): SyncResult => {
        logger.warn('sync failed', { aggregator: service.aggregator, error })
        return {
          status: 'failed',
          aggregator: service.aggregator,
          reason: error instanceof Error ? error.message : 'Unknown error',
        }
      })
      .finally(() => this.#inFlight.delete(service.aggregator))
    this.#inFlight.set(service.aggregator, task)
    return task
  }
}
