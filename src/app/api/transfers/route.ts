import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const transfers = await db.transfer.findMany({
    include: {
      fromAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
      toAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
    },
    orderBy: { date: 'desc' },
  })
  return NextResponse.json(transfers)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { amount, description, date, fromAccountId, toAccountId, note } = body
  if (!amount || !fromAccountId || !toAccountId || !date) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (fromAccountId === toAccountId) {
    return NextResponse.json({ error: 'Source and destination must differ' }, { status: 400 })
  }
  const transfer = await db.transfer.create({
    data: { amount, description: description || 'Transfer', date: new Date(date), fromAccountId, toAccountId, note },
    include: {
      fromAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
      toAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
    },
  })
  await db.account.update({ where: { id: fromAccountId }, data: { balance: { decrement: amount } } })
  await db.account.update({ where: { id: toAccountId }, data: { balance: { increment: amount } } })
  return NextResponse.json(transfer, { status: 201 })
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, amount, description, date, fromAccountId, toAccountId, note } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.transfer.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Transfer not found' }, { status: 404 })
    const newAmount = amount !== undefined ? amount : existing.amount
    const newFromId = fromAccountId !== undefined ? fromAccountId : existing.fromAccountId
    const newToId = toAccountId !== undefined ? toAccountId : existing.toAccountId
    const newDesc = description !== undefined ? description : existing.description
    const newDate = date !== undefined ? new Date(date) : existing.date
    const newNote = note !== undefined ? note : existing.note
    if (newFromId === newToId) {
      return NextResponse.json({ error: 'Source and destination must differ' }, { status: 400 })
    }
    const needsBalanceUpdate = newAmount !== existing.amount || newFromId !== existing.fromAccountId || newToId !== existing.toAccountId
    if (needsBalanceUpdate) {
      await db.account.update({ where: { id: existing.fromAccountId }, data: { balance: { increment: existing.amount } } })
      await db.account.update({ where: { id: existing.toAccountId }, data: { balance: { decrement: existing.amount } } })
      await db.account.update({ where: { id: newFromId }, data: { balance: { decrement: newAmount } } })
      await db.account.update({ where: { id: newToId }, data: { balance: { increment: newAmount } } })
    }
    const updated = await db.transfer.update({
      where: { id },
      data: { amount: newAmount, description: newDesc, date: newDate, fromAccountId: newFromId, toAccountId: newToId, note: newNote },
      include: {
        fromAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
        toAccount: { select: { id: true, name: true, color: true, icon: true, currency: true } },
      },
    })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update transfer error:', error)
    return NextResponse.json({ error: 'Failed to update transfer' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const transfer = await db.transfer.findUnique({ where: { id } })
    if (!transfer) return NextResponse.json({ error: 'Transfer not found' }, { status: 404 })
    await db.account.update({ where: { id: transfer.fromAccountId }, data: { balance: { increment: transfer.amount } } })
    await db.account.update({ where: { id: transfer.toAccountId }, data: { balance: { decrement: transfer.amount } } })
    await db.transfer.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete transfer error:', error)
    return NextResponse.json({ error: 'Failed to delete transfer' }, { status: 500 })
  }
}
