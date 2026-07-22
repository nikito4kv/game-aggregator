import { useQuery } from '@tanstack/react-query'
import { gamesQuery } from '../api/games.queries'
import { GameCard } from './GameCard'

export function GamesBoard() {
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
