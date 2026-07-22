import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { App } from '../src/app/App'

describe('App', () => {
  it('switches between the casino and live routes via navigation', async () => {
    render(<App />)
    expect(await screen.findByTestId('game-card')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Casino' })).toHaveAttribute('aria-current', 'page')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Live' }))
    expect(screen.getByRole('button', { name: 'Live' })).toHaveAttribute('aria-current', 'page')
    expect(window.location.pathname).toBe('/live')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Casino' }))
    expect(screen.getByRole('button', { name: 'Casino' })).toHaveAttribute('aria-current', 'page')
  })
})
