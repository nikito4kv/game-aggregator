import type { GameDraft } from './game.js'
import type { GameRepository } from './repository.js'

export type AdaptResult =
  | { readonly ok: true; readonly game: GameDraft }
  | { readonly ok: false; readonly message: string }

export interface SyncResult {
  readonly aggregator: string
  readonly synced: number
  readonly rejected: number
}

export abstract class GameSyncService {
  abstract readonly aggregator: string
  abstract sync(): Promise<SyncResult>
}

export abstract class AdapterGameSyncService<TExternal> extends GameSyncService {
  protected constructor(protected readonly repository: GameRepository) {
    super()
  }

  async sync(): Promise<SyncResult> {
    const externalGames = await this.fetchGames()
    const adapted = externalGames.map((item) => this.adapt(item))
    const valid = adapted
      .filter((result): result is Extract<AdaptResult, { ok: true }> => result.ok)
      .map((result) => result.game)
    const saved = await this.repository.saveMany(valid)
    return {
      aggregator: this.aggregator,
      synced: saved.length,
      rejected: externalGames.length - valid.length,
    }
  }

  protected abstract fetchGames(): Promise<readonly TExternal[]>
  protected abstract adapt(item: TExternal): AdaptResult
}
