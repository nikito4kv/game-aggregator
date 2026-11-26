import type { SyncResult } from '@game-aggregator/game-contracts'
import { useQuery } from '@tanstack/react-query'
import { useComponents } from '../../../shared/ui/components-context'
import { useSyncGames } from '../api/games.mutations'
import { gamesQuery } from '../api/games.queries'
import { GameCard } from './GameCard'

function formatSyncResult(result: SyncResult): string {
  if (result.status === 'failed') return `${result.aggregator}: ошибка — ${result.reason}`
  const rejected = result.rejected > 0 ? `, отклонено ${result.rejected}` : ''
  return `${result.aggregator}: получено ${result.synced}${rejected}`
}

function SyncPanel() {
  const { Button } = useComponents()
  const sync = useSyncGames()

  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <Button type="button" disabled={sync.isPending} onClick={() => sync.mutate()}>
        {sync.isPending ? 'Синхронизация…' : 'Синхронизировать'}
      </Button>
      {sync.isError ? (
        <span role="alert" className="text-sm text-red-700">
          Не удалось синхронизировать
        </span>
      ) : null}
      {sync.data === undefined ? null : (
        <span role="status" className="text-sm text-slate-600">
          {sync.data.map(formatSyncResult).join('; ')}
        </span>
      )}
    </div>
  )
}

function GamesList() {
  const games = useQuery(gamesQuery())
  if (games.isPending) return <p role="status">Загрузка игр…</p>
  if (games.isError) return <p role="alert">Не удалось загрузить игры</p>
  if (games.data.items.length === 0) return <p>Игры не найдены</p>
  return (
    <div>
      <p className="mb-4 text-sm text-slate-500">
        Показано {games.data.items.length} из {games.data.total}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {games.data.items.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </div>
  )
}

export function GamesBoard() {
  return (
    <div>
      <SyncPanel />
      <GamesList />
    </div>
  )
}
