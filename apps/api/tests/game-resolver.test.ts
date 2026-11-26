import { gameIdSchema, type GameQuery } from '@game-aggregator/game-contracts'
import { describe, expect, it, vi } from 'vitest'
import { NotFoundError } from '../src/games/errors.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { GameSyncService, type SyncOutcome } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

const defaultQuery: GameQuery = { limit: 50, offset: 0 }

class FakeSyncService extends GameSyncService {
  constructor(readonly aggregator: string) {
    super()
  }
  sync(): Promise<SyncOutcome> {
    return Promise.resolve({ aggregator: this.aggregator, synced: 1, rejected: 0 })
  }
}

describe('GameResolver', () => {
  it('finds all games and one game by id', async () => {
    const resolver = new GameResolver(
      new InMemoryGameRepository([
        {
          aggregator: 'a',
          externalId: '1',
          name: 'Game',
          provider: 'Studio',
          category: 'slots',
        },
      ]),
    )
    const page = await resolver.find(defaultQuery)
    const [game] = page.items
    if (!game) throw new Error('expected a seeded game')
    await expect(resolver.getById(game.id)).resolves.toEqual(game)
  })

  it('throws when a game is missing', async () => {
    await expect(
      new GameResolver(new InMemoryGameRepository()).getById(
        gameIdSchema.parse(crypto.randomUUID()),
      ),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('syncs all services or one selected service', async () => {
    const resolver = new GameResolver(new InMemoryGameRepository())
      .addSyncService(new FakeSyncService('a'))
      .addSyncService(new FakeSyncService('b'))
    await expect(resolver.sync()).resolves.toHaveLength(2)
    await expect(resolver.sync('b')).resolves.toEqual([
      { status: 'ok', aggregator: 'b', synced: 1, rejected: 0 },
    ])
    await expect(resolver.sync('missing')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('isolates a failing aggregator: other results still resolve as ok', async () => {
    class FailingSyncService extends GameSyncService {
      readonly aggregator = 'failing'
      sync(): Promise<SyncOutcome> {
        return Promise.reject(new Error('boom'))
      }
    }
    const resolver = new GameResolver(new InMemoryGameRepository())
      .addSyncService(new FakeSyncService('ok-service'))
      .addSyncService(new FailingSyncService())

    const results = await resolver.sync()

    expect(results).toEqual([
      { status: 'ok', aggregator: 'ok-service', synced: 1, rejected: 0 },
      { status: 'failed', aggregator: 'failing', reason: 'boom' },
    ])
  })

  it('deduplicates concurrent sync calls for the same aggregator', async () => {
    let resolveSync: (outcome: SyncOutcome) => void = () => {}
    const deferred = new Promise<SyncOutcome>((resolve) => {
      resolveSync = resolve
    })
    class DeferredSyncService extends GameSyncService {
      readonly aggregator = 'deferred'
      sync = vi.fn(() => deferred)
    }
    const service = new DeferredSyncService()
    const resolver = new GameResolver(new InMemoryGameRepository()).addSyncService(service)

    const first = resolver.sync('deferred')
    const second = resolver.sync('deferred')
    resolveSync({ aggregator: 'deferred', synced: 3, rejected: 0 })

    const [firstResult, secondResult] = await Promise.all([first, second])

    expect(service.sync).toHaveBeenCalledTimes(1)
    expect(firstResult).toEqual([{ status: 'ok', aggregator: 'deferred', synced: 3, rejected: 0 }])
    expect(secondResult).toEqual(firstResult)
  })

  it('dispatches a new call once the in-flight sync has settled', async () => {
    class CountingSyncService extends GameSyncService {
      readonly aggregator = 'counting'
      sync = vi.fn<() => Promise<SyncOutcome>>(() =>
        Promise.resolve({ aggregator: 'counting', synced: 1, rejected: 0 }),
      )
    }
    const service = new CountingSyncService()
    const resolver = new GameResolver(new InMemoryGameRepository()).addSyncService(service)

    await resolver.sync('counting')
    await resolver.sync('counting')

    expect(service.sync).toHaveBeenCalledTimes(2)
  })
})
