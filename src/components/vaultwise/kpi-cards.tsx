'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TrendingUp, TrendingDown, Wallet, PiggyBank, Receipt, Activity } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SummaryData {
  netWorth: number
  monthlyIncome: number
  monthlyExpense: number
  monthlySavings: number
  incomeChange: number
  expenseChange: number
  transactionCount: number
}

function fmt(amount: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

export function KPICards({ data, currency = 'USD' }: { data: SummaryData; currency?: string }) {
  const cards = [
    {
      title: 'Net Worth',
      value: fmt(data.netWorth, currency),
      change: null,
      icon: Wallet,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      title: 'Monthly Income',
      value: fmt(data.monthlyIncome, currency),
      change: data.incomeChange,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      title: 'Monthly Expenses',
      value: fmt(data.monthlyExpense, currency),
      change: data.expenseChange,
      icon: Receipt,
      color: 'text-rose-600',
      bg: 'bg-rose-50 dark:bg-rose-950/40',
    },
    {
      title: 'Monthly Savings',
      value: fmt(data.monthlySavings, currency),
      change: null,
      icon: PiggyBank,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50 dark:bg-cyan-950/40',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title} className="relative overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
            <div className={cn('rounded-lg p-2', card.bg)}>
              <card.icon className={cn('h-4 w-4', card.color)} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">{card.value}</div>
            {card.change !== null && card.change !== 0 && (
              <p className={cn('mt-1 text-xs', card.change > 0 ? 'text-emerald-600' : 'text-rose-600')}>
                {card.change > 0 ? <TrendingUp className="inline h-3 w-3" /> : <TrendingDown className="inline h-3 w-3" />}
                {' '}{Math.abs(card.change)}% vs last month
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}