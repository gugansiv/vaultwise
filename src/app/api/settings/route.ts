import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// Reset all data in a specific table (used by Settings > Reset)
export async function DELETE(req: NextRequest) {
  try {
    const table = req.nextUrl.searchParams.get('table')
    if (!table) return NextResponse.json({ error: 'Missing table' }, { status: 400 })

    const validTables = ['Transaction', 'Transfer', 'Budget', 'RecurringTransaction', 'Note', 'Category', 'Account']
    if (!validTables.includes(table)) {
      return NextResponse.json({ error: 'Invalid table' }, { status: 400 })
    }

    // Delete in correct order to respect foreign keys
    const order: Record<string, () => Promise<unknown>[]> = {
      Transaction: () => [db.transaction.deleteMany()],
      Transfer: () => [db.transfer.deleteMany()],
      Budget: () => [db.budget.deleteMany()],
      RecurringTransaction: () => [db.recurringTransaction.deleteMany()],
      Note: () => [db.note.deleteMany()],
      Category: () => [db.category.deleteMany()],
      Account: () => [db.account.deleteMany()],
    }

    if (order[table]) {
      // Delete dependent records first
      if (table === 'Account') {
        await db.transaction.deleteMany()
        await db.transfer.deleteMany()
        await db.budget.deleteMany()
        await db.recurringTransaction.deleteMany()
      }
      if (table === 'Category') {
        await db.transaction.deleteMany()
        await db.recurringTransaction.deleteMany()
      }
      await order[table][0]()
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset error:', error)
    return NextResponse.json({ error: 'Failed to reset' }, { status: 500 })
  }
}

// Restore from backup JSON
export async function POST(req: NextRequest) {
  try {
    const data = await req.json()

    if (data.accounts && Array.isArray(data.accounts)) {
      for (const a of data.accounts) {
        await db.account.create({
          data: {
            name: a.name,
            type: a.type,
            balance: a.balance,
            currency: a.currency || 'USD',
            icon: a.icon || 'landmark',
            color: a.color || '#10b981',
          },
        }).catch(() => { /* skip duplicates */ })
      }
    }

    if (data.categories && Array.isArray(data.categories)) {
      for (const c of data.categories) {
        await db.category.create({
          data: {
            name: c.name,
            icon: c.icon || 'tag',
            color: c.color || '#10b981',
            type: c.type,
          },
        }).catch(() => { /* skip duplicates */ })
      }
    }

    // Re-fetch accounts/categories to get IDs for relations
    const allAccounts = await db.account.findMany()
    const allCategories = await db.category.findMany()
    const accountMap = new Map(allAccounts.map((a) => [a.name, a.id]))
    const categoryMap = new Map(allCategories.map((c) => [c.name, c.id]))

    if (data.transactions && Array.isArray(data.transactions)) {
      for (const t of data.transactions) {
        const accountId = t.accountId || (t.account?.name ? accountMap.get(t.account.name) : undefined) || allAccounts[0]?.id
        const categoryId = t.categoryId || (t.category?.name ? categoryMap.get(t.category.name) : undefined) || allCategories[0]?.id
        if (!accountId || !categoryId) continue
        await db.transaction.create({
          data: {
            amount: t.amount,
            type: t.type,
            description: t.description,
            date: t.date ? new Date(t.date) : new Date(),
            note: t.note || null,
            accountId,
            categoryId,
          },
        }).catch(() => { /* skip */ })
      }
    }

    if (data.budgets && Array.isArray(data.budgets)) {
      for (const b of data.budgets) {
        await db.budget.create({
          data: {
            name: b.name,
            amount: b.amount,
            spent: b.spent || 0,
            period: b.period || 'monthly',
            currency: b.currency || 'USD',
            accountId: b.accountId || null,
            categoryId: b.categoryId || null,
          },
        }).catch(() => { /* skip */ })
      }
    }

    if (data.recurring && Array.isArray(data.recurring)) {
      for (const r of data.recurring) {
        const accountId = r.accountId || allAccounts[0]?.id
        const categoryId = r.categoryId || allCategories[0]?.id
        if (!accountId || !categoryId) continue
        await db.recurringTransaction.create({
          data: {
            description: r.description,
            amount: r.amount,
            type: r.type,
            frequency: r.frequency || 'monthly',
            nextDate: r.nextDate ? new Date(r.nextDate) : new Date(),
            endDate: r.endDate ? new Date(r.endDate) : null,
            isActive: r.isActive !== false,
            accountId,
            categoryId,
          },
        }).catch(() => { /* skip */ })
      }
    }

    if (data.notes && Array.isArray(data.notes)) {
      for (const n of data.notes) {
        await db.note.create({
          data: {
            title: n.title,
            content: n.content || null,
            priority: n.priority || 'none',
            reminderDate: n.reminderDate ? new Date(n.reminderDate) : null,
            reminderTime: n.reminderTime || null,
            linkedType: n.linkedType || null,
            linkedId: n.linkedId || null,
            isCompleted: n.isCompleted || false,
            tags: n.tags || '',
          },
        }).catch(() => { /* skip */ })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Restore error:', error)
    return NextResponse.json({ error: 'Failed to restore' }, { status: 500 })
  }
}
