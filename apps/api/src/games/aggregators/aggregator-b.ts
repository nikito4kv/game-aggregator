import { z } from 'zod'
import type { GameRepository } from '../repository.js'
import { UpstreamError } from '../errors.js'
import { AdapterGameSyncService, type AdaptResult } from '../game-sync-service.js'

const gameSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  provider: z.string().min(1),
  category: z.string().min(1),
})

const responseSchema = z.object({ data: z.array(z.unknown()) })

export function adaptAggregatorBGame(value: unknown): AdaptResult {
  const result = gameSchema.safeParse(value)
  if (!result.success) return { ok: false, message: 'Invalid Aggregator B game' }
  return {
    ok: true,
    game: {
      aggregator: 'aggregator-b',
      externalId: result.data.id,
      name: result.data.title,
      provider: result.data.provider,
      category: result.data.category,
    },
  }
}

export class AggregatorBSyncService extends AdapterGameSyncService<unknown> {
  readonly aggregator = 'aggregator-b'

  constructor(
    repository: GameRepository,
    private readonly url: string,
    timeoutMs?: number,
  ) {
    super(repository, timeoutMs)
  }

  protected async fetchGames(): Promise<readonly unknown[]> {
    const payload = await this.request(this.url)
    try {
      return responseSchema.parse(payload).data
    } catch (error) {
      throw new UpstreamError(`${this.aggregator} returned an invalid response`, this.aggregator, {
        cause: error,
      })
    }
  }

  protected adapt(item: unknown): AdaptResult {
    return adaptAggregatorBGame(item)
  }
}
