import { describe, expect, it } from 'vitest'
import type { GameDraft } from '../src/games/game.js'
import { InMemoryGameRepository } from '../src/games/in-memory-game-repository.js'

function draft(overrides: Partial<GameDraft> = {}): GameDraft {
  return {
    aggregator: 'aggregator-a',
    externalId: '1',
    name: 'Game',
    provider: 'Studio',
    category: 'slots',
    ...overrides,
  }
}

describe('InMemoryGameRepository', () => {
  it('upserts idempotently: saving the same natural key twice keeps the same id, no duplicates', async () => {
    const repository = new InMemoryGameRepository()
    const [first] = await repository.saveMany([draft({ name: 'Original' })])
    const [second] = await repository.saveMany([draft({ name: 'Updated' })])

    expect(first?.id).toBe(second?.id)
    expect(second?.name).toBe('Updated')

    const page = await repository.find({ limit: 50, offset: 0 })
    expect(page.total).toBe(1)
    expect(page.items).toHaveLength(1)
    expect(page.items[0]?.name).toBe('Updated')
  })

  it('paginates: total counts the filtered set, items are sliced by limit/offset', async () => {
    const repository = new InMemoryGameRepository()
    await repository.saveMany(
      Array.from({ length: 5 }, (_, index) =>
        draft({ externalId: String(index), name: `Game ${index}` }),
      ),
    )

    const page = await repository.find({ limit: 2, offset: 1 })
    expect(page.total).toBe(5)
    expect(page.items).toHaveLength(2)
    expect(page.items.map((game) => game.name)).toEqual(['Game 1', 'Game 2'])
  })

  it('filters by category and does a case-insensitive name search', async () => {
    const repository = new InMemoryGameRepository()
    await repository.saveMany([
      draft({ externalId: '1', name: 'Fruit Fiesta', category: 'slots' }),
      draft({ externalId: '2', name: 'Blackjack Pro', category: 'table' }),
      draft({ externalId: '3', name: 'Fruit Ninja', category: 'arcade' }),
    ])

    const byCategory = await repository.find({ limit: 50, offset: 0, category: 'slots' })
    expect(byCategory.total).toBe(1)
    expect(byCategory.items[0]?.name).toBe('Fruit Fiesta')

    const bySearch = await repository.find({ limit: 50, offset: 0, search: 'fruit' })
    expect(bySearch.total).toBe(2)
    expect(bySearch.items.map((game) => game.name).sort()).toEqual(['Fruit Fiesta', 'Fruit Ninja'])
  })

  it('does not conflict when different aggregators share the same externalId', async () => {
    const repository = new InMemoryGameRepository()
    const [a] = await repository.saveMany([
      draft({ aggregator: 'aggregator-a', externalId: 'shared' }),
    ])
    const [b] = await repository.saveMany([
      draft({ aggregator: 'aggregator-b', externalId: 'shared' }),
    ])

    expect(a?.id).not.toBe(b?.id)
    const page = await repository.find({ limit: 50, offset: 0 })
    expect(page.total).toBe(2)
  })

  it('saveMany stays fast for large batches and repeated upserts (perf smoke, not a benchmark)', async () => {
    const repository = new InMemoryGameRepository()
    const items = Array.from({ length: 10_000 }, (_, index) =>
      draft({ externalId: String(index), name: `Game ${index}` }),
    )

    const start = performance.now()
    await repository.saveMany(items)
    await repository.saveMany(items)
    const elapsedMs = performance.now() - start

    expect(elapsedMs).toBeLessThan(1_000)
    const page = await repository.find({ limit: 1, offset: 0 })
    expect(page.total).toBe(10_000)
  })
})
