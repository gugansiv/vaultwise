import os

BASE = '/home/z/my-project/src/components/vaultwise'

# ==================== CATEGORIES MANAGER ====================
with open(f'{BASE}/categories-manager.tsx', 'w') as f:
    f.write('''"use client"

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Settings2, Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Category { id: string; name: string; type: string; color: string; icon: string }

const colorOptions = ['#10b981','#06b6d4','#8b5cf6','#f59e0b','#ef4444','#ec4899','#f97316','#6366f1','#14b8a6','#78716c','#3b82f6','#a855f7']
const typeConfig: Record<string, { label: string }> = { expense: { label: 'Expense' }, income: { label: 'Income' } }

export function CategoriesManager({ categories, onRefresh }: { categories: Category[]; onRefresh: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm" className="gap-1.5"><Settings2 className="h-4 w-4" /><span className="hidden sm:inline">Categories</span></Button></DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader><DialogTitle>Manage Categories</DialogTitle></DialogHeader>
        {(['expense','income'] as const).map((type) => (
          <div key={type} className="mb-4">
            <p className="mb-2 text-sm font-semibold capitalize">{typeConfig[type].label}s</p>
            <CategoryList categories={categories.filter((c) => c.type === type)} type={type} onRefresh={onRefresh} />
          </div>
        ))}
      </DialogContent>
    </Dialog>
  )
}

function CategoryList({ categories, type, onRefresh }: { categories: Category[]; type: string; onRefresh: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [addName, setAddName] = useState('')
  const [addColor, setAddColor] = useState('#10b981')

  function startEdit(cat: Category) { setEditingId(cat.id); setEditName(cat.name); setEditColor(cat.color) }
  function cancelEdit() { setEditingId(null); setEditName(''); setEditColor('') }
  async function saveEdit(id: string) {
    if (!editName.trim()) return
    const r = await fetch('/api/categories', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, name: editName, color: editColor }) })
    if (r.ok) { toast.success('Updated'); cancelEdit(); onRefresh() } else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }
  async function handleDelete() {
    if (!deleteTarget) return
    const r = await fetch(`/api/categories?id=${deleteTarget.id}`, { method: 'DELETE' })
    if (r.ok) { toast.success(`"${deleteTarget.name}" deleted`); setDeleteTarget(null); onRefresh() } else { const d = await r.json(); toast.error(d.error || 'Failed'); setDeleteTarget(null) }
  }
  async function handleAdd() {
    if (!addName.trim()) return
    const r = await fetch('/api/categories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: addName, type, icon: 'tag', color: addColor }) })
    if (r.ok) { toast.success(`"${addName.trim()}" created`); setAddName(''); setAddColor('#10b981'); setAddOpen(false); onRefresh() } else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }

  return (
    <div className="space-y-2">
      {addOpen ? (
        <Card className="border-dashed"><CardContent className="p-3 space-y-3">
          <div className="flex items-center justify-between"><p className="text-sm font-medium">New Category</p><Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setAddOpen(false)}><X className="h-4 w-4" /></Button></div>
          <Input placeholder="Category name..." value={addName} onChange={(e) => setAddName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && addName.trim()) void handleAdd() }} autoFocus />
          <div className="flex flex-wrap gap-1.5">{colorOptions.map((c) => (<button key={c} type="button" onClick={() => setAddColor(c)} className={cn('h-6 w-6 rounded-full border-2 transition-all', addColor === c ? 'border-foreground scale-110' : 'border-transparent hover:scale-105')} style={{ backgroundColor: c }} />))}</div>
          <Button size="sm" className="w-full" onClick={() => void handleAdd()} disabled={!addName.trim()}><Plus className="mr-1 h-3.5 w-3.5" /> Create</Button>
        </CardContent></Card>
      ) : (
        <Button variant="outline" size="sm" className="w-full gap-1.5 border-dashed" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Category</Button>
      )}
      {categories.length === 0 && !addOpen && <p className="py-6 text-center text-sm text-muted-foreground">No {type} categories.</p>}
      {categories.map((cat) => (
        <div key={cat.id} className="group flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30">
          {editingId === cat.id ? (
            <div className="flex-1 space-y-3">
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void saveEdit(cat.id); if (e.key === 'Escape') cancelEdit() }} autoFocus className="h-8 text-sm" />
              <div className="flex flex-wrap gap-1.5">{colorOptions.map((c) => (<button key={c} type="button" onClick={() => setEditColor(c)} className={cn('h-5 w-5 rounded-full border-2', editColor === c ? 'border-foreground' : 'border-transparent')} style={{ backgroundColor: c }} />))}</div>
              <div className="flex gap-2"><Button size="sm" className="h-7 gap-1" onClick={() => void saveEdit(cat.id)} disabled={!editName.trim()}><Check className="h-3 w-3" /> Save</Button><Button size="sm" variant="ghost" className="h-7" onClick={cancelEdit}>Cancel</Button></div>
            </div>
          ) : (
            <><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: cat.color + '18' }}><div className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: cat.color }} /></div>
            <div className="flex-1 min-w-0"><p className="text-sm font-medium leading-none">{cat.name}</p><p className="mt-1 text-xs text-muted-foreground capitalize">{cat.icon}</p></div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => startEdit(cat)}><Pencil className="h-3.5 w-3.5" /></Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-rose-500" onClick={() => setDeleteTarget(cat)}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div></>
          )}
        </div>
      ))}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete &ldquo;{deleteTarget?.name}&rdquo;?</AlertDialogTitle><AlertDialogDescription>Permanently remove this category.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-rose-600" onClick={() => void handleDelete()}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  )
}
''')

