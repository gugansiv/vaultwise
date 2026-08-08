import { test, expect } from '../fixtures'
import { Vaultwise } from '../page-objects'

test.describe('Vaultwise — CRUD flows', () => {
  test('create an expense transaction and see it persist', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('transactions')
    const desc = `E2E Coffee ${Date.now()}`
    await app.addTransaction({
      type: 'Expense',
      description: desc,
      amount: '4.75',
      date: new Date().toISOString().split('T')[0],
      account: 'Main Checking',
      category: 'Groceries',
      note: 'auto-test',
    })
    await app.gotoTab('dashboard')
    await app.gotoTab('transactions')
    await app.expectTransactionVisible(desc)
  })

  test('create an income transaction', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('transactions')
    const desc = `E2E Refund ${Date.now()}`
    await app.addTransaction({
      type: 'Income',
      description: desc,
      amount: '120.00',
      account: 'Savings',
      category: 'Salary',
    })
    await app.expectTransactionVisible(desc)
  })

  test('create a budget', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('budgets')
    const name = `E2E Budget ${Date.now()}`
    await app.addBudget({ name, amount: '250', period: 'Weekly', category: 'Transport' })
    await app.expectBudgetVisible(name)
  })

  test('create an account', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('accounts')
    const name = `E2E Wallet ${Date.now()}`
    await app.addAccount({ name, type: 'Cash', balance: '75.5', currency: 'USD' })
    await app.expectAccountVisible(name)
  })

  test('create a note with priority and tags', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('notes')
    const title = `E2E Note ${Date.now()}`
    await app.addNote({ title, priority: 'High', tags: 'qa,auto' })
    await app.expectNoteVisible(title)
  })

  test('dashboard net worth is a positive currency value', async ({ page }) => {
    const app = new Vaultwise(page)
    await app.goto()
    await app.gotoTab('accounts')
    const value = (await app.netWorth.textContent()) || ''
    expect(value).toMatch(/\$[\d,]+/)
    const num = parseFloat(value.replace(/[$,]/g, ''))
    expect(num).toBeGreaterThan(0)
  })
})
