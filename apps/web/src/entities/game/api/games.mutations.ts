import { useMutation, useQueryClient } from '@tanstack/react-query'
import { launchGame, syncGames } from './games.api'
import { GAMES_QUERY_KEY } from './games.queries'

export function useLaunchGame() {
  return useMutation({ mutationFn: launchGame })
}

export function useSyncGames() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: syncGames,
    // Синхронизация меняет каталог на сервере, поэтому список перезапрашивается.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [GAMES_QUERY_KEY] }),
  })
}
