'use client'

import { Bar, BarChart, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from '@/components/ui/chart'

interface MonthlyData {
  month: string
  type: string
  total: number
}

function transformData(raw: MonthlyData[]) {
  const map = new Map<string, { income: number; expense: number }>()
  for (const d of raw) {
    const m = d.month
    if (!map.has(m)) map.set(m, { income: 0, expense: 0 })
    const entry = map.get(m)!
    if (d.type === 'income') entry.income = d.total
    else entry.expense = d.total
  }
  return Array.from(map.entries()).map(([month, vals]) => ({
    month: new Date(month + '-01').toLocaleDateString('en-US', { month: 'short' }),
    income: Math.round(vals.income * 100) / 100,
    expense: Math.round(vals.expense * 100) / 100,
  }))
}

const chartConfig: ChartConfig = {
  income: { label: 'Income', color: '#10b981' },
  expense: { label: 'Expenses', color: '#f43f5e' },
}

export function CashflowChart({ data }: { data: MonthlyData[] }) {
  const transformed = transformData(data)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cashflow Overview</CardTitle>
        <CardDescription>Monthly income vs expenses — last 6 months</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart data={transformed} barGap={4}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-border/50" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} className="text-xs" />
            <YAxis tickLine={false} axisLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`} className="text-xs" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expense" fill="var(--color-expense)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}