'use client'

import { Pie, PieChart, Cell } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'

interface CategoryData {
  categoryId: string
  name: string
  color: string
  icon: string
  total: number
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

export function CategoryChart({ data }: { data: CategoryData[] }) {
  const total = data.reduce((s, d) => s + d.total, 0)
  const chartConfig: ChartConfig = {}
  data.forEach((d) => { chartConfig[d.name] = { label: d.name, color: d.color } })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Spending by Category</CardTitle>
        <CardDescription>This month&apos;s expense breakdown</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="mx-auto h-[300px] w-full">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent />} />
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              strokeWidth={2}
              stroke="hsl(var(--background))"
            >
              {data.map((entry, index) => (
                <Cell key={index} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {data.slice(0, 6).map((d) => (
            <div key={d.categoryId} className="flex items-center gap-2">
              <div className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: d.color }} />
              <span className="text-xs text-muted-foreground truncate">{d.name}</span>
              <span className="ml-auto text-xs font-medium">{formatCurrency(d.total)}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}