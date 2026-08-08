import { Page, Locator, expect } from '@playwright/test'

const TABS = ['dashboard', 'transactions', 'budgets', 'notes', 'statistics', 'accounts', 'settings'] as const
export type Tab = (typeof TABS)[number]

export class Vaultwise {
  readonly page: Page
  constructor(page: Page) {
    this.page = page
  }

  // -- Navigation -----------------------------------------------------------
  get aside() {
    return this.page.locator('aside')
  }
  navButton(label: string) {
    return this.page.locator('aside button', { hasText: label }).first()
  }
  async gotoTab(tab: Tab) {
    await this.navButton(tab.charAt(0).toUpperCase() + tab.slice(1)).click()
    await this.page.waitForLoadState('networkidle')
  }
  async goto() {
    await this.page.goto('/')
    await this.page.waitForSelector('h1', { timeout: 30000 })
    await expect(this.page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  }

  // -- Dashboard ------------------------------------------------------------
  get kpiNetWorth() {
    return this.page.locator('text=Net Worth').locator('xpath=ancestor::div[contains(@class,"Card")]').first()
  }
  get cashflowChart() {
    return this.page.getByText('Cashflow Overview')
  }
  get categoryChart() {
    return this.page.getByText('Spending by Category')
  }
  async expectDashboardLoaded() {
    await expect(this.page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
    await expect(this.cashflowChart).toBeVisible()
    await expect(this.categoryChart).toBeVisible()
    // KPI values are currency-formatted
    await expect(this.page.getByText(/\$/).first()).toBeVisible()
  }

  // -- Transactions ---------------------------------------------------------
  async openAddTransactionDialog() {
    await this.page.getByRole('button', { name: /Add Transaction|Add/i }).first().click()
    const dlg = this.page.getByRole('dialog')
    await expect(dlg).toBeVisible()
    return dlg
  }
  async addTransaction(opts: {
    type: 'Expense' | 'Income'
    description: string
    amount: string
    date?: string
    account: string
    category: string
    note?: string
  }) {
    const dlg = await this.openAddTransactionDialog()
    // Type toggle buttons (Expense/Income) have no title attr — safe to target directly.
    await dlg.locator('button:not([title])', { hasText: new RegExp(`^${opts.type}$`) }).click()
    await dlg.getByPlaceholder('What was it for?').fill(opts.description)
    await dlg.getByPlaceholder('0.00').fill(opts.amount)
    if (opts.date) await dlg.locator('input[type="date"]').fill(opts.date)
    // Account select
    await dlg.locator('button:has-text("Select account")').click()
    await this.page.getByRole('option', { name: new RegExp(opts.account) }).click()
    // Category select
    await dlg.locator('button:has-text("Select category")').click()
    await this.page.getByRole('option', { name: new RegExp(`^${opts.category}$`) }).click()
    if (opts.note) await dlg.getByPlaceholder(/optional note/i).fill(opts.note)
    await dlg.getByRole('button', { name: 'Add Transaction' }).click()
    await expect(dlg).toBeHidden({ timeout: 10000 })
    await this.page.waitForLoadState('networkidle')
  }
  async expectTransactionVisible(description: string) {
    await expect(this.page.getByText(description).first()).toBeVisible()
  }

  // -- Budgets ---------------------------------------------------------------
  async openAddBudgetDialog() {
    await this.page.getByRole('button', { name: /Add Budget/i }).first().click()
    const dlg = this.page.getByRole('dialog')
    await expect(dlg).toBeVisible()
    return dlg
  }
  async addBudget(opts: { name: string; amount: string; period?: string; category?: string; account?: string }) {
    const dlg = await this.openAddBudgetDialog()
    await dlg.locator('#bname').fill(opts.name)
    await dlg.locator('#bamount').fill(opts.amount)
    if (opts.period) {
      await dlg.locator('button:has-text("Monthly")').first().click()
      await this.page.getByRole('option', { name: opts.period, exact: true }).click()
    }
    if (opts.category) {
      await dlg.locator('button:has-text("None")').nth(1).click()
      await this.page.getByRole('option', { name: opts.category }).click()
    }
    await dlg.getByRole('button', { name: /Create|Update/i }).click()
    await expect(dlg).toBeHidden({ timeout: 10000 })
    await this.page.waitForLoadState('networkidle')
  }
  async expectBudgetVisible(name: string) {
    await expect(this.page.getByText(name).first()).toBeVisible()
  }

  // -- Accounts --------------------------------------------------------------
  async addAccount(opts: { name: string; type: string; balance: string; currency?: string }) {
    await this.page.getByRole('button', { name: /Add Account/i }).first().click()
    const dlg = this.page.getByRole('dialog')
    await expect(dlg).toBeVisible()
    await dlg.locator('#account-name').fill(opts.name)
    // Type toggle buttons have no title attr; icon buttons DO (title=type) → exclude them.
    await dlg.locator('button:not([title])', { hasText: new RegExp(`^${opts.type}$`) }).click()
    await dlg.locator('#account-balance').fill(opts.balance)
    if (opts.currency) {
      await dlg.locator('button:has-text("USD")').first().click()
      await this.page.getByRole('option', { name: new RegExp(opts.currency) }).click()
    }
    await dlg.getByRole('button', { name: 'Add Account' }).click()
    await expect(dlg).toBeHidden({ timeout: 10000 })
    await this.page.waitForLoadState('networkidle')
  }
  async expectAccountVisible(name: string) {
    await expect(this.page.getByText(name).first()).toBeVisible()
  }
  get netWorth() {
    return this.page.locator('text=Total Net Worth').locator('xpath=following-sibling::span').first()
  }

  // -- Notes -----------------------------------------------------------------
  async addNote(opts: { title: string; priority?: string; tags?: string }) {
    await this.page.getByRole('button', { name: /Add/i }).first().click()
    const dlg = this.page.getByRole('dialog')
    await expect(dlg).toBeVisible()
    await dlg.getByPlaceholder('Note title...').fill(opts.title)
    if (opts.priority) {
      await dlg.locator('button:has-text("None")').first().click()
      await this.page.getByRole('option', { name: opts.priority, exact: true }).click()
    }
    if (opts.tags) await dlg.getByPlaceholder(/bill, urgent/i).fill(opts.tags)
    await dlg.getByRole('button', { name: /Add Note/i }).click()
    await expect(dlg).toBeHidden({ timeout: 10000 })
    await this.page.waitForLoadState('networkidle')
  }
  async expectNoteVisible(title: string) {
    await expect(this.page.getByText(title).first()).toBeVisible()
  }
}
