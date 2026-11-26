import { syncResultsSchema, type GameId, type GameQuery } from '@game-aggregator/game-contracts'
import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { UpstreamError } from '../src/games/errors.js'
import type { Game, GameDraft } from '../src/games/game.js'
import { GameLaunchService } from '../src/games/game-launch-service.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { GameSyncService, type SyncOutcome } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'
import { GameRepository } from '../src/games/repository.js'

const defaultQuery: GameQuery = { limit: 50, offset: 0 }

class FakeSyncService extends GameSyncService {
  readonly aggregator = 'test'
  sync(): Promise<SyncOutcome> {
    return Promise.resolve({ aggregator: 'test', synced: 1, rejected: 0 })
  }
}

class FailingSyncService extends GameSyncService {
  readonly aggregator = 'failing'
  sync(): Promise<SyncOutcome> {
    return Promise.reject(new Error('sync exploded'))
  }
}

class ThrowingRepository extends GameRepository {
  getById(_id: GameId): Promise<Game | null> {
    return Promise.reject(new UpstreamError('launch aggregator unreachable', 'test'))
  }
  find(): ReturnType<GameRepository['find']> {
    return Promise.resolve({ items: [], total: 0 })
  }
  saveMany(_items: readonly GameDraft[]): Promise<readonly Game[]> {
    return Promise.resolve([])
  }
}

describe('games API', () => {
  let app: ReturnType<typeof createApp>
  let gameId: GameId

  beforeEach(async () => {
    const repository = new InMemoryGameRepository([
      {
        aggregator: 'test',
        externalId: 'one',
        name: 'One',
        provider: 'Studio',
        category: 'slots',
      },
    ])
    const [game] = (await repository.find(defaultQuery)).items
    if (!game) throw new Error('expected a seeded game')
    gameId = game.id
    const resolver = new GameResolver(repository).addSyncService(new FakeSyncService())
    app = createApp({ resolver, launchService: new GameLaunchService(repository) })
  })

  it('gets one game', async () => {
    await request(app)
      .get(`/games/${gameId}`)
      .expect(200)
      .expect(({ body }) => expect(body.id).toBe(gameId))
  })

  it('gets the game list', async () => {
    await request(app)
      .get('/games')
      .expect(200)
      .expect(({ body }) => {
        expect(body.items).toHaveLength(1)
        expect(body.total).toBe(1)
      })
  })

  it('launches a game', async () => {
    await request(app)
      .post(`/games/${gameId}/launch`)
      .send({})
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({ gameId, launchUrl: 'https://games.example/launch/test/one' })
      })
  })

  it('synchronizes external games', async () => {
    await request(app)
      .post('/games/sync')
      .send({ aggregator: 'test' })
      .expect(200)
      .expect(({ body }) => {
        expect(syncResultsSchema.parse(body)).toEqual(body)
        expect(body).toEqual([{ status: 'ok', aggregator: 'test', synced: 1, rejected: 0 }])
      })
  })

  it('returns 200 with a failed status when the sync aggregator errors', async () => {
    const repository = new InMemoryGameRepository()
    const resolver = new GameResolver(repository).addSyncService(new FailingSyncService())
    const failingApp = createApp({ resolver, launchService: new GameLaunchService(repository) })

    await request(failingApp)
      .post('/games/sync')
      .send({ aggregator: 'failing' })
      .expect(200)
      .expect(({ body }) => {
        expect(syncResultsSchema.parse(body)).toEqual(body)
        expect(body).toEqual([{ status: 'failed', aggregator: 'failing', reason: 'sync exploded' }])
      })
  })

  it('returns 400 for invalid input and 404 for missing games', async () => {
    await request(app).get('/games/not-a-uuid').expect(400)
    await request(app).post('/games/sync').send({ aggregator: 42 }).expect(400)
    await request(app).get('/games/00000000-0000-4000-8000-000000000000').expect(404)
  })

  it('returns 502 when an upstream error reaches the error handler', async () => {
    const repository = new ThrowingRepository()
    const resolver = new GameResolver(repository).addSyncService(new FakeSyncService())
    const upstreamApp = createApp({ resolver, launchService: new GameLaunchService(repository) })

    await request(upstreamApp).post(`/games/${crypto.randomUUID()}/launch`).send({}).expect(502)
  })
})
