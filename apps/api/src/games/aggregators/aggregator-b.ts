import { z } from 'zod'
import type { GameRepository } from '../repository.js'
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
  ) {
    super(repository)
  }

  protected async fetchGames(): Promise<readonly unknown[]> {
    const response = await fetch(this.url)
    if (!response.ok) throw new Error(`Aggregator B returned ${response.status}`)
    return responseSchema.parse(await response.json()).data
  }

  protected adapt(item: unknown): AdaptResult {
    return adaptAggregatorBGame(item)
  }
}
