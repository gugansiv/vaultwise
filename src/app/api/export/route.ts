import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')
  const format = searchParams.get('format') || 'csv'

  const where: Record<string, unknown> = {}
  if (startDate) where.date = { ...((where.date as Record<string, unknown>) || {}), gte: new Date(startDate) }
  if (endDate) where.date = { ...((where.date as Record<string, unknown>) || {}), lte: new Date(endDate) }

  const transactions = await db.transaction.findMany({
    where,
    include: { account: { select: { name: true } }, category: { select: { name: true } } },
    orderBy: { date: 'desc' },
  })

  if (format === 'csv') {
    const header = 'Date,Description,Type,Amount,Account,Category,Note\n'
    const rows = transactions.map((t) =>
      `${t.date.toISOString().split('T')[0]},"${t.description}",${t.type},${t.amount},"${t.account.name}","${t.category.name}","${t.note || ''}"`
    ).join('\n')
    return new NextResponse(header + rows, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="vaultwise-export.csv"',
      },
    })
  }

  return NextResponse.json(transactions)
}
