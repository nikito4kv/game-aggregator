import type { GameResponse } from '@betcraft/game-contracts'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'

export const game: GameResponse = {
  id: '11111111-1111-4111-8111-111111111111',
  aggregator: 'aggregator-a',
  externalId: 'fruit-fiesta',
  name: 'Fruit Fiesta',
  provider: 'Demo Studio',
  category: 'slots',
}

export const server = setupServer(
  http.get('/api/games', () => HttpResponse.json([game])),
  http.post('/api/games/:id/launch', ({ params }) =>
    HttpResponse.json({
      gameId: params.id,
      launchUrl: 'https://games.example/launch/test',
    }),
  ),
)
