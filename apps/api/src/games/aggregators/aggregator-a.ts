import { z } from 'zod'
import type { GameRepository } from '../repository.js'
import { UpstreamError } from '../errors.js'
import { AdapterGameSyncService, type AdaptResult } from '../game-sync-service.js'

const gameSchema = z.object({
  game_id: z.string().min(1),
  game_name: z.string().min(1),
  studio: z.string().min(1),
  game_type: z.string().min(1),
})

export function adaptAggregatorAGame(value: unknown): AdaptResult {
  const result = gameSchema.safeParse(value)
  if (!result.success) return { ok: false, message: 'Invalid Aggregator A game' }
  return {
    ok: true,
    game: {
      aggregator: 'aggregator-a',
      externalId: result.data.game_id,
      name: result.data.game_name,
      provider: result.data.studio,
      category: result.data.game_type,
    },
  }
}

export class AggregatorASyncService extends AdapterGameSyncService<unknown> {
  readonly aggregator = 'aggregator-a'

  constructor(
    repository: GameRepository,
    private readonly url: string,
    timeoutMs?: number,
  ) {
    super(repository, timeoutMs)
  }

  protected async fetchGames(): Promise<readonly unknown[]> {
    const payload = await this.request(this.url, { method: 'POST' })
    try {
      return z.array(z.unknown()).parse(payload)
    } catch (error) {
      throw new UpstreamError(`${this.aggregator} returned an invalid response`, this.aggregator, {
        cause: error,
      })
    }
  }

  protected adapt(item: unknown): AdaptResult {
    return adaptAggregatorAGame(item)
  }
}
