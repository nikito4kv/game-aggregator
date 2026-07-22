import { describe, expect, it } from 'vitest'
import type { AdaptResult } from '../src/games/game-sync-service.js'
import { AdapterGameSyncService } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

class TestSyncService extends AdapterGameSyncService<unknown> {
  readonly aggregator = 'test'
  constructor(
    repository: InMemoryGameRepository,
    private readonly payload: readonly unknown[],
  ) {
    super(repository)
  }
  protected fetchGames(): Promise<readonly unknown[]> {
    return Promise.resolve(this.payload)
  }
  protected adapt(item: unknown): AdaptResult {
    if (typeof item !== 'string') return { ok: false, message: 'invalid' }
    return {
      ok: true,
      game: {
        aggregator: 'test',
        externalId: item,
        name: item,
        provider: 'Studio',
        category: 'slots',
      },
    }
  }
}

describe('AdapterGameSyncService', () => {
  it('fetches once, adapts and saves games', async () => {
    const repository = new InMemoryGameRepository()
    await expect(new TestSyncService(repository, ['one', 'two']).sync()).resolves.toEqual({
      aggregator: 'test',
      synced: 2,
      rejected: 0,
    })
    await expect(repository.find()).resolves.toHaveLength(2)
  })

  it('saves valid items and counts rejected items', async () => {
    const repository = new InMemoryGameRepository()
    await expect(new TestSyncService(repository, ['one', null]).sync()).resolves.toEqual({
      aggregator: 'test',
      synced: 1,
      rejected: 1,
    })
  })
})
