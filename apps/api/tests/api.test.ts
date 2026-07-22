import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { GameLaunchService } from '../src/games/game-launch-service.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { GameSyncService, type SyncResult } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

class FakeSyncService extends GameSyncService {
  readonly aggregator = 'test'
  sync(): Promise<SyncResult> {
    return Promise.resolve({ aggregator: 'test', synced: 1, rejected: 0 })
  }
}

describe('games API', () => {
  let app: ReturnType<typeof createApp>
  let gameId: string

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
    gameId = (await repository.find())[0]?.id ?? ''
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
      .expect(({ body }) => expect(body).toHaveLength(1))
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
      .expect(({ body }) => expect(body).toEqual([{ aggregator: 'test', synced: 1, rejected: 0 }]))
  })

  it('returns 400 for invalid input and 404 for missing games', async () => {
    await request(app).get('/games/not-a-uuid').expect(400)
    await request(app).post('/games/sync').send({ aggregator: 42 }).expect(400)
    await request(app).get('/games/00000000-0000-4000-8000-000000000000').expect(404)
  })
})