# ==================== STATISTICS PANEL ====================
with open(f'{BASE}/statistics-panel.tsx', 'w') as f:
    f.write('''"use client"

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
    if (t.type === 'income') e.income += t.amount else e.expense += t.amount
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
''')

# ==================== CALENDAR VIEW ====================
with open(f'{BASE}/calendar-view.tsx', 'w') as f:
    f.write('''"use client"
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
''')

# ==================== RECURRING PANEL ====================
with open(f'{BASE}/recurring-panel.tsx', 'w') as f:
    f.write('''"use client"
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Pencil, Trash2, MoreHorizontal, Repeat, CalendarClock, ToggleLeft } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface RecurringTx { id: string; description: string; amount: number; type: string; frequency: string; nextDate: string; endDate?: string; isActive: boolean; account: { id: string; name: string; color: string; icon: string }; category: { id: string; name: string; color: string; icon: string } }
interface Category { id: string; name: string; type: string; color: string; icon: string }
interface Account { id: string; name: string; type: string; color: string; icon: string }
const freqLabels: Record<string, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' }
const emptyForm = { description: '', amount: '', type: 'expense', frequency: 'monthly', categoryId: '', accountId: '', nextDate: new Date().toISOString().split('T')[0], endDate: '' }
function formatCurrency(amount: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount) }
function formatDate(d: string) { return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }

export function RecurringPanel({ categories, accounts, onRefresh }: { categories: Category[]; accounts: Account[]; onRefresh?: () => void }) {
  const [recurring, setRecurring] = useState<RecurringTx[]>([])
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<RecurringTx | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState('')
  const [editForm, setEditForm] = useState(emptyForm)
  const expCats = categories.filter((c) => c.type === 'expense')
  const incCats = categories.filter((c) => c.type === 'income')
  async function fetchRecurring() { const r = await fetch('/api/recurring'); if (r.ok) setRecurring(await r.json()) }
  useEffect(() => { void fetchRecurring() }, [])
  async function handleAdd() {
    if (!form.description.trim() || !form.amount || !form.categoryId || !form.accountId) return
    const r = await fetch('/api/recurring', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }) })
    if (r.ok) { toast.success(`"${form.description.trim()}" scheduled`); setForm(emptyForm); setAddOpen(false); fetchRecurring(); onRefresh?.() }
    else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }
  function startEdit(r: RecurringTx) { setEditId(r.id); setEditForm({ description: r.description, amount: String(r.amount), type: r.type, frequency: r.frequency, categoryId: r.category.id, accountId: r.account.id, nextDate: r.nextDate.split('T')[0], endDate: r.endDate ? r.endDate.split('T')[0] : '' }); setEditOpen(true) }
  async function handleEdit() {
    if (!editForm.description.trim() || !editForm.amount) return
    const r = await fetch('/api/recurring', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editId, ...editForm, amount: parseFloat(editForm.amount) }) })
    if (r.ok) { toast.success('Updated'); setEditOpen(false); fetchRecurring() } else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }
  async function handleToggle(r: RecurringTx) { await fetch('/api/recurring', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, isActive: !r.isActive }) }); fetchRecurring() }
  async function handleDelete() { if (!deleteTarget) return; await fetch(`/api/recurring?id=${deleteTarget.id}`, { method: 'DELETE' }); toast.success(`"${deleteTarget.description}" removed`); setDeleteTarget(null); fetchRecurring() }
  const active = recurring.filter((r) => r.isActive)
  const paused = recurring.filter((r) => !r.isActive)
  const monthlyTotal = active.reduce((s, r) => { const m: Record<string, number> = { daily: 30, weekly: 4.33, monthly: 1, yearly: 1/12 }; return s + r.amount * (m[r.frequency] || 1) }, 0)
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <div><CardTitle>Scheduled Payments</CardTitle><p className="mt-1 text-xs text-muted-foreground">{active.length} active · ~{formatCurrency(Math.round(monthlyTotal * 100) / 100)}/month</p></div>
        <Button size="sm" className="gap-1.5" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Schedule</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {active.length === 0 && paused.length === 0 && <div className="flex flex-col items-center py-10 text-center"><CalendarClock className="mb-3 h-10 w-10 text-muted-foreground/40" /><p className="text-sm font-medium text-muted-foreground">No scheduled payments</p></div>}
        {active.map((r) => (
          <div key={r.id} className="group flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/30">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: r.category.color + '18' }}><Repeat className="h-4 w-4" style={{ color: r.category.color }} /></div>
              <div className="min-w-0"><p className="text-sm font-medium truncate">{r.description}</p><div className="mt-0.5 flex items-center gap-1.5"><Badge variant="outline" className="text-[10px] px-1 py-0 font-normal">{freqLabels[r.frequency]}</Badge><span className="text-[10px] text-muted-foreground">Next: {formatDate(r.nextDate)}</span></div></div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={cn('text-sm font-semibold tabular-nums', r.type === 'income' ? 'text-emerald-600' : 'text-rose-600')}>{formatCurrency(r.amount)}</span>
              <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => startEdit(r)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem><DropdownMenuItem onClick={() => handleToggle(r)}><ToggleLeft className="mr-2 h-3.5 w-3.5" /> Pause</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem className="text-rose-600" onClick={() => setDeleteTarget(r)}><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
            </div>
          </div>
        ))}
        {paused.length > 0 && <div className="border-t pt-3"><p className="mb-2 text-xs font-medium text-muted-foreground">Paused</p>{paused.map((r) => (
          <div key={r.id} className="group flex items-center justify-between rounded-lg border border-dashed p-3 opacity-60">
            <div className="flex items-center gap-3 min-w-0"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"><Repeat className="h-4 w-4 text-muted-foreground" /></div><div className="min-w-0"><p className="text-sm font-medium truncate">{r.description}</p><span className="text-[10px] text-muted-foreground">{freqLabels[r.frequency]} · {formatCurrency(r.amount)}</span></div></div>
            <div className="flex items-center gap-1"><Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleToggle(r)}>Resume</Button><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => startEdit(r)}><Pencil className="mr-2 h-3.5 w-3.5" /> Edit</DropdownMenuItem><DropdownMenuItem className="text-rose-600" onClick={() => setDeleteTarget(r)}><Trash2 className="mr-2 h-3.5 w-3.5" /> Delete</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
          </div>
        ))}</div>}
      </CardContent>
      <FormDialog open={addOpen} onOpen={setAddOpen} title="Schedule Payment" form={form} setForm={setForm} cats={form.type === 'income' ? incCats : expCats} accounts={accounts} onSubmit={handleAdd} submitLabel="Schedule" />
      <FormDialog open={editOpen} onOpen={setEditOpen} title="Edit Schedule" form={editForm} setForm={setEditForm} cats={editForm.type === 'income' ? incCats : expCats} accounts={accounts} onSubmit={handleEdit} submitLabel="Save" />
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete &ldquo;{deleteTarget?.description}&rdquo;?</AlertDialogTitle><AlertDialogDescription>Permanently remove this scheduled payment.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-rose-600" onClick={() => void handleDelete()}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </Card>
  )
}

function FormDialog({ open, onOpen, title, form, setForm, cats, accounts, onSubmit, submitLabel }: { open: boolean; onOpen: (v: boolean) => void; title: string; form: typeof emptyForm; setForm: (v: typeof emptyForm) => void; cats: Category[]; accounts: Account[]; onSubmit: () => void; submitLabel: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpen}><DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      <div className="space-y-4 pt-2">
        <div className="flex gap-2"><Button variant={form.type === 'expense' ? 'default' : 'outline'} size="sm" onClick={() => setForm({ ...form, type: 'expense', categoryId: '' })}>Expense</Button><Button variant={form.type === 'income' ? 'default' : 'outline'} size="sm" onClick={() => setForm({ ...form, type: 'income', categoryId: '' })}>Income</Button></div>
        <div className="space-y-2"><Label>Description</Label><Input placeholder="e.g. Netflix" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} autoFocus /></div>
        <div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label>Amount</Label><Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div><div className="space-y-2"><Label>Frequency</Label><Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{['daily', 'weekly', 'monthly', 'yearly'].map((f) => <SelectItem key={f} value={f}>{freqLabels[f]}</SelectItem>)}</SelectContent></Select></div></div>
        <div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label>Next Date</Label><Input type="date" value={form.nextDate} onChange={(e) => setForm({ ...form, nextDate: e.target.value })} /></div><div className="space-y-2"><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div></div>
        <div className="grid grid-cols-2 gap-4"><div className="space-y-2"><Label>Account</Label><Select value={form.accountId} onValueChange={(v) => setForm({ ...form, accountId: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{accounts.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Category</Label><Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div></div>
        <Button className="w-full" onClick={() => void onSubmit()} disabled={!form.description.trim() || !form.amount || !form.categoryId || !form.accountId}>{submitLabel}</Button>
      </div></DialogContent></Dialog>
  )
}
''')

