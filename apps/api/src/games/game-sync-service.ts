import type { GameDraft } from './game.js'
import { UpstreamError } from './errors.js'
import { logger } from '../logger.js'
import type { GameRepository } from './repository.js'

export type AdaptResult =
  { readonly ok: true; readonly game: GameDraft } | { readonly ok: false; readonly message: string }

export interface SyncOutcome {
  readonly aggregator: string
  readonly synced: number
  readonly rejected: number
}

export const DEFAULT_TIMEOUT_MS = 5_000

export abstract class GameSyncService<TAggregator extends string = string> {
  abstract readonly aggregator: TAggregator
  abstract sync(): Promise<SyncOutcome>
}

export abstract class AdapterGameSyncService<TExternal> extends GameSyncService {
  protected constructor(
    protected readonly repository: GameRepository,
    private readonly timeoutMs: number = DEFAULT_TIMEOUT_MS,
  ) {
    super()
  }

  protected async request(url: string, init?: RequestInit): Promise<unknown> {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(this.timeoutMs) })
      if (!response.ok) {
        throw new UpstreamError(`${this.aggregator} returned ${response.status}`, this.aggregator)
      }
      return (await response.json()) as unknown
    } catch (error) {
      if (error instanceof UpstreamError) throw error
      throw new UpstreamError(`${this.aggregator} unreachable`, this.aggregator, { cause: error })
    }
  }

  async sync(): Promise<SyncOutcome> {
    const externalGames = await this.fetchGames()
    const adapted = externalGames.map((item) => this.adapt(item))
    for (const result of adapted) {
      if (!result.ok)
        logger.warn('game rejected', { aggregator: this.aggregator, reason: result.message })
    }
    const valid = adapted
      .filter((result): result is Extract<AdaptResult, { ok: true }> => result.ok)
      .map((result) => result.game)
    const saved = await this.repository.saveMany(valid)
    return {
      aggregator: this.aggregator,
      synced: saved.length,
      rejected: externalGames.length - valid.length,
    }
  }

  protected abstract fetchGames(): Promise<readonly TExternal[]>
  protected abstract adapt(item: TExternal): AdaptResult
}
