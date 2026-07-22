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
