import { execSync } from 'child_process'
import * as fs from 'fs'
import * as path from 'path'
import { PrismaClient } from '@prisma/client'

// Resolve the DATABASE_URL the Next.js app actually uses (reads .env, falling
// back to the app default). This guarantees tests run against the SAME database
// the dev server connects to.
function resolveDatabaseUrl(): string {
  const root = process.cwd()
  const envPath = path.join(root, '.env')
  let url = 'file:/Users/primeworkspace/vaultwise.db' // app default
  if (fs.existsSync(envPath)) {
    const txt = fs.readFileSync(envPath, 'utf8')
    const m = txt.match(/DATABASE_URL\s*=\s*([^\r\n]+)/)
    if (m) url = m[1].trim()
  }
  return url
}

export const DATABASE_URL = resolveDatabaseUrl()

async function globalSetup() {
  console.log(`[setup] using database: ${DATABASE_URL}`)
  const root = process.cwd()

  // 1. Push schema onto the app's database (idempotent)
  execSync('npx prisma db push --accept-data-loss --skip-generate', {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL },
  })

  // 2. Seed deterministic data (categories, accounts, txns, budgets, transfers, notes)
  const prisma = new PrismaClient({ datasources: { db: { url: DATABASE_URL } } })
  try {
    // Wipe dependent tables for a clean, deterministic slate (the app's dev DB
    // may already contain rows from manual use).
    await prisma.note.deleteMany()
    await prisma.transfer.deleteMany()
    await prisma.budget.deleteMany()
    await prisma.transaction.deleteMany()
    await prisma.account.deleteMany()
    await prisma.category.deleteMany()

    await prisma.category.createMany({
      data: [
        { id: 'cat-salary', name: 'Salary', icon: 'briefcase', color: '#10b981', type: 'income' },
        { id: 'cat-freelance', name: 'Freelance', icon: 'laptop', color: '#06b6d4', type: 'income' },
        { id: 'cat-investments', name: 'Investments', icon: 'trending-up', color: '#8b5cf6', type: 'income' },
        { id: 'cat-groceries', name: 'Groceries', icon: 'shopping-cart', color: '#f59e0b', type: 'expense' },
        { id: 'cat-dining', name: 'Dining Out', icon: 'utensils', color: '#ef4444', type: 'expense' },
        { id: 'cat-transport', name: 'Transport', icon: 'car', color: '#3b82f6', type: 'expense' },
        { id: 'cat-utilities', name: 'Utilities', icon: 'zap', color: '#f97316', type: 'expense' },
        { id: 'cat-entertainment', name: 'Entertainment', icon: 'film', color: '#ec4899', type: 'expense' },
        { id: 'cat-shopping', name: 'Shopping', icon: 'bag', color: '#a855f7', type: 'expense' },
        { id: 'cat-health', name: 'Healthcare', icon: 'heart', color: '#14b8a6', type: 'expense' },
        { id: 'cat-subscriptions', name: 'Subscriptions', icon: 'repeat', color: '#6366f1', type: 'expense' },
        { id: 'cat-rent', name: 'Rent', icon: 'home', color: '#78716c', type: 'expense' },
      ],
    })

    await prisma.account.createMany({
      data: [
        { id: 'acc-checking', name: 'Main Checking', type: 'checking', balance: 12450.8, currency: 'USD', icon: 'landmark', color: '#10b981' },
        { id: 'acc-savings', name: 'Savings', type: 'savings', balance: 34200, currency: 'USD', icon: 'piggy-bank', color: '#06b6d4' },
        { id: 'acc-investment', name: 'Investment Portfolio', type: 'investment', balance: 58750, currency: 'USD', icon: 'trending-up', color: '#8b5cf6' },
        { id: 'acc-credit', name: 'Credit Card', type: 'credit_card', balance: -2150.3, currency: 'USD', icon: 'credit-card', color: '#ef4444' },
        { id: 'acc-cash', name: 'Cash', type: 'cash', balance: 340, currency: 'USD', icon: 'banknote', color: '#f59e0b' },
      ],
    })

    const now = new Date()
    await prisma.transaction.createMany({
      data: [
        { amount: 5200, type: 'income', description: 'Monthly Salary', date: new Date(now.getFullYear(), now.getMonth(), 1), accountId: 'acc-checking', categoryId: 'cat-salary' },
        { amount: 1800, type: 'income', description: 'Freelance Project Payment', date: new Date(now.getFullYear(), now.getMonth(), 15), accountId: 'acc-checking', categoryId: 'cat-freelance', note: 'Web design project' },
        { amount: 1800, type: 'expense', description: 'Apartment Rent', date: new Date(now.getFullYear(), now.getMonth(), 1), accountId: 'acc-checking', categoryId: 'cat-rent' },
        { amount: 65.5, type: 'expense', description: 'Whole Foods Market', date: new Date(now.getFullYear(), now.getMonth(), 3), accountId: 'acc-checking', categoryId: 'cat-groceries' },
        { amount: 32.4, type: 'expense', description: 'Olive Garden', date: new Date(now.getFullYear(), now.getMonth(), 5), accountId: 'acc-credit', categoryId: 'cat-dining' },
        { amount: 45.2, type: 'expense', description: 'Gas Station', date: new Date(now.getFullYear(), now.getMonth(), 10), accountId: 'acc-credit', categoryId: 'cat-transport' },
        { amount: 500, type: 'expense', description: 'Monthly Investment', date: new Date(now.getFullYear(), now.getMonth(), 25), accountId: 'acc-checking', categoryId: 'cat-investments', note: 'Index fund contribution' },
      ],
    })

    await prisma.budget.createMany({
      data: [
        { id: 'bud-groceries', name: 'Groceries', amount: 500, spent: 312.45, period: 'monthly', accountId: 'acc-checking', categoryId: 'cat-groceries' },
        { id: 'bud-dining', name: 'Dining Out', amount: 300, spent: 218.9, period: 'monthly', accountId: 'acc-credit', categoryId: 'cat-dining' },
        { id: 'bud-transport', name: 'Transportation', amount: 250, spent: 185, period: 'monthly', accountId: 'acc-checking', categoryId: 'cat-transport' },
      ],
    })

    await prisma.transfer.createMany({
      data: [
        { id: 'trf-1', amount: 500, description: 'Savings top-up', date: new Date(now.getFullYear(), now.getMonth(), 5), fromAccountId: 'acc-checking', toAccountId: 'acc-savings', note: 'Monthly auto-transfer' },
        { id: 'trf-2', amount: 500, description: 'Investment contribution', date: new Date(now.getFullYear(), now.getMonth(), 25), fromAccountId: 'acc-checking', toAccountId: 'acc-investment' },
      ],
    })

    await prisma.note.createMany({
      data: [
        { title: 'Tax Planning', content: 'Remember to file ITR by July 31', priority: 'high', tags: 'tax,itr' },
        { title: 'Shopping List', content: 'Buy new headphones', priority: 'low', tags: 'personal' },
      ],
    })

    console.log('[setup] seed complete')
  } finally {
    await prisma.$disconnect()
  }
}

export const SEED = {
  accounts: [
    { id: 'acc-checking', name: 'Main Checking' },
    { id: 'acc-savings', name: 'Savings' },
    { id: 'acc-investment', name: 'Investment Portfolio' },
    { id: 'acc-credit', name: 'Credit Card' },
    { id: 'acc-cash', name: 'Cash' },
  ],
  categories: ['Salary', 'Freelance', 'Investments', 'Groceries', 'Dining Out', 'Transport', 'Utilities', 'Entertainment', 'Shopping', 'Healthcare', 'Subscriptions', 'Rent'],
}

export default globalSetup
