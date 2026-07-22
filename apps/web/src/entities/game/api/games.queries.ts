import { queryOptions } from '@tanstack/react-query'
import { fetchGames, type GamesRequest } from './games.api'

export const gamesQuery = (request: GamesRequest = {}) =>
  queryOptions({
    queryKey: ['games', request],
    queryFn: () => fetchGames(request),
  })
