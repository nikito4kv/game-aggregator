import type { GameId } from '@game-aggregator/game-contracts'

export interface Game {
  readonly id: GameId
  readonly aggregator: string
  readonly externalId: string
  readonly name: string
  readonly provider: string
  readonly category: string
}

export type GameDraft = Omit<Game, 'id'>
