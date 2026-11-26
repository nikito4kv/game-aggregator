import type { GameQuery } from '@game-aggregator/game-contracts'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { AggregatorASyncService } from '../src/games/aggregators/aggregator-a.js'
import { UpstreamError } from '../src/games/errors.js'
import type { AdaptResult } from '../src/games/game-sync-service.js'
import { AdapterGameSyncService } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

const defaultQuery: GameQuery = { limit: 50, offset: 0 }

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
    await expect(repository.find(defaultQuery)).resolves.toMatchObject({ total: 2 })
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

describe('AdapterGameSyncService HTTP behaviour', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('rejects with UpstreamError once the request times out', async () => {
    const repository = new InMemoryGameRepository()
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'))
        })
      })
    })
    // Short timeout keeps the test fast while still exercising the real AbortSignal.timeout path.
    const service = new AggregatorASyncService(repository, 'http://example.test/games', 30)
    await expect(service.sync()).rejects.toBeInstanceOf(UpstreamError)
    await expect(service.sync()).rejects.toMatchObject({ aggregator: 'aggregator-a' })
  })

  it('wraps a non-ok HTTP response in an UpstreamError', async () => {
    const repository = new InMemoryGameRepository()
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 500 })))
    const service = new AggregatorASyncService(repository, 'http://example.test/games')
    await expect(service.sync()).rejects.toBeInstanceOf(UpstreamError)
    await expect(service.sync()).rejects.toMatchObject({ aggregator: 'aggregator-a' })
  })

  it('wraps an invalid response body in an UpstreamError instead of a bare ZodError', async () => {
    const repository = new InMemoryGameRepository()
    vi.stubGlobal('fetch', () =>
      Promise.resolve(new Response(JSON.stringify({ not: 'an array' }), { status: 200 })),
    )
    const service = new AggregatorASyncService(repository, 'http://example.test/games')
    await expect(service.sync()).rejects.toBeInstanceOf(UpstreamError)
    await expect(service.sync()).rejects.not.toBeInstanceOf(z.ZodError)
  })
})
