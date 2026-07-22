import { expect, test } from '@playwright/test'

test('shows the game on both pages with brand buttons and launches it', async ({ page }) => {
  await page.goto('/casino')
  await expect(page.getByText('Fruit Fiesta')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Играть' })).toHaveClass(/bg-red-600/)
  await page.getByRole('button', { name: 'Играть' }).click()
  await expect(page.getByRole('link', { name: 'Открыть игру' })).toHaveAttribute(
    'href',
    /games\.example/,
  )

  await page.getByRole('button', { name: 'Live' }).click()
  await expect(page).toHaveURL(/\/live$/)
  await expect(page.getByRole('button', { name: 'Играть' })).toHaveClass(/bg-emerald-600/)
})

test('synchronizes both aggregators and shows the imported games', async ({ page }) => {
  await page.goto('/casino')
  await expect(page.getByTestId('game-card')).toHaveCount(1)

  await page.getByRole('button', { name: 'Синхронизировать' }).click()

  // Агрегатор A отдаёт три игры, одна из них намеренно невалидна.
  await expect(page.getByRole('status')).toHaveText(
    'aggregator-a: получено 2, отклонено 1; aggregator-b: получено 2',
  )
  await expect(page.getByText('Roulette X')).toBeVisible()
  await expect(page.getByText('Live Blackjack')).toBeVisible()
  await expect(page.getByTestId('game-card')).toHaveCount(5)
})

test('shows an error state when API is down', async ({ page }) => {
  await page.route('**/api/games**', (route) => route.abort())
  await page.goto('/casino')
  await expect(page.getByRole('alert')).toHaveText('Не удалось загрузить игры')
})
