import type { GameResponse } from '@game-aggregator/game-contracts'
import { useLaunchGame } from '../api/games.mutations'
import { useComponents } from '../../../shared/ui/components-context'
import styles from './GameCard.module.scss'

export function GameCard({ game }: { readonly game: GameResponse }) {
  const { Button } = useComponents()
  const launch = useLaunchGame()

  return (
    <article className={styles.card} data-testid="game-card">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
        {game.provider}
      </p>
      <h2 className="mt-2 text-xl font-bold text-slate-950">{game.name}</h2>
      <p className={styles.metadata}>{game.category}</p>
      <Button type="button" disabled={launch.isPending} onClick={() => launch.mutate(game.id)}>
        {launch.isPending ? 'Запуск…' : 'Играть'}
      </Button>
      {launch.isError ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          Не удалось запустить игру
        </p>
      ) : null}
      {launch.data === undefined ? null : (
        <p role="status" className="mt-3 text-sm text-slate-600">
          <a href={launch.data.launchUrl}>Открыть игру</a>
        </p>
      )}
    </article>
  )
}
