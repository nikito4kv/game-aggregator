import { randomUUID } from 'node:crypto'
import type { GameId, GameQuery } from '@game-aggregator/game-contracts'
import type { Game, GameDraft } from './game.js'
import { GameRepository, type Page } from './repository.js'

export class InMemoryGameRepository extends GameRepository {
  readonly #games = new Map<GameId, Game>()
  readonly #idByExternalKey = new Map<string, GameId>() // `${aggregator}:${externalId}` → id

  constructor(seed: readonly GameDraft[] = []) {
    super()
    for (const game of seed) this.store(game)
  }

  getById(id: GameId): Promise<Game | null> {
    return Promise.resolve(this.#games.get(id) ?? null)
  }

  find(query: GameQuery): Promise<Page<Game>> {
    const search = query.search?.toLowerCase()
    const filtered = [...this.#games.values()].filter(
      (game) =>
        (query.category === undefined || game.category === query.category) &&
        (search === undefined || game.name.toLowerCase().includes(search)),
    )
    return Promise.resolve({
      items: filtered.slice(query.offset, query.offset + query.limit),
      total: filtered.length,
    })
  }

  saveMany(items: readonly GameDraft[]): Promise<readonly Game[]> {
    return Promise.resolve(items.map((item) => this.store(item)))
  }

  private store(draft: GameDraft): Game {
    const key = `${draft.aggregator}:${draft.externalId}`
    const existingId = this.#idByExternalKey.get(key)
    const game: Game = { ...draft, id: existingId ?? (randomUUID() as GameId) }
    this.#games.set(game.id, game)
    this.#idByExternalKey.set(key, game.id)
    return game
  }
}
