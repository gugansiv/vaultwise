import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const now = new Date()
  const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

  // Monthly income/expense for the last 6 months using Prisma queries (no raw SQL)
  const allTransactions = await db.transaction.findMany({
    where: { date: { gte: sixMonthsAgo } },
    select: { date: true, type: true, amount: true },
  })

  const monthlyMap = new Map<string, { income: number; expense: number }>()
  for (const t of allTransactions) {
    const key = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`
    if (!monthlyMap.has(key)) monthlyMap.set(key, { income: 0, expense: 0 })
    const entry = monthlyMap.get(key)!
    if (t.type === 'income') entry.income += t.amount
    else if (t.type === 'expense') entry.expense += t.amount
  }
  const monthlyData = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([month, vals]) => [
      { month, type: 'income', total: Math.round(vals.income * 100) / 100 },
      { month, type: 'expense', total: Math.round(vals.expense * 100) / 100 },
    ])

  // Current month totals
  const currentMonthIncome = await db.transaction.aggregate({
    where: { date: { gte: currentMonth }, type: 'income' },
    _sum: { amount: true },
  })

  const currentMonthExpense = await db.transaction.aggregate({
    where: { date: { gte: currentMonth }, type: 'expense' },
    _sum: { amount: true },
    _count: true,
  })

  // Last month totals for comparison
  const lastMonthIncome = await db.transaction.aggregate({
    where: { date: { gte: lastMonth, lt: currentMonth }, type: 'income' },
    _sum: { amount: true },
  })

  const lastMonthExpense = await db.transaction.aggregate({
    where: { date: { gte: lastMonth, lt: currentMonth }, type: 'expense' },
    _sum: { amount: true },
  })

  // Category breakdown for current month
  const expenseTransactions = await db.transaction.findMany({
    where: { date: { gte: currentMonth }, type: 'expense' },
    include: { category: { select: { id: true, name: true, color: true, icon: true } } },
  })

  const catMap = new Map<string, { categoryId: string; name: string; color: string; icon: string; total: number }>()
  for (const t of expenseTransactions) {
    const existing = catMap.get(t.categoryId)
    if (existing) {
      existing.total += t.amount
    } else {
      catMap.set(t.categoryId, {
        categoryId: t.categoryId,
        name: t.category.name,
        color: t.category.color,
        icon: t.category.icon,
        total: t.amount,
      })
    }
  }
  const categoryBreakdown = Array.from(catMap.values())
    .map((c) => ({ ...c, total: Math.round(c.total * 100) / 100 }))
    .sort((a, b) => b.total - a.total)

  // Net worth
  const accounts = await db.account.findMany({ select: { balance: true } })
  const netWorth = accounts.reduce((sum, a) => sum + a.balance, 0)

  const income = currentMonthIncome._sum.amount || 0
  const expense = currentMonthExpense._sum.amount || 0
  const prevIncome = lastMonthIncome._sum.amount || 0
  const prevExpense = lastMonthExpense._sum.amount || 0

  return NextResponse.json({
    netWorth: Math.round(netWorth * 100) / 100,
    monthlyIncome: Math.round(income * 100) / 100,
    monthlyExpense: Math.round(expense * 100) / 100,
    monthlySavings: Math.round((income - expense) * 100) / 100,
    incomeChange: prevIncome ? Math.round(((income - prevIncome) / prevIncome) * 100) : 0,
    expenseChange: prevExpense ? Math.round(((expense - prevExpense) / prevExpense) * 100) : 0,
    transactionCount: currentMonthExpense._count,
    monthlyData,
    categoryBreakdown,
  })
}
