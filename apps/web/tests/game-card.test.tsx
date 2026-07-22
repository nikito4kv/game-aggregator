import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { CASINO_COMPONENTS } from '../src/brands/casino/casino.components'
import { LIVE_COMPONENTS } from '../src/brands/live/live.components'
import { GameCard } from '../src/entities/game/ui/GameCard'
import { ComponentsProvider } from '../src/shared/ui/components-context'
import { game, server } from './test-server'

function renderCard(components = CASINO_COMPONENTS) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ComponentsProvider components={components}>
        <GameCard game={game} />
      </ComponentsProvider>
    </QueryClientProvider>,
  )
}

describe('GameCard', () => {
  it('uses the red and green buttons supplied by the global context', () => {
    const casino = renderCard()
    expect(screen.getByRole('button', { name: 'Играть' })).toHaveClass('bg-red-600')
    casino.unmount()
    renderCard(LIVE_COMPONENTS)
    expect(screen.getByRole('button', { name: 'Играть' })).toHaveClass('bg-emerald-600')
  })

  it('shows game data and the launch URL returned by API', async () => {
    renderCard()
    expect(screen.getByTestId('game-card')).toHaveTextContent('Fruit Fiesta')
    expect(screen.getByTestId('game-card')).toHaveTextContent('Demo Studio')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Играть' }))
    expect(await screen.findByRole('link', { name: 'Открыть игру' })).toHaveAttribute(
      'href',
      'https://games.example/launch/test',
    )
  })

  it('shows an alert and re-enables the button when launch fails', async () => {
    server.use(http.post('/api/games/:id/launch', () => HttpResponse.json({}, { status: 500 })))
    renderCard()
    const button = screen.getByRole('button', { name: 'Играть' })
    await userEvent.setup().click(button)
    expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось запустить игру')
    expect(button).toBeEnabled()
  })
})
