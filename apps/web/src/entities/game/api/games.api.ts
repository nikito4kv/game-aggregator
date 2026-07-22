import {
  gamesSchema,
  launchResponseSchema,
  type GameResponse,
  type LaunchResponse,
} from '@betcraft/game-contracts'

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error('API request failed')
  return response.json() as Promise<unknown>
}

export async function fetchGames(): Promise<readonly GameResponse[]> {
  return gamesSchema.parse(await readJson(await fetch('/api/games')))
}

export async function launchGame(gameId: string): Promise<LaunchResponse> {
  return launchResponseSchema.parse(
    await readJson(
      await fetch(`/api/games/${gameId}/launch`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }),
    ),
  )
}
