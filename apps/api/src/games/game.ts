export interface Game {
  readonly id: string
  readonly aggregator: string
  readonly externalId: string
  readonly name: string
  readonly provider: string
  readonly category: string
}

export type GameDraft = Omit<Game, 'id'>