# ==================== NOTES PANEL ====================
with open(f'{BASE}/notes-panel.tsx', 'w') as f:
    f.write('''"use client"
import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Pencil, Trash2, StickyNote, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Note { id: string; title: string; content?: string; priority: string; reminderDate?: string; reminderTime?: string; isCompleted: boolean; tags: string; createdAt: string }
const priorityColors: Record<string, string> = { none: 'bg-gray-100 text-gray-700 dark:bg-gray-800', low: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40', medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40', high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40', urgent: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40' }
const emptyForm = { title: '', content: '', priority: 'none', reminderDate: '', reminderTime: '', tags: '' }

export function NotesPanel({ onRefresh }: { onRefresh?: () => void }) {
  const [notes, setNotes] = useState<Note[]>([])
  const [search, setSearch] = useState('')
  const [filterPriority, setFilterPriority] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState('')
  const [editForm, setEditForm] = useState(emptyForm)
  async function fetchNotes() { const r = await fetch('/api/notes'); if (r.ok) setNotes(await r.json()) }
  useEffect(() => { void fetchNotes() }, [])
  async function handleAdd() {
    if (!form.title.trim()) return
    const r = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
    if (r.ok) { toast.success('Note created'); setForm(emptyForm); setAddOpen(false); fetchNotes(); onRefresh?.() }
    else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }
  function startEdit(n: Note) { setEditId(n.id); setEditForm({ title: n.title, content: n.content || '', priority: n.priority, reminderDate: n.reminderDate ? n.reminderDate.split('T')[0] : '', reminderTime: n.reminderTime || '', tags: n.tags }); setEditOpen(true) }
  async function handleEdit() {
    if (!editForm.title.trim()) return
    const r = await fetch('/api/notes', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: editId, ...editForm }) })
    if (r.ok) { toast.success('Note updated'); setEditOpen(false); fetchNotes() }
    else { const d = await r.json(); toast.error(d.error || 'Failed') }
  }
  async function handleToggle(n: Note) { await fetch('/api/notes', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: n.id, isCompleted: !n.isCompleted }) }); fetchNotes() }
  async function handleDelete() { if (!deleteTarget) return; await fetch(`/api/notes?id=${deleteTarget.id}`, { method: 'DELETE' }); toast.success('Note deleted'); setDeleteTarget(null); fetchNotes() }
  const filtered = notes.filter((n) => {
    if (search && !n.title.toLowerCase().includes(search.toLowerCase()) && !n.content?.toLowerCase().includes(search.toLowerCase())) return false
    if (filterPriority !== 'all' && n.priority !== filterPriority) return false
    return true
  })
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Notes & Reminders</CardTitle>
        <Button size="sm" className="gap-1.5" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add</Button>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex gap-2">
          <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" /></div>
          <Select value={filterPriority} onValueChange={setFilterPriority}><SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All</SelectItem><SelectItem value="urgent">Urgent</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="low">Low</SelectItem></SelectContent></Select>
        </div>
        <div className="space-y-2">
          {filtered.map((n) => (
            <div key={n.id} className={cn('group flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/30', n.isCompleted && 'opacity-60')}>
              <button className="mt-0.5 h-5 w-5 shrink-0 rounded border-2 border-muted-foreground/30 flex items-center justify-center" onClick={() => handleToggle(n)}>{n.isCompleted && <span className="text-emerald-600">check</span>}</button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><p className={cn('text-sm font-medium', n.isCompleted && 'line-through')}>{n.title}</p>{n.priority !== 'none' && <span className={cn('text-[10px] px-1.5 py-0.5 rounded-full font-medium', priorityColors[n.priority])}>{n.priority}</span>}{n.reminderDate && <span className="text-[10px] text-muted-foreground">{new Date(n.reminderDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}</div>
                {n.content && <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{n.content}</p>}
                {n.tags && <div className="mt-1 flex flex-wrap gap-1">{n.tags.split(',').filter(Boolean).map((t) => (<Badge key={t} variant="outline" className="text-[10px] px-1 py-0">{t.trim()}</Badge>))}</div>}
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(n)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-rose-500" onClick={() => setDeleteTarget(n)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <div className="py-10 text-center"><StickyNote className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" /><p className="text-sm text-muted-foreground">No notes yet</p></div>}
        </div>
      </CardContent>
      <NoteDialog open={addOpen} onOpen={setAddOpen} title="New Note" form={form} setForm={setForm} onSubmit={handleAdd} />
      <NoteDialog open={editOpen} onOpen={setEditOpen} title="Edit Note" form={editForm} setForm={setEditForm} onSubmit={handleEdit} submitLabel="Save" />
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete note?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-rose-600" onClick={() => void handleDelete()}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </Card>
  )
}

function NoteDialog({ open, onOpen, title, form, setForm, onSubmit, submitLabel = 'Add Note' }: { open: boolean; onOpen: (v: boolean) => void; title: string; form: typeof emptyForm; setForm: (v: typeof emptyForm) => void; onSubmit: () => void; submitLabel?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpen}><DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      <div className="space-y-4 pt-2">
        <div className="space-y-2"><Label>Title</Label><Input placeholder="Note title..." value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus /></div>
        <div className="space-y-2"><Label>Content</Label><textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Details..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label>Priority</Label><Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">None</SelectItem><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="urgent">Urgent</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label>Tags (comma sep)</Label><Input placeholder="e.g. bill, urgent" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2"><Label>Reminder Date</Label><Input type="date" value={form.reminderDate} onChange={(e) => setForm({ ...form, reminderDate: e.target.value })} /></div>
          <div className="space-y-2"><Label>Reminder Time</Label><Input type="time" value={form.reminderTime} onChange={(e) => setForm({ ...form, reminderTime: e.target.value })} /></div>
        </div>
        <Button className="w-full" onClick={() => void onSubmit()} disabled={!form.title.trim()}>{submitLabel}</Button>
      </div></DialogContent></Dialog>
  )
}
''')

