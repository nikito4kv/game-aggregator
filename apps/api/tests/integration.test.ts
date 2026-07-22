import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { GameLaunchService } from '../src/games/game-launch-service.js'
import { GameResolver } from '../src/games/game-resolver.js'
import type { GameDraft } from '../src/games/game.js'
import { GameSyncService, type SyncOutcome } from '../src/games/game-sync-service.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'
import type { GameRepository } from '../src/games/repository.js'

function draft(overrides: Partial<GameDraft> = {}): GameDraft {
  return {
    aggregator: 'seed-ok',
    externalId: '1',
    name: 'Seeded Game',
    provider: 'Studio',
    category: 'slots',
    ...overrides,
  }
}

// Реальные sync-сервисы дергают внешний HTTP и адаптируют чужой формат;
// для интеграционных тестов достаточно сервиса, который сохраняет
// заданные drafts через repository — так же, как это делает saveMany изнутри adapter'ов.
class SeedingSyncService extends GameSyncService {
  readonly aggregator = 'seed-ok'
  constructor(
    private readonly repository: GameRepository,
    private readonly drafts: readonly GameDraft[],
  ) {
    super()
  }
  async sync(): Promise<SyncOutcome> {
    const saved = await this.repository.saveMany(this.drafts)
    return { aggregator: this.aggregator, synced: saved.length, rejected: 0 }
  }
}

class FailingSyncService extends GameSyncService {
  readonly aggregator = 'seed-failing'
  sync(): Promise<SyncOutcome> {
    return Promise.reject(new Error('boom'))
  }
}

describe('integration: sync stitched to GET /games over HTTP', () => {
  it('full cycle: sync populates the repository, GET /games paginates the result', async () => {
    const repository = new InMemoryGameRepository()
    const drafts = Array.from({ length: 5 }, (_, index) =>
      draft({ externalId: String(index), name: `Game ${index}` }),
    )
    const resolver = new GameResolver(repository).addSyncService(
      new SeedingSyncService(repository, drafts),
    )
    const app = createApp({ resolver, launchService: new GameLaunchService(repository) })

    await request(app)
      .post('/games/sync')
      .send({})
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual([{ status: 'ok', aggregator: 'seed-ok', synced: 5, rejected: 0 }])
      })

    await request(app)
      .get('/games?limit=2&offset=0')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(5)
        expect(body.items).toHaveLength(2)
      })
  })

  it('repeated sync is idempotent through HTTP: total does not grow', async () => {
    const repository = new InMemoryGameRepository()
    const drafts = Array.from({ length: 5 }, (_, index) =>
      draft({ externalId: String(index), name: `Game ${index}` }),
    )
    const resolver = new GameResolver(repository).addSyncService(
      new SeedingSyncService(repository, drafts),
    )
    const app = createApp({ resolver, launchService: new GameLaunchService(repository) })

    await request(app).post('/games/sync').send({}).expect(200)
    await request(app).post('/games/sync').send({}).expect(200)

    await request(app)
      .get('/games')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(5)
      })
  })

  it('one aggregator fails, the other succeeds: GET /games only sees the live one, sync reports both', async () => {
    const repository = new InMemoryGameRepository()
    const liveDraft = draft({ aggregator: 'live', externalId: '1', name: 'Live Game' })
    const resolver = new GameResolver(repository)
      .addSyncService(new SeedingSyncService(repository, [liveDraft]))
      .addSyncService(new FailingSyncService())
    const app = createApp({ resolver, launchService: new GameLaunchService(repository) })

    await request(app)
      .post('/games/sync')
      .send({})
      .expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(2)
        expect(body).toEqual(
          expect.arrayContaining([
            { status: 'ok', aggregator: 'seed-ok', synced: 1, rejected: 0 },
            { status: 'failed', aggregator: 'seed-failing', reason: 'boom' },
          ]),
        )
      })

    await request(app)
      .get('/games')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(1)
        expect(body.items[0].name).toBe('Live Game')
      })
  })
})
