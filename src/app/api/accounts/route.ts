import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

const VALID_TYPES = ['checking', 'savings', 'investment', 'credit_card', 'cash']
const VALID_ICONS = ['landmark', 'piggy-bank', 'trending-up', 'credit-card', 'banknote']
const PRESET_COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#f97316', '#6366f1', '#14b8a6']

export async function GET() {
  const accounts = await db.account.findMany({ orderBy: { balance: 'desc' } })
  return NextResponse.json(accounts)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, type, balance, currency, icon, color } = body
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Account name is required' }, { status: 400 })
    }
    if (!type || !VALID_TYPES.includes(type)) {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }
    const accountBalance = typeof balance === 'number' ? balance : parseFloat(balance)
    if (isNaN(accountBalance)) {
      return NextResponse.json({ error: 'Balance must be a valid number' }, { status: 400 })
    }
    const account = await db.account.create({
      data: {
        name: name.trim(), type, balance: accountBalance,
        currency: (typeof currency === 'string' && currency.trim()) ? currency.trim() : 'USD',
        icon: VALID_ICONS.includes(icon) ? icon : 'landmark',
        color: PRESET_COLORS.includes(color) ? color : '#10b981',
      },
    })
    return NextResponse.json(account, { status: 201 })
  } catch (error) {
    console.error('Create account error:', error)
    return NextResponse.json({ error: 'Failed to create account' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, name, type, balance, currency, icon, color } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.account.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (name !== undefined && typeof name === 'string' && name.trim()) data.name = name.trim()
    if (type !== undefined && VALID_TYPES.includes(type)) data.type = type
    if (icon !== undefined && VALID_ICONS.includes(icon)) data.icon = icon
    if (color !== undefined && PRESET_COLORS.includes(color)) data.color = color
    if (currency !== undefined && typeof currency === 'string' && currency.trim()) data.currency = currency.trim()
    if (balance !== undefined) {
      const newBalance = typeof balance === 'number' ? balance : parseFloat(balance)
      if (!isNaN(newBalance)) data.balance = { increment: newBalance - existing.balance }
    }
    const updated = await db.account.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update account error:', error)
    return NextResponse.json({ error: 'Failed to update account' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const txCount = await db.transaction.count({ where: { accountId: id } })
    const fromCount = await db.transfer.count({ where: { fromAccountId: id } })
    const toCount = await db.transfer.count({ where: { toAccountId: id } })
    const budgetCount = await db.budget.count({ where: { accountId: id } })
    const recCount = await db.recurringTransaction.count({ where: { accountId: id } })
    const total = txCount + fromCount + toCount + budgetCount + recCount
    if (total > 0) {
      return NextResponse.json({ error: 'Cannot delete: account has linked records (transactions, transfers, budgets, or scheduled payments). Delete them first.' }, { status: 400 })
    }
    await db.account.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete account error:', error)
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
  }
}
