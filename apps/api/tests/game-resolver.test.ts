import { describe, expect, it } from 'vitest'
import { NotFoundError } from '../src/games/errors.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { GameSyncService, type SyncResult } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

class FakeSyncService extends GameSyncService {
  constructor(readonly aggregator: string) {
    super()
  }
  sync(): Promise<SyncResult> {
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
    const games = await resolver.find()
    await expect(resolver.getById(games[0]?.id ?? '')).resolves.toEqual(games[0])
  })

  it('throws when a game is missing', async () => {
    await expect(
      new GameResolver(new InMemoryGameRepository()).getById(crypto.randomUUID()),
    ).rejects.toBeInstanceOf(NotFoundError)
  })

  it('syncs all services or one selected service', async () => {
    const resolver = new GameResolver(new InMemoryGameRepository())
      .addSyncService(new FakeSyncService('a'))
      .addSyncService(new FakeSyncService('b'))
    await expect(resolver.sync()).resolves.toHaveLength(2)
    await expect(resolver.sync('b')).resolves.toEqual([{ aggregator: 'b', synced: 1, rejected: 0 }])
    await expect(resolver.sync('missing')).rejects.toBeInstanceOf(NotFoundError)
  })
})
