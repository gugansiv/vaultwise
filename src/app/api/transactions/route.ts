import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams
  const limit = parseInt(searchParams.get('limit') || '50')
  const offset = parseInt(searchParams.get('offset') || '0')
  const type = searchParams.get('type')
  const accountId = searchParams.get('accountId')
  const categoryId = searchParams.get('categoryId')
  const where: Record<string, unknown> = {}
  if (type) where.type = type
  if (accountId) where.accountId = accountId
  if (categoryId) where.categoryId = categoryId
  const [transactions, total] = await Promise.all([
    db.transaction.findMany({ where, include: { account: true, category: true }, orderBy: { date: 'desc' }, take: limit, skip: offset }),
    db.transaction.count({ where }),
  ])
  return NextResponse.json({ transactions, total })
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { amount, type, description, date, accountId, categoryId, note } = body
  if (!amount || !type || !description || !date || !accountId || !categoryId) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  const transaction = await db.transaction.create({
    data: { amount, type, description, date: new Date(date), accountId, categoryId, note },
    include: { account: true, category: true },
  })
  const balanceChange = type === 'income' ? amount : -amount
  await db.account.update({ where: { id: accountId }, data: { balance: { increment: balanceChange } } })
  if (type === 'expense') {
    const budget = await db.budget.findFirst({ where: { categoryId } })
    if (budget) await db.budget.update({ where: { id: budget.id }, data: { spent: { increment: amount } } })
  }
  return NextResponse.json(transaction, { status: 201 })
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, amount, type, description, date, accountId, categoryId, note } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.transaction.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (description !== undefined) data.description = description
    if (date !== undefined) data.date = new Date(date)
    if (note !== undefined) data.note = note || null
    let newAmount = existing.amount
    let newType = existing.type
    let newAccountId = existing.accountId
    let newCategoryId = existing.categoryId
    if (amount !== undefined) newAmount = amount
    if (type !== undefined) newType = type
    if (accountId !== undefined) newAccountId = accountId
    if (categoryId !== undefined) newCategoryId = categoryId
    data.amount = newAmount
    data.type = newType
    data.accountId = newAccountId
    data.categoryId = newCategoryId
    const needsBalanceUpdate = newAmount !== existing.amount || newType !== existing.type || newAccountId !== existing.accountId
    if (needsBalanceUpdate) {
      const oldBalanceChange = existing.type === 'income' ? -existing.amount : existing.amount
      await db.account.update({ where: { id: existing.accountId }, data: { balance: { increment: oldBalanceChange } } })
      const newBalanceChange = newType === 'income' ? newAmount : -newAmount
      await db.account.update({ where: { id: newAccountId }, data: { balance: { increment: newBalanceChange } } })
      if (existing.type === 'expense' && existing.categoryId !== newCategoryId) {
        const oldBudget = await db.budget.findFirst({ where: { categoryId: existing.categoryId } })
        if (oldBudget) await db.budget.update({ where: { id: oldBudget.id }, data: { spent: { decrement: existing.amount } } })
      }
      if (newType === 'expense') {
        const newBudget = await db.budget.findFirst({ where: { categoryId: newCategoryId } })
        if (newBudget) await db.budget.update({ where: { id: newBudget.id }, data: { spent: { increment: newAmount } } })
      }
    } else if (categoryId !== undefined && categoryId !== existing.categoryId && existing.type === 'expense') {
      const oldBudget = await db.budget.findFirst({ where: { categoryId: existing.categoryId } })
      if (oldBudget) await db.budget.update({ where: { id: oldBudget.id }, data: { spent: { decrement: existing.amount } } })
      const newBudget = await db.budget.findFirst({ where: { categoryId: newCategoryId } })
      if (newBudget) await db.budget.update({ where: { id: newBudget.id }, data: { spent: { increment: existing.amount } } })
    }
    const updated = await db.transaction.update({ where: { id }, data, include: { account: true, category: true } })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update transaction error:', error)
    return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const transaction = await db.transaction.findUnique({ where: { id } })
    if (!transaction) return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    const balanceChange = transaction.type === 'income' ? -transaction.amount : transaction.amount
    await db.account.update({ where: { id: transaction.accountId }, data: { balance: { increment: balanceChange } } })
    if (transaction.type === 'expense') {
      const budget = await db.budget.findFirst({ where: { categoryId: transaction.categoryId } })
      if (budget) await db.budget.update({ where: { id: budget.id }, data: { spent: { decrement: transaction.amount } } })
    }
    await db.transaction.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete transaction error:', error)
    return NextResponse.json({ error: 'Failed to delete transaction' }, { status: 500 })
  }
}
