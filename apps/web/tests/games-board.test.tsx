import { gameIdSchema } from '@game-aggregator/game-contracts'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HttpResponse, http } from 'msw'
import { describe, expect, it } from 'vitest'
import { CASINO_COMPONENTS } from '../src/brands/casino/casino.components'
import { GamesBoard } from '../src/entities/game/ui/GamesBoard'
import { ComponentsProvider } from '../src/shared/ui/components-context'
import { game, server } from './test-server'

function renderBoard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <ComponentsProvider components={CASINO_COMPONENTS}>
        <GamesBoard />
      </ComponentsProvider>
    </QueryClientProvider>,
  )
}

describe('GamesBoard', () => {
  it('renders the list of games from items/total', async () => {
    renderBoard()
    expect(await screen.findByTestId('game-card')).toHaveTextContent(game.name)
    expect(screen.getByText('Показано 1 из 1')).toBeInTheDocument()
  })

  it('shows a message when the list is empty', async () => {
    server.use(http.get('/api/games', () => HttpResponse.json({ items: [], total: 0 })))
    renderBoard()
    expect(await screen.findByText('Игры не найдены')).toBeInTheDocument()
  })

  it('shows an alert on network error', async () => {
    server.use(http.get('/api/games', () => HttpResponse.error()))
    renderBoard()
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить игры')
  })
})

describe('GamesBoard sync', () => {
  const syncedGame = {
    ...game,
    id: gameIdSchema.parse('22222222-2222-4222-8222-222222222222'),
    externalId: 'roulette-x',
    name: 'Roulette X',
  }

  it('reloads the list after a successful sync and reports the outcome', async () => {
    let listRequests = 0
    server.use(
      http.get('/api/games', () => {
        listRequests += 1
        return listRequests === 1
          ? HttpResponse.json({ items: [game], total: 1 })
          : HttpResponse.json({ items: [game, syncedGame], total: 2 })
      }),
      http.post('/api/games/sync', () =>
        HttpResponse.json([{ status: 'ok', aggregator: 'aggregator-a', synced: 2, rejected: 1 }]),
      ),
    )
    renderBoard()
    await screen.findByText('Показано 1 из 1')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Синхронизировать' }))

    expect(await screen.findByText('aggregator-a: получено 2, отклонено 1')).toBeInTheDocument()
    expect(await screen.findByText('Показано 2 из 2')).toBeInTheDocument()
    expect(await screen.findByText('Roulette X')).toBeInTheDocument()
  })

  it('renders a failed aggregator without breaking the rest of the response', async () => {
    server.use(
      http.post('/api/games/sync', () =>
        HttpResponse.json([
          { status: 'ok', aggregator: 'aggregator-a', synced: 3, rejected: 0 },
          { status: 'failed', aggregator: 'aggregator-b', reason: 'aggregator-b unreachable' },
        ]),
      ),
    )
    renderBoard()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Синхронизировать' }))

    expect(
      await screen.findByText(
        'aggregator-a: получено 3; aggregator-b: ошибка — aggregator-b unreachable',
      ),
    ).toBeInTheDocument()
  })

  it('shows an alert when the sync request itself fails', async () => {
    server.use(http.post('/api/games/sync', () => HttpResponse.error()))
    renderBoard()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Синхронизировать' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось синхронизировать')
  })
})
