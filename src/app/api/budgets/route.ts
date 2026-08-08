import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const budgets = await db.budget.findMany({
    orderBy: { spent: 'desc' },
    include: {
      account: { select: { name: true, currency: true } },
      category: { select: { name: true, color: true, icon: true } },
    },
  })
  return NextResponse.json(budgets)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, amount, period, currency, accountId, categoryId } = body
    if (!name || !amount || !period) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const budget = await db.budget.create({
      data: {
        name,
        amount: parseFloat(amount),
        period,
        currency: currency || 'USD',
        accountId: accountId || null,
        categoryId: categoryId || null,
        spent: 0,
      },
    })
    return NextResponse.json(budget, { status: 201 })
  } catch (error) {
    console.error('Create budget error:', error)
    return NextResponse.json({ error: 'Failed to create budget' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, name, amount, period, currency, categoryId, accountId } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.budget.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Budget not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (name !== undefined) data.name = name
    if (amount !== undefined) data.amount = parseFloat(amount)
    if (period !== undefined) data.period = period
    if (currency !== undefined) data.currency = currency
    if (categoryId !== undefined) data.categoryId = categoryId || null
    if (accountId !== undefined) data.accountId = accountId || null
    const updated = await db.budget.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update budget error:', error)
    return NextResponse.json({ error: 'Failed to update budget' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await db.budget.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete budget error:', error)
    return NextResponse.json({ error: 'Failed to delete budget' }, { status: 500 })
  }
}
