import { describe, expect, it } from 'vitest'
import { adaptAggregatorAGame } from '../src/games/aggregators/aggregator-a.js'
import { adaptAggregatorBGame } from '../src/games/aggregators/aggregator-b.js'

describe('aggregator adapters', () => {
  it('adapts Aggregator A snake_case fields', () => {
    expect(
      adaptAggregatorAGame({
        game_id: 'a-1',
        game_name: 'A Game',
        studio: 'Studio A',
        game_type: 'slots',
      }),
    ).toEqual({
      ok: true,
      game: {
        aggregator: 'aggregator-a',
        externalId: 'a-1',
        name: 'A Game',
        provider: 'Studio A',
        category: 'slots',
      },
    })
  })

  it('rejects an invalid Aggregator A item', () => {
    expect(adaptAggregatorAGame({ game_id: '' })).toMatchObject({ ok: false })
  })

  it('adapts Aggregator B camelCase fields', () => {
    expect(
      adaptAggregatorBGame({
        id: 'b-1',
        title: 'B Game',
        provider: 'Studio B',
        category: 'live',
      }),
    ).toEqual({
      ok: true,
      game: {
        aggregator: 'aggregator-b',
        externalId: 'b-1',
        name: 'B Game',
        provider: 'Studio B',
        category: 'live',
      },
    })
  })

  it('rejects an invalid Aggregator B item', () => {
    expect(adaptAggregatorBGame({ id: 1 })).toMatchObject({ ok: false })
  })
})