# ==================== IMPORT EXPORT DIALOG ====================
with open(f'{BASE}/import-export-dialog.tsx', 'w') as f:
    f.write('''"use client"
import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Download, Upload, FileSpreadsheet } from 'lucide-react'
import { toast } from 'sonner'

export function ImportExportDialog({ onRefresh }: { onRefresh: () => void }) {
  const [open, setOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  async function handleExportCSV() {
    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString().split('T')[0]
    const today = now.toISOString().split('T')[0]
    const r = await fetch(`/api/export?startDate=${sixMonthsAgo}&endDate=${today}&format=csv`)
    if (r.ok) {
      const blob = await r.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `vaultwise-export-${today}.csv`; a.click()
      URL.revokeObjectURL(url)
      toast.success('CSV downloaded')
    } else toast.error('Export failed')
  }
  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    try {
      const text = await file.text()
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (ext === 'csv') {
        const lines = text.trim().split('\\n')
        if (lines.length < 2) { toast.error('Empty CSV'); setImporting(false); return }
        const header = lines[0].toLowerCase()
        const dateIdx = header.indexOf('date')
        const descIdx = header.indexOf('description')
        const typeIdx = header.indexOf('type')
        const amtIdx = header.indexOf('amount')
        if (dateIdx === -1 || amtIdx === -1) { toast.error('CSV must have Date and Amount columns'); setImporting(false); return }
        let imported = 0
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].match(/"[^"]*"|[^,]+/g) || []
          const date = cols[dateIdx]?.replace(/"/g, '').trim()
          const description = descIdx >= 0 ? cols[descIdx]?.replace(/"/g, '').trim() : 'Imported'
          const type = typeIdx >= 0 ? cols[typeIdx]?.replace(/"/g, '').trim().toLowerCase() : 'expense'
          const amount = parseFloat(cols[amtIdx]?.replace(/"/g, '').trim())
          if (!date || isNaN(amount)) continue
          if (type === 'expense' || type === 'income') {
            await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description, amount, type, date }) }).catch(() => {})
            imported++
          }
        }
        toast.success(`Imported ${imported} transaction(s)`)
      } else { toast.error('Only CSV files supported') }
    } catch { toast.error('Import failed') }
    setImporting(false); setOpen(false); onRefresh()
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button variant="outline" size="sm" className="gap-1.5"><Download className="h-4 w-4" /> <span className="hidden sm:inline">Import/Export</span></Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Import / Export</DialogTitle></DialogHeader>
        <Tabs defaultValue="export">
          <TabsList className="w-full"><TabsTrigger value="export" className="gap-1.5"><Download className="h-3.5 w-3.5" /> Export</TabsTrigger><TabsTrigger value="import" className="gap-1.5"><Upload className="h-3.5 w-3.5" /> Import</TabsTrigger></TabsList>
          <TabsContent value="export" className="mt-4 space-y-4">
            <div className="rounded-lg border border-dashed p-6 text-center">
              <FileSpreadsheet className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-medium">Export Transactions as CSV</p>
              <p className="text-xs text-muted-foreground">Downloads the last 6 months of transaction data</p>
              <Button className="mt-4" onClick={() => void handleExportCSV()}><Download className="mr-1.5 h-4 w-4" /> Export CSV</Button>
            </div>
          </TabsContent>
          <TabsContent value="import" className="mt-4 space-y-4">
            <div className="rounded-lg border-2 border-dashed p-8 text-center">
              <Upload className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm font-medium">Upload CSV File</p>
              <p className="text-xs text-muted-foreground mb-4">CSV must have headers: Date, Description, Type, Amount</p>
              <Label htmlFor="csv-upload" className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
                <Upload className="h-4 w-4" /> {importing ? 'Importing...' : 'Choose File'}
                <input id="csv-upload" type="file" accept=".csv" className="hidden" onChange={handleImportFile} disabled={importing} />
              </Label>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
''')

print('All 6 missing components written successfully')
