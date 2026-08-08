"use client"

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Search } from 'lucide-react'
import { useState } from 'react'

interface Tx { id: string; amount: number; type: string; description: string; date: string; note?: string; account: { name: string; color: string; currency?: string }; category: { name: string; color: string; icon: string } }

function formatCurrency(amount: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount) }

export function StatisticsPanel({ transactions }: { transactions: Tx[] }) {
  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState('all')
  const now = new Date()
  let filtered = transactions
  if (period === 'month') { const m = new Date(now.getFullYear(), now.getMonth(), 1); filtered = transactions.filter((t) => new Date(t.date) >= m) }
  else if (period === 'quarter') { const q = new Date(now.getFullYear(), now.getMonth() - 3, 1); filtered = transactions.filter((t) => new Date(t.date) >= q) }
  if (search) filtered = filtered.filter((t) => t.description.toLowerCase().includes(search.toLowerCase()))
  const totalIncome = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0
  const avgTx = filtered.length > 0 ? filtered.reduce((s, t) => s + t.amount, 0) / filtered.length : 0
  const catMap = new Map<string, { name: string; color: string; total: number; count: number }>()
  for (const t of filtered) {
    if (t.type !== 'expense') continue
    const c = catMap.get(t.category.name) || { name: t.category.name, color: t.category.color, total: 0, count: 0 }
    c.total += t.amount; c.count++
    catMap.set(t.category.name, c)
  }
  const topCats = Array.from(catMap.values()).sort((a, b) => b.total - a.total).slice(0, 8)
  const maxCat = topCats[0]?.total || 1
  const incMap = new Map<string, { name: string; total: number }>()
  for (const t of filtered) {
    if (t.type !== 'income') continue
    const c = incMap.get(t.category.name) || { name: t.category.name, total: 0 }
    c.total += t.amount
    incMap.set(t.category.name, c)
  }
  const topInc = Array.from(incMap.values()).sort((a, b) => b.total - a.total).slice(0, 5)
  const dailyMap = new Map<string, { income: number; expense: number }>()
  for (const t of filtered) {
    const key = t.date.split('T')[0]
    const e = dailyMap.get(key) || { income: 0, expense: 0 }
    if (t.type === 'income') { e.income += t.amount } else { e.expense += t.amount }
    dailyMap.set(key, e)
  }
  const daily = Array.from(dailyMap.entries()).sort(([a], [b]) => a.localeCompare(b)).slice(-14)
  const maxDaily = Math.max(...daily.map(([, v]) => Math.max(v.income, v.expense)), 1)
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Statistics</CardTitle>
        <div className="flex gap-2">
          <div className="relative w-48"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-8" /></div>
          <Select value={period} onValueChange={setPeriod}><SelectTrigger className="w-[120px] h-8"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Time</SelectItem><SelectItem value="month">This Month</SelectItem><SelectItem value="quarter">3 Months</SelectItem></SelectContent></Select>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Total Income</p><p className="text-lg font-bold text-emerald-600">{formatCurrency(totalIncome)}</p></div>
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Total Expense</p><p className="text-lg font-bold text-rose-600">{formatCurrency(totalExpense)}</p></div>
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Net Savings</p><p className={totalIncome - totalExpense >= 0 ? 'text-lg font-bold text-emerald-600' : 'text-lg font-bold text-rose-600'}>{formatCurrency(totalIncome - totalExpense)}</p></div>
          <div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Avg Transaction</p><p className="text-lg font-bold">{formatCurrency(avgTx)}</p></div>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div><h3 className="mb-3 text-sm font-semibold">Expense Categories</h3><div className="space-y-2">{topCats.map((c) => <div key={c.name} className="space-y-1"><div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />{c.name}</span><span className="tabular-nums">{formatCurrency(c.total)}</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${(c.total / maxCat) * 100}%`, backgroundColor: c.color }} /></div></div>)}</div></div>
          <div><h3 className="mb-3 text-sm font-semibold">Income Sources</h3><div className="space-y-2">{topInc.map((c) => <div key={c.name} className="flex items-center justify-between text-sm rounded-lg border p-2.5"><span className="font-medium">{c.name}</span><span className="font-semibold tabular-nums text-emerald-600">{formatCurrency(c.total)}</span></div>)}</div></div>
        </div>
        <div><h3 className="mb-3 text-sm font-semibold">Daily Trend ({daily.length} days)</h3><div className="flex items-end gap-1 h-32">{daily.map(([date, v]) => (<div key={date} className="flex-1 flex flex-col items-center gap-0.5"><div className="flex w-full gap-px"><div className="flex-1 rounded-t bg-emerald-400" style={{ height: `${(v.income / maxDaily) * 100}%` }} /><div className="flex-1 rounded-t bg-rose-400" style={{ height: `${(v.expense / maxDaily) * 100}%` }} /></div><span className="text-[9px] text-muted-foreground">{date.slice(5)}</span></div>))}</div><div className="mt-2 flex justify-center gap-4 text-xs"><span className="flex items-center gap-1"><div className="h-2 w-2 rounded bg-emerald-400" /> Income</span><span className="flex items-center gap-1"><div className="h-2 w-2 rounded bg-rose-400" /> Expense</span></div></div>
      </CardContent>
    </Card>
  )
}
