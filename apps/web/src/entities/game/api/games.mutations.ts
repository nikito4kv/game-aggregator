import { useMutation } from '@tanstack/react-query'
import { launchGame } from './games.api'

export function useLaunchGame() {
  return useMutation({ mutationFn: launchGame })
}
