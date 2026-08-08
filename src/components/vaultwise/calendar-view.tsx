"use client"
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Tx { id: string; amount: number; type: string; description: string; date: string; account: { name: string; color: string }; category: { name: string; color: string } }
function formatCurrency(amount: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount) }

export function CalendarView({ transactions }: { transactions: Tx[] }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const txByDay = new Map<number, Tx[]>()
  for (const t of transactions) {
    const d = new Date(t.date)
    if (d.getFullYear() === year && d.getMonth() === month) {
      const list = txByDay.get(d.getDate()) || []
      list.push(t)
      txByDay.set(d.getDate(), list)
    }
  }
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))
  const today = new Date()
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month
  const blanks = Array.from({ length: firstDay }, (_, i) => i)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Calendar</CardTitle>
        <div className="flex items-center gap-2">
          <button className="rounded-lg border px-3 py-1 text-sm hover:bg-muted" onClick={prevMonth}>&lt;</button>
          <span className="text-sm font-medium">{monthName}</span>
          <button className="rounded-lg border px-3 py-1 text-sm hover:bg-muted" onClick={nextMonth}>&gt;</button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-7 gap-px">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => (<div key={d} className="py-1 text-center text-xs font-medium text-muted-foreground">{d}</div>))}
          {blanks.map((b) => (<div key={`b-${b}`} />))}
          {days.map((day) => {
            const dayTx = txByDay.get(day) || []
            const totalIncome = dayTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
            const totalExpense = dayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
            const isToday = isCurrentMonth && day === today.getDate()
            return (
              <div key={day} className={cn('min-h-[70px] rounded-lg border p-1.5 transition-colors hover:bg-muted/30', isToday && 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20')}>
                <p className={cn('text-xs font-medium', isToday ? 'text-emerald-700' : 'text-muted-foreground')}>{day}</p>
                {dayTx.length > 0 && (
                  <div className="space-y-0.5 mt-0.5">
                    {dayTx.slice(0, 3).map((t) => (
                      <div key={t.id} className="truncate rounded px-1 py-0.5 text-[10px]" style={{ backgroundColor: t.category.color + '18', color: t.category.color }} title={`${t.description} ${formatCurrency(t.amount)}`}>{t.description}</div>
                    ))}
                    {dayTx.length > 3 && <p className="text-[9px] text-muted-foreground pl-1">+{dayTx.length - 3} more</p>}
                  </div>
                )}
                {(totalIncome > 0 || totalExpense > 0) && (
                  <div className="mt-auto flex flex-col items-center gap-px pt-1">
                    {totalIncome > 0 && <span className="text-[9px] font-medium text-emerald-600">+{formatCurrency(totalIncome)}</span>}
                    {totalExpense > 0 && <span className="text-[9px] font-medium text-rose-600">-{formatCurrency(totalExpense)}</span>}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
