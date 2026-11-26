import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { gamesPageSchema } from '@game-aggregator/game-contracts'
import { createApp } from '../src/app.js'
import { GameLaunchService } from '../src/games/game-launch-service.js'
import { GameResolver } from '../src/games/game-resolver.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

describe('GET /games', () => {
  let app: ReturnType<typeof createApp>

  beforeEach(() => {
    const repository = new InMemoryGameRepository([
      {
        aggregator: 'a',
        externalId: '1',
        name: 'Fruit Fiesta',
        provider: 'Studio',
        category: 'slots',
      },
      {
        aggregator: 'a',
        externalId: '2',
        name: 'Blackjack Pro',
        provider: 'Studio',
        category: 'table',
      },
      {
        aggregator: 'b',
        externalId: '3',
        name: 'Fruit Ninja',
        provider: 'Studio',
        category: 'arcade',
      },
    ])
    const resolver = new GameResolver(repository)
    app = createApp({ resolver, launchService: new GameLaunchService(repository) })
  })

  it('returns { items, total } matching gamesPageSchema', async () => {
    await request(app)
      .get('/games')
      .expect(200)
      .expect(({ body }) => {
        expect(() => gamesPageSchema.parse(body)).not.toThrow()
        expect(body.total).toBe(3)
        expect(body.items).toHaveLength(3)
      })
  })

  it('defaults to limit 50, offset 0 when no params are given', async () => {
    await request(app)
      .get('/games')
      .expect(200)
      .expect(({ body }) => {
        expect(body.items).toHaveLength(3)
        expect(body.total).toBe(3)
      })
  })

  it('rejects an out-of-range limit', async () => {
    await request(app).get('/games?limit=1000').expect(400)
  })

  it('rejects a non-numeric limit', async () => {
    await request(app).get('/games?limit=abc').expect(400)
  })

  it('filters by category', async () => {
    await request(app)
      .get('/games?category=slots')
      .expect(200)
      .expect(({ body }) => {
        expect(body.total).toBe(1)
        expect(body.items).toHaveLength(1)
        expect(body.items[0].name).toBe('Fruit Fiesta')
      })
  })
})
