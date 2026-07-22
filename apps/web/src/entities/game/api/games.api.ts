import {
  gamesPageSchema,
  launchResponseSchema,
  type GamesPage,
  type LaunchResponse,
} from '@betcraft/game-contracts'

async function readJson(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error('API request failed')
  return response.json() as Promise<unknown>
}

export interface GamesRequest {
  readonly limit?: number
  readonly offset?: number
  readonly category?: string
  readonly search?: string
}

export async function fetchGames(request: GamesRequest = {}): Promise<GamesPage> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(request)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const query = params.size > 0 ? `?${params.toString()}` : ''
  return gamesPageSchema.parse(await readJson(await fetch(`/api/games${query}`)))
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
