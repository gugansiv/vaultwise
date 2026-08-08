import os

BASE = "/home/z/my-project/src/app/api"

# ==================== TRANSACTIONS ====================
with open(f"{BASE}/transactions/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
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
''')

# ==================== TRANSFERS ====================
with open(f"{BASE}/transfers/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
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
''')

# ==================== ACCOUNTS ====================
with open(f"{BASE}/accounts/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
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
    const total = txCount + fromCount + toCount
    if (total > 0) {
      return NextResponse.json({ error: 'Cannot delete: account has linked records. Delete them first.' }, { status: 400 })
    }
    await db.account.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete account error:', error)
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 })
  }
}
''')

# ==================== CATEGORIES ====================
with open(f"{BASE}/categories/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const categories = await db.category.findMany({ orderBy: { name: 'asc' } })
  return NextResponse.json(categories)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, type, icon, color } = body
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }
    if (!type || !['income', 'expense'].includes(type)) {
      return NextResponse.json({ error: 'Type must be income or expense' }, { status: 400 })
    }
    const category = await db.category.create({
      data: { name: name.trim(), type, icon: typeof icon === 'string' && icon.trim() ? icon.trim() : 'tag', color: typeof color === 'string' && color.trim() ? color.trim() : '#10b981' },
    })
    return NextResponse.json(category, { status: 201 })
  } catch (error) {
    console.error('Create category error:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, name, color, icon } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.category.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (name !== undefined && typeof name === 'string' && name.trim()) data.name = name.trim()
    if (color !== undefined && typeof color === 'string' && color.trim()) data.color = color.trim()
    if (icon !== undefined && typeof icon === 'string' && icon.trim()) data.icon = icon.trim()
    const updated = await db.category.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update category error:', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const txCount = await db.transaction.count({ where: { categoryId: id } })
    if (txCount > 0) {
      return NextResponse.json({ error: 'Cannot delete: has linked transactions' }, { status: 400 })
    }
    await db.category.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete category error:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
''')

# ==================== BUDGETS ====================
with open(f"{BASE}/budgets/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const budgets = await db.budget.findMany({ orderBy: { spent: 'desc' } })
  return NextResponse.json(budgets)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, amount, period, accountId, categoryId } = body
    if (!name || !amount || !period) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const budget = await db.budget.create({ data: { name, amount, period, accountId, categoryId, spent: 0 } })
    return NextResponse.json(budget, { status: 201 })
  } catch (error) {
    console.error('Create budget error:', error)
    return NextResponse.json({ error: 'Failed to create budget' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, name, amount, period, categoryId, accountId } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.budget.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Budget not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (name !== undefined) data.name = name
    if (amount !== undefined) data.amount = amount
    if (period !== undefined) data.period = period
    if (categoryId !== undefined) data.categoryId = categoryId
    if (accountId !== undefined) data.accountId = accountId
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
''')

# ==================== NOTES ====================
os.makedirs(f"{BASE}/notes", exist_ok=True)
with open(f"{BASE}/notes/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const notes = await db.note.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(notes)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { title, content, priority, reminderDate, reminderTime, linkedType, linkedId, tags } = body
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }
    const note = await db.note.create({
      data: { title: title.trim(), content: content || null, priority: priority || 'none', reminderDate: reminderDate ? new Date(reminderDate) : null, reminderTime: reminderTime || null, linkedType: linkedType || null, linkedId: linkedId || null, tags: tags || '' },
    })
    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error('Create note error:', error)
    return NextResponse.json({ error: 'Failed to create note' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, title, content, priority, isCompleted, reminderDate, reminderTime, linkedType, linkedId, tags } = body
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    const existing = await db.note.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = title.trim()
    if (content !== undefined) data.content = content || null
    if (priority !== undefined) data.priority = priority
    if (isCompleted !== undefined) data.isCompleted = isCompleted
    if (reminderDate !== undefined) data.reminderDate = reminderDate ? new Date(reminderDate) : null
    if (reminderTime !== undefined) data.reminderTime = reminderTime || null
    if (linkedType !== undefined) data.linkedType = linkedType || null
    if (linkedId !== undefined) data.linkedId = linkedId || null
    if (tags !== undefined) data.tags = tags
    const updated = await db.note.update({ where: { id }, data })
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Update note error:', error)
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })
    await db.note.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete note error:', error)
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 })
  }
}
''')

# ==================== RECURRING ====================
os.makedirs(f"{BASE}/recurring", exist_ok=True)
with open(f"{BASE}/recurring/route.ts", "w") as f:
    f.write('''import { db } from '@/lib/db'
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
''')

print('All API routes written successfully')
