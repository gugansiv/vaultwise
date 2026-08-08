import { test, expect } from '../fixtures'

test.describe('Vaultwise — responsive & visual', () => {
  test('mobile viewport hides desktop sidebar, shows hamburger', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForSelector('h1')
    await expect(page.locator('aside')).toBeHidden()
    await expect(page.getByRole('button', { name: '' }).first()).toBeVisible() // hamburger (aria-hidden icon button)
  })

  test('desktop viewport shows sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')
    await page.waitForSelector('h1')
    await expect(page.locator('aside')).toBeVisible()
  })

  test('mobile hamburger opens navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForSelector('h1')
    await page.locator('aside, header').getByRole('button').first().click()
    await expect(page.getByRole('button', { name: 'Accounts' })).toBeVisible()
  })

  test('dashboard top region matches visual baseline', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/')
    await page.waitForSelector('h1')
    await expect(page.getByText('Cashflow Overview')).toBeVisible()
    // Viewport-only shot: the KPI cards are above the fold and render
    // deterministically. Charts sit below and are inherently variable, so we
    // deliberately exclude them by not using fullPage.
    await expect(page).toHaveScreenshot('dashboard-top.png', { animations: 'disabled', maxDiffPixels: 5000, timeout: 15000 })
  })
})
