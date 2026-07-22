import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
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
