import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

const VALID_FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly']
const VALID_TYPES = ['income', 'expense']

export async function GET() {
  const recurring = await db.recurringTransaction.findMany({
    include: {
      account: { select: { id: true, name: true, color: true, icon: true } },
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
    orderBy: { nextDate: 'asc' },
  })
  return NextResponse.json(recurring)
}

export async function POST(req: NextRequest) {
  try {
    const { description, amount, type, frequency, categoryId, accountId, nextDate, endDate } = await req.json()
    if (!description?.trim()) return NextResponse.json({ error: 'Description required' }, { status: 400 })
    const txAmount = typeof amount === 'number' ? amount : parseFloat(amount)
    if (isNaN(txAmount) || txAmount <= 0) return NextResponse.json({ error: 'Invalid amount' }, { status: 400 })
    if (!type || !VALID_TYPES.includes(type)) return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    if (!frequency || !VALID_FREQUENCIES.includes(frequency)) return NextResponse.json({ error: 'Invalid frequency' }, { status: 400 })
    if (!categoryId || !accountId) return NextResponse.json({ error: 'Category and account required' }, { status: 400 })
    const recurring = await db.recurringTransaction.create({
      data: { description: description.trim(), amount: txAmount, type, frequency, categoryId, accountId, nextDate: nextDate ? new Date(nextDate) : new Date(), endDate: endDate ? new Date(endDate) : null },
      include: { account: { select: { id: true, name: true, color: true, icon: true } }, category: { select: { id: true, name: true, color: true, icon: true } } },
    })
    return NextResponse.json(recurring, { status: 201 })
  } catch (error) {
    console.error('Create recurring error:', error)
    return NextResponse.json({ error: 'Failed to create' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { id, description, amount, type, frequency, categoryId, accountId, nextDate, endDate, isActive } = await req.json()
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.recurringTransaction.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (description) data.description = description.trim()
    if (amount !== undefined) { const v = typeof amount === 'number' ? amount : parseFloat(amount); if (!isNaN(v) && v > 0) data.amount = v }
    if (type && VALID_TYPES.includes(type)) data.type = type
    if (frequency && VALID_FREQUENCIES.includes(frequency)) data.frequency = frequency
    if (categoryId) data.categoryId = categoryId
    if (accountId) data.accountId = accountId
    if (nextDate) data.nextDate = new Date(nextDate)
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null
    if (isActive !== undefined) data.isActive = isActive
    const updated = await db.recurringTransaction.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update recurring error:', error)
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await db.recurringTransaction.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete recurring error:', error)
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
