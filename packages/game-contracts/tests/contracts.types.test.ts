import { describe, expectTypeOf, it } from 'vitest'
import type { GameId, GameResponse, SyncResult } from '../src/index.js'

describe('contracts', () => {
  it('GameId не присваивается из произвольной строки', () => {
    expectTypeOf<string>().not.toMatchTypeOf<GameId>()
  })
  it('SyncResult различается по status', () => {
    expectTypeOf<Extract<SyncResult, { status: 'failed' }>>().toHaveProperty('reason')
    expectTypeOf<Extract<SyncResult, { status: 'ok' }>>().toHaveProperty('synced')
  })
  it('GameResponse содержит все поля домена', () => {
    expectTypeOf<GameResponse>().toHaveProperty('aggregator')
    expectTypeOf<GameResponse>().toHaveProperty('externalId')
  })
})
