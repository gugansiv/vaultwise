import { PrismaClient } from '@prisma/client'
const db = new PrismaClient()

async function seed() {
  // Categories
  const categories = await Promise.all([
    db.category.upsert({ where: { id: 'cat-salary' }, update: {}, create: { id: 'cat-salary', name: 'Salary', icon: 'briefcase', color: '#10b981', type: 'income' } }),
    db.category.upsert({ where: { id: 'cat-freelance' }, update: {}, create: { id: 'cat-freelance', name: 'Freelance', icon: 'laptop', color: '#06b6d4', type: 'income' } }),
    db.category.upsert({ where: { id: 'cat-investments' }, update: {}, create: { id: 'cat-investments', name: 'Investments', icon: 'trending-up', color: '#8b5cf6', type: 'income' } }),
    db.category.upsert({ where: { id: 'cat-groceries' }, update: {}, create: { id: 'cat-groceries', name: 'Groceries', icon: 'shopping-cart', color: '#f59e0b', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-dining' }, update: {}, create: { id: 'cat-dining', name: 'Dining Out', icon: 'utensils', color: '#ef4444', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-transport' }, update: {}, create: { id: 'cat-transport', name: 'Transport', icon: 'car', color: '#3b82f6', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-utilities' }, update: {}, create: { id: 'cat-utilities', name: 'Utilities', icon: 'zap', color: '#f97316', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-entertainment' }, update: {}, create: { id: 'cat-entertainment', name: 'Entertainment', icon: 'film', color: '#ec4899', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-shopping' }, update: {}, create: { id: 'cat-shopping', name: 'Shopping', icon: 'bag', color: '#a855f7', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-health' }, update: {}, create: { id: 'cat-health', name: 'Healthcare', icon: 'heart', color: '#14b8a6', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-subscriptions' }, update: {}, create: { id: 'cat-subscriptions', name: 'Subscriptions', icon: 'repeat', color: '#6366f1', type: 'expense' } }),
    db.category.upsert({ where: { id: 'cat-rent' }, update: {}, create: { id: 'cat-rent', name: 'Rent', icon: 'home', color: '#78716c', type: 'expense' } }),
  ])

  // Accounts
  const accounts = await Promise.all([
    db.account.upsert({ where: { id: 'acc-checking' }, update: {}, create: { id: 'acc-checking', name: 'Main Checking', type: 'checking', balance: 12450.80, currency: 'USD', icon: 'landmark', color: '#10b981' } }),
    db.account.upsert({ where: { id: 'acc-savings' }, update: {}, create: { id: 'acc-savings', name: 'Savings', type: 'savings', balance: 34200.00, currency: 'USD', icon: 'piggy-bank', color: '#06b6d4' } }),
    db.account.upsert({ where: { id: 'acc-investment' }, update: {}, create: { id: 'acc-investment', name: 'Investment Portfolio', type: 'investment', balance: 58750.00, currency: 'USD', icon: 'trending-up', color: '#8b5cf6' } }),
    db.account.upsert({ where: { id: 'acc-credit' }, update: {}, create: { id: 'acc-credit', name: 'Credit Card', type: 'credit_card', balance: -2150.30, currency: 'USD', icon: 'credit-card', color: '#ef4444' } }),
    db.account.upsert({ where: { id: 'acc-cash' }, update: {}, create: { id: 'acc-cash', name: 'Cash', type: 'cash', balance: 340.00, currency: 'USD', icon: 'banknote', color: '#f59e0b' } }),
  ])

  // Transactions - generate realistic 6 months of data
  const now = new Date()
  const transactions: { amount: number; type: string; description: string; date: Date; accountId: string; categoryId: string; note?: string }[] = []

  for (let m = 5; m >= 0; m--) {
    const month = new Date(now.getFullYear(), now.getMonth() - m, 1)

    // Salary
    transactions.push({ amount: 5200, type: 'income', description: 'Monthly Salary', date: new Date(month.getFullYear(), month.getMonth(), 1), accountId: 'acc-checking', categoryId: 'cat-salary' })
    // Freelance (some months)
    if (m % 2 === 0) transactions.push({ amount: 1800, type: 'income', description: 'Freelance Project Payment', date: new Date(month.getFullYear(), month.getMonth(), 15), accountId: 'acc-checking', categoryId: 'cat-freelance', note: 'Web design project' })
    // Rent
    transactions.push({ amount: 1800, type: 'expense', description: 'Apartment Rent', date: new Date(month.getFullYear(), month.getMonth(), 1), accountId: 'acc-checking', categoryId: 'cat-rent' })
    // Groceries (multiple per month)
    for (let g = 0; g < 4; g++) {
      transactions.push({ amount: 65 + Math.random() * 80, type: 'expense', description: ['Whole Foods Market', 'Trader Joe\'s', 'Costco', 'Local Grocery'][g], date: new Date(month.getFullYear(), month.getMonth(), 3 + g * 7), accountId: 'acc-checking', categoryId: 'cat-groceries' })
    }
    // Dining
    for (let d = 0; d < 3; d++) {
      transactions.push({ amount: 25 + Math.random() * 55, type: 'expense', description: ['Olive Garden', 'Sushi Place', 'Local Cafe', 'Pizza Night', 'Thai Restaurant', 'Burger Joint'][m * 3 + d] || 'Restaurant', date: new Date(month.getFullYear(), month.getMonth(), 5 + d * 9), accountId: 'acc-credit', categoryId: 'cat-dining' })
    }
    // Transport
    transactions.push({ amount: 45 + Math.random() * 30, type: 'expense', description: 'Gas Station', date: new Date(month.getFullYear(), month.getMonth(), 10), accountId: 'acc-credit', categoryId: 'cat-transport' })
    if (m % 3 === 0) transactions.push({ amount: 120, type: 'expense', description: 'Car Insurance', date: new Date(month.getFullYear(), month.getMonth(), 5), accountId: 'acc-checking', categoryId: 'cat-transport' })
    // Utilities
    transactions.push({ amount: 85 + Math.random() * 40, type: 'expense', description: 'Electric Bill', date: new Date(month.getFullYear(), month.getMonth(), 12), accountId: 'acc-checking', categoryId: 'cat-utilities' })
    transactions.push({ amount: 65, type: 'expense', description: 'Internet Service', date: new Date(month.getFullYear(), month.getMonth(), 12), accountId: 'acc-checking', categoryId: 'cat-utilities' })
    transactions.push({ amount: 45, type: 'expense', description: 'Phone Plan', date: new Date(month.getFullYear(), month.getMonth(), 8), accountId: 'acc-checking', categoryId: 'cat-utilities' })
    // Entertainment
    transactions.push({ amount: 15.99, type: 'expense', description: 'Streaming Service', date: new Date(month.getFullYear(), month.getMonth(), 1), accountId: 'acc-credit', categoryId: 'cat-entertainment' })
    if (m % 2 === 1) transactions.push({ amount: 40 + Math.random() * 30, type: 'expense', description: 'Concert Tickets', date: new Date(month.getFullYear(), month.getMonth(), 20), accountId: 'acc-credit', categoryId: 'cat-entertainment' })
    // Subscriptions
    transactions.push({ amount: 9.99, type: 'expense', description: 'Cloud Storage Plan', date: new Date(month.getFullYear(), month.getMonth(), 1), accountId: 'acc-credit', categoryId: 'cat-subscriptions' })
    transactions.push({ amount: 14.99, type: 'expense', description: 'Design Tool Subscription', date: new Date(month.getFullYear(), month.getMonth(), 1), accountId: 'acc-credit', categoryId: 'cat-subscriptions' })
    // Shopping (some months)
    if (m % 3 !== 2) transactions.push({ amount: 60 + Math.random() * 140, type: 'expense', description: ['Amazon Order', 'Clothing Store', 'Electronics Shop'][m % 3], date: new Date(month.getFullYear(), month.getMonth(), 18), accountId: 'acc-credit', categoryId: 'cat-shopping' })
    // Healthcare
    if (m % 4 === 0) transactions.push({ amount: 75, type: 'expense', description: 'Doctor Visit Copay', date: new Date(month.getFullYear(), month.getMonth(), 22), accountId: 'acc-checking', categoryId: 'cat-health' })
    // Investment contribution
    transactions.push({ amount: 500, type: 'expense', description: 'Monthly Investment', date: new Date(month.getFullYear(), month.getMonth(), 25), accountId: 'acc-checking', categoryId: 'cat-investments', note: 'Index fund contribution' })
  }

  for (const t of transactions) {
    await db.transaction.create({
      data: { ...t, amount: Math.round(t.amount * 100) / 100 },
    })
  }

  // Budgets
  await Promise.all([
    db.budget.upsert({ where: { id: 'bud-groceries' }, update: {}, create: { id: 'bud-groceries', name: 'Groceries', amount: 500, spent: 312.45, period: 'monthly', accountId: 'acc-checking', categoryId: 'cat-groceries' } }),
    db.budget.upsert({ where: { id: 'bud-dining' }, update: {}, create: { id: 'bud-dining', name: 'Dining Out', amount: 300, spent: 218.90, period: 'monthly', accountId: 'acc-credit', categoryId: 'cat-dining' } }),
    db.budget.upsert({ where: { id: 'bud-transport' }, update: {}, create: { id: 'bud-transport', name: 'Transportation', amount: 250, spent: 185.00, period: 'monthly', accountId: 'acc-checking', categoryId: 'cat-transport' } }),
    db.budget.upsert({ where: { id: 'bud-entertainment' }, update: {}, create: { id: 'bud-entertainment', name: 'Entertainment', amount: 150, spent: 95.98, period: 'monthly', categoryId: 'cat-entertainment' } }),
    db.budget.upsert({ where: { id: 'bud-shopping' }, update: {}, create: { id: 'bud-shopping', name: 'Shopping', amount: 400, spent: 287.50, period: 'monthly', categoryId: 'cat-shopping' } }),
    db.budget.upsert({ where: { id: 'bud-subscriptions' }, update: {}, create: { id: 'bud-subscriptions', name: 'Subscriptions', amount: 50, spent: 24.98, period: 'monthly', categoryId: 'cat-subscriptions' } }),
    db.budget.upsert({ where: { id: 'bud-utilities' }, update: {}, create: { id: 'bud-utilities', name: 'Utilities', amount: 300, spent: 245.00, period: 'monthly', accountId: 'acc-checking', categoryId: 'cat-utilities' } }),
  ])

  // Transfers
  await Promise.all([
    db.transfer.upsert({ where: { id: 'trf-1' }, update: {}, create: { id: 'trf-1', amount: 500, description: 'Savings top-up', date: new Date(now.getFullYear(), now.getMonth(), 5), fromAccountId: 'acc-checking', toAccountId: 'acc-savings', note: 'Monthly auto-transfer' } }),
    db.transfer.upsert({ where: { id: 'trf-2' }, update: {}, create: { id: 'trf-2', amount: 500, description: 'Investment contribution', date: new Date(now.getFullYear(), now.getMonth(), 25), fromAccountId: 'acc-checking', toAccountId: 'acc-investment' } }),
    db.transfer.upsert({ where: { id: 'trf-3' }, update: {}, create: { id: 'trf-3', amount: 200, description: 'Credit card payment', date: new Date(now.getFullYear(), now.getMonth() - 1, 15), fromAccountId: 'acc-checking', toAccountId: 'acc-credit' } }),
    db.transfer.upsert({ where: { id: 'trf-4' }, update: {}, create: { id: 'trf-4', amount: 500, description: 'Savings top-up', date: new Date(now.getFullYear(), now.getMonth() - 1, 5), fromAccountId: 'acc-checking', toAccountId: 'acc-savings', note: 'Monthly auto-transfer' } }),
    db.transfer.upsert({ where: { id: 'trf-5' }, update: {}, create: { id: 'trf-5', amount: 500, description: 'Investment contribution', date: new Date(now.getFullYear(), now.getMonth() - 1, 25), fromAccountId: 'acc-checking', toAccountId: 'acc-investment' } }),
    db.transfer.upsert({ where: { id: 'trf-6' }, update: {}, create: { id: 'trf-6', amount: 100, description: 'ATM withdrawal', date: new Date(now.getFullYear(), now.getMonth() - 1, 10), fromAccountId: 'acc-checking', toAccountId: 'acc-cash' } }),
  ])

  console.log('Seed completed successfully!')
}

seed()
  .catch(console.error)
  .finally(() => db.$disconnect())
