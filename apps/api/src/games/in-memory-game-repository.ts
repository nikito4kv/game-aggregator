import { randomUUID } from 'node:crypto'
import type { Game, GameDraft } from './game.js'
import { GameRepository } from './repository.js'

export class InMemoryGameRepository extends GameRepository {
  readonly #games = new Map<string, Game>()

  constructor(seed: readonly GameDraft[] = []) {
    super()
    for (const game of seed) this.store(game)
  }

  getById(id: string): Promise<Game | null> {
    return Promise.resolve(this.#games.get(id) ?? null)
  }

  find(): Promise<readonly Game[]> {
    return Promise.resolve([...this.#games.values()])
  }

  saveMany(items: readonly GameDraft[]): Promise<readonly Game[]> {
    return Promise.resolve(items.map((item) => this.store(item)))
  }

  private store(draft: GameDraft): Game {
    const existing = [...this.#games.values()].find(
      (game) => game.aggregator === draft.aggregator && game.externalId === draft.externalId,
    )
    const game = { ...draft, id: existing?.id ?? randomUUID() }
    this.#games.set(game.id, game)
    return game
  }
}
