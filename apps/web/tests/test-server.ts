import { gameIdSchema, type GameResponse } from '@game-aggregator/game-contracts'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const game: GameResponse = {
  id: gameIdSchema.parse('11111111-1111-4111-8111-111111111111'),
  aggregator: 'aggregator-a',
  externalId: 'fruit-fiesta',
  name: 'Fruit Fiesta',
  provider: 'Demo Studio',
  category: 'slots',
}

export const server = setupServer(
  http.get('/api/games', ({ request }) => {
    const url = new URL(request.url)
    const limit = Number(url.searchParams.get('limit') ?? '50')
    const offset = Number(url.searchParams.get('offset') ?? '0')
    const items = [game].slice(offset, offset + limit)
    return HttpResponse.json({ items, total: 1 })
  }),
  http.post('/api/games/sync', () =>
    HttpResponse.json([{ status: 'ok', aggregator: 'aggregator-a', synced: 1, rejected: 0 }]),
  ),
  http.post('/api/games/:id/launch', ({ params }) =>
    HttpResponse.json({
      gameId: params.id,
      launchUrl: 'https://games.example/launch/test',
    }),
  ),
)
