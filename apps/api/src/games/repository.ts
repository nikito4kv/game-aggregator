import type { GameId, GameQuery } from '@game-aggregator/game-contracts'
import type { Game, GameDraft } from './game.js'

export interface Page<TEntity> {
  readonly items: readonly TEntity[]
  readonly total: number
}

export abstract class Repository<TEntity, TId, TDraft> {
  abstract getById(id: TId): Promise<TEntity | null>
  abstract find(query: GameQuery): Promise<Page<TEntity>>
  /**
   * Upsert: элемент с уже известным естественным ключом обновляется с сохранением id.
   * Для games естественный ключ — пара (aggregator, externalId),
   * в SQL-реализации — ON CONFLICT (aggregator, external_id) DO UPDATE.
   */
  abstract saveMany(items: readonly TDraft[]): Promise<readonly TEntity[]>
}

export abstract class GameRepository extends Repository<Game, GameId, GameDraft> {}
