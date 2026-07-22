import { queryOptions } from '@tanstack/react-query'
import { fetchGames } from './games.api'

export const gamesQuery = () =>
  queryOptions({
    queryKey: ['games'],
    queryFn: fetchGames,
  })
