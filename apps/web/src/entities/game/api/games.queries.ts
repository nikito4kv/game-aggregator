import { queryOptions } from '@tanstack/react-query'
import { fetchGames, type GamesRequest } from './games.api'

export const GAMES_QUERY_KEY = 'games'

export const gamesQuery = (request: GamesRequest = {}) =>
  queryOptions({
    queryKey: [GAMES_QUERY_KEY, request],
    queryFn: () => fetchGames(request),
  })
