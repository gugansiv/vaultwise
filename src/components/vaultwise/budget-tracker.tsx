'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus, Pencil, Trash2, AlertTriangle, Target } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const CURRENCIES = [
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'INR', label: 'INR — Indian Rupee' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'CHF', label: 'CHF — Swiss Franc' },
  { value: 'CNY', label: 'CNY — Chinese Yuan' },
  { value: 'KRW', label: 'KRW — Korean Won' },
  { value: 'BRL', label: 'BRL — Brazilian Real' },
  { value: 'MXN', label: 'MXN — Mexican Peso' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'HKD', label: 'HKD — Hong Kong Dollar' },
  { value: 'NOK', label: 'NOK — Norwegian Krone' },
  { value: 'SEK', label: 'SEK — Swedish Krona' },
  { value: 'DKK', label: 'DKK — Danish Krone' },
  { value: 'NZD', label: 'NZD — New Zealand Dollar' },
  { value: 'ZAR', label: 'ZAR — South African Rand' },
  { value: 'AED', label: 'AED — UAE Dirham' },
]

const PERIODS = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'yearly', label: 'Yearly' },
]

interface Budget {
  id: string
  name: string
  amount: number
  spent: number
  period: string
  currency: string
  accountId?: string
  account?: { name: string; currency: string } | null
  categoryId?: string
  category?: { name: string; color: string; icon: string } | null
}

interface Account {
  id: string
  name: string
  currency: string
}

interface Category {
  id: string
  name: string
  type: string
  color: string
  icon: string
}

function fmt(amount: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

const emptyForm = {
  name: '',
  amount: '',
  period: 'monthly',
  currency: 'USD',
  accountId: '',
  categoryId: '',
}

export function BudgetTracker({
  budgets,
  accounts = [],
  categories = [],
  onRefresh,
}: {
  budgets: Budget[]
  accounts?: Account[]
  categories?: Category[]
  onRefresh: () => void
}) {
  const [form, setForm] = useState(emptyForm)
  const [editId, setEditId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const openAdd = () => {
    setForm(emptyForm)
    setEditId(null)
    setAddOpen(true)
  }

  const openEdit = (b: Budget) => {
    setForm({
      name: b.name,
      amount: String(b.amount),
      period: b.period,
      currency: b.currency,
      accountId: b.accountId ?? '',
      categoryId: b.categoryId ?? '',
    })
    setEditId(b.id)
    setAddOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim() || !form.amount) {
      toast.error('Name and amount are required')
      return
    }
    setSaving(true)
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        amount: parseFloat(form.amount),
        period: form.period,
        currency: form.currency,
        accountId: form.accountId || undefined,
        categoryId: form.categoryId || undefined,
      }
      const url = editId ? '/api/budgets' : '/api/budgets'
      const method = editId ? 'PUT' : 'POST'
      if (editId) body.id = editId

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        toast.success(editId ? 'Budget updated' : 'Budget created')
        setAddOpen(false)
        onRefresh()
      } else {
        toast.error('Failed to save budget')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/budgets?id=${deleteId}`, { method: 'DELETE' })
      if (res.ok) {
        toast.success('Budget deleted')
        setDeleteId(null)
        onRefresh()
      } else {
        toast.error('Failed to delete budget')
      }
    } catch {
      toast.error('Failed to delete budget')
    }
  }

  const alertBudgets = budgets.filter((b) => {
    const pct = b.amount > 0 ? (b.spent / b.amount) * 100 : 0
    return pct >= 80
  })

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Budget Tracker
          </CardTitle>
          <Button size="sm" onClick={openAdd} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Add Budget
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Budget alerts */}
          {alertBudgets.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
              <div className="flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                {alertBudgets.length} budget{alertBudgets.length > 1 ? 's' : ''} nearing limit
              </div>
              <div className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                {alertBudgets.map((b) => b.name).join(', ')}
              </div>
            </div>
          )}

          {budgets.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="rounded-full bg-muted p-3">
                <Target className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">No budgets yet</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={openAdd}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Create your first budget
              </Button>
            </div>
          ) : (
            budgets.map((b) => {
              const cur = b.currency || (b.account?.currency) || 'USD'
              const pct = b.amount > 0 ? Math.min((b.spent / b.amount) * 100, 100) : 0
              const remaining = b.amount - b.spent
              const isOver = remaining < 0
              const isWarning = pct >= 80 && !isOver
              const periodLabel = PERIODS.find((p) => p.value === b.period)?.label ?? b.period
              return (
                <div key={b.id} className="group space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{b.name}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {periodLabel}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {cur}
                      </span>
                      {b.category && (
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] text-white"
                          style={{ backgroundColor: b.category.color }}
                        >
                          {b.category.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn('tabular-nums', isOver ? 'font-semibold text-rose-600' : 'text-muted-foreground')}>
                        {fmt(b.spent, cur)} / {fmt(b.amount, cur)}
                      </span>
                      <div className="hidden gap-1 group-hover:flex">
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(b)}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-rose-600" onClick={() => setDeleteId(b.id)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  <Progress
                    value={pct}
                    className={cn('h-2',
                      isOver && '[&>div]:bg-rose-500',
                      isWarning && '[&>div]:bg-amber-500',
                    )}
                  />
                  <p className={cn('text-xs',
                    isOver ? 'text-rose-600 font-medium' : isWarning ? 'text-amber-600' : 'text-muted-foreground'
                  )}>
                    {isOver
                      ? `Over budget by ${fmt(Math.abs(remaining), cur)}`
                      : `${fmt(remaining, cur)} remaining (${pct.toFixed(0)}% used)`}
                  </p>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Budget' : 'Create Budget'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="bname">Budget Name</Label>
              <Input
                id="bname"
                placeholder="e.g. Groceries, Rent, Entertainment"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="bamount">Amount</Label>
                <Input
                  id="bamount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm((f) => ({ ...f, currency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Period</Label>
                <Select value={form.period} onValueChange={(v) => setForm((f) => ({ ...f, period: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PERIODS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Account (optional)</Label>
                <Select value={form.accountId} onValueChange={(v) => setForm((f) => ({ ...f, accountId: v }))}>
                  <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.name} ({a.currency})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Category (optional)</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {categories
                    .filter((c) => c.type === 'expense')
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : editId ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Budget</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}