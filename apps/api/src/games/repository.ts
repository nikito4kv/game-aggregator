import type { Game, GameDraft } from './game.js'

export abstract class Repository<TEntity, TId, TDraft> {
  abstract getById(id: TId): Promise<TEntity | null>
  abstract find(): Promise<readonly TEntity[]>
  abstract saveMany(items: readonly TDraft[]): Promise<readonly TEntity[]>
}

export abstract class GameRepository extends Repository<Game, string, GameDraft> {}
