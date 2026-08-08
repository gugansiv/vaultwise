import { test, expect } from '../fixtures'
import { Vaultwise } from '../page-objects'
import { SEED } from '../global-setup'

test.describe('Vaultwise — Core smoke', () => {
  test('loads dashboard with seeded KPIs and charts', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.expectDashboardLoaded()
  })

  test('all 7 nav tabs render without error', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    const tabs = ['Transactions', 'Budgets', 'Notes', 'Statistics', 'Accounts', 'Settings']
    for (const t of tabs) {
      await app.navButton(t).click()
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('heading', { name: t })).toBeVisible()
    }
  })

  test('shows seeded accounts on the Accounts tab', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('accounts')
    await app.expectAccountVisible('Main Checking')
    await app.expectAccountVisible('Savings')
    await app.expectAccountVisible('Investment Portfolio')
  })

  test('shows seeded budgets on the Budgets tab', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('budgets')
    await app.expectBudgetVisible('Groceries')
    await app.expectBudgetVisible('Dining Out')
  })

  test('shows seeded notes on the Notes tab', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('notes')
    await app.expectNoteVisible('Tax Planning')
  })
})
