import { test, expect } from '../fixtures'

test.describe('Vaultwise — API contract', () => {
  test('GET /api/summary returns seeded aggregates', async ({ request }) => {
    const res = await request.get('/api/summary')
    expect(res.ok()).toBeTruthy()
    const data = await res.json()
    expect(data).toHaveProperty('netWorth')
    expect(data).toHaveProperty('monthlyIncome')
    expect(data).toHaveProperty('monthlyExpense')
    expect(data).toHaveProperty('monthlyData')
    expect(Array.isArray(data.monthlyData)).toBe(true)
    expect(data).toHaveProperty('categoryBreakdown')
    expect(Array.isArray(data.categoryBreakdown)).toBe(true)
  })

  test('GET /api/transactions returns a list', async ({ request }) => {
    const res = await request.get('/api/transactions?limit=50')
    expect(res.ok()).toBeTruthy()
    const data = await res.json()
    expect(data).toHaveProperty('transactions')
    expect(Array.isArray(data.transactions)).toBe(true)
    expect(data.transactions.length).toBeGreaterThan(0)
  })

  test('GET /api/accounts returns seeded accounts', async ({ request }) => {
    const res = await request.get('/api/accounts')
    expect(res.ok()).toBeTruthy()
    const data = await res.json()
    expect(Array.isArray(data)).toBe(true)
    const names = data.map((a: { name: string }) => a.name)
    expect(names).toContain('Main Checking')
    expect(names).toContain('Savings')
  })

  test('GET /api/budgets returns seeded budgets', async ({ request }) => {
    const res = await request.get('/api/budgets')
    expect(res.ok()).toBeTruthy()
    const data = await res.json()
    expect(Array.isArray(data)).toBe(true)
    expect(data.length).toBeGreaterThanOrEqual(3)
  })

  test('GET /api/categories returns seeded categories', async ({ request }) => {
    const res = await request.get('/api/categories')
    expect(res.ok()).toBeTruthy()
    const data = await res.json()
    expect(Array.isArray(data)).toBe(true)
    expect(data.length).toBeGreaterThanOrEqual(12)
  })

  test('POST then DELETE a transaction keeps API consistent', async ({ request }) => {
    const create = await request.post('/api/transactions', {
      data: {
        description: 'API Test Txn',
        amount: 99.99,
        type: 'expense',
        date: new Date().toISOString(),
        accountId: 'acc-checking',
        categoryId: 'cat-groceries',
      },
    })
    expect(create.ok()).toBeTruthy()
    const created = await create.json()
    expect(created).toHaveProperty('id')

    const del = await request.delete(`/api/transactions?id=${created.id}`)
    expect(del.ok()).toBeTruthy()
  })
})
