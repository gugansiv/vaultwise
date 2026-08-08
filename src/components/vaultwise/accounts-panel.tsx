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
import {
  Plus,
  Landmark,
  PiggyBank,
  TrendingUp,
  CreditCard,
  Banknote,
  Check,
  Pencil,
  Trash2,
  MoreHorizontal,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// ── Types ───────────────────────────────────────────────────────────────────

interface Account {
  id: string
  name: string
  type: string
  balance: number
  currency: string
  icon: string
  color: string
}

interface AccountsPanelProps {
  accounts: Account[]
  onRefresh?: () => void
}

// ── Constants ───────────────────────────────────────────────────────────────

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  landmark: Landmark,
  'piggy-bank': PiggyBank,
  'trending-up': TrendingUp,
  'credit-card': CreditCard,
  banknote: Banknote,
}

const iconOptions = [
  { value: 'landmark', label: 'Bank', icon: Landmark },
  { value: 'piggy-bank', label: 'Savings', icon: PiggyBank },
  { value: 'trending-up', label: 'Investment', icon: TrendingUp },
  { value: 'credit-card', label: 'Credit Card', icon: CreditCard },
  { value: 'banknote', label: 'Cash', icon: Banknote },
] as const

const typeOptions = [
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'investment', label: 'Investment' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'cash', label: 'Cash' },
] as const

const colorOptions = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#84cc16', // lime
  '#6366f1', // indigo
] as const

const currencyOptions = [
  { value: 'USD', label: 'USD – US Dollar' },
  { value: 'EUR', label: 'EUR – Euro' },
  { value: 'GBP', label: 'GBP – British Pound' },
  { value: 'INR', label: 'INR – Indian Rupee' },
  { value: 'JPY', label: 'JPY – Japanese Yen' },
  { value: 'CAD', label: 'CAD – Canadian Dollar' },
  { value: 'AUD', label: 'AUD – Australian Dollar' },
  { value: 'CHF', label: 'CHF – Swiss Franc' },
  { value: 'CNY', label: 'CNY – Chinese Yuan' },
  { value: 'KRW', label: 'KRW – South Korean Won' },
  { value: 'BRL', label: 'BRL – Brazilian Real' },
  { value: 'MXN', label: 'MXN – Mexican Peso' },
  { value: 'SGD', label: 'SGD – Singapore Dollar' },
  { value: 'HKD', label: 'HKD – Hong Kong Dollar' },
  { value: 'NOK', label: 'NOK – Norwegian Krone' },
  { value: 'SEK', label: 'SEK – Swedish Krona' },
  { value: 'DKK', label: 'DKK – Danish Krone' },
  { value: 'NZD', label: 'NZD – New Zealand Dollar' },
  { value: 'ZAR', label: 'ZAR – South African Rand' },
  { value: 'AED', label: 'AED – UAE Dirham' },
] as const

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatCurrency(amount: number, currency?: string) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(amount)
  } catch {
    return `${currency || 'USD'} ${amount.toFixed(2)}`
  }
}

const emptyForm = {
  name: '',
  type: 'checking' as string,
  balance: '',
  currency: 'USD',
  icon: 'landmark',
  color: '#3b82f6',
}

type AccountForm = typeof emptyForm

// ── AccountFormFields ───────────────────────────────────────────────────────

function AccountFormFields({
  form,
  onChange,
}: {
  form: AccountForm
  onChange: (next: AccountForm) => void
}) {
  return (
    <div className="space-y-5">
      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="account-name">Account Name</Label>
        <Input
          id="account-name"
          placeholder="e.g. Main Checking"
          value={form.name}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
        />
      </div>

      {/* Type */}
      <div className="space-y-2">
        <Label>Account Type</Label>
        <div className="flex flex-wrap gap-2">
          {typeOptions.map((t) => (
            <Button
              key={t.value}
              type="button"
              variant={form.type === t.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => onChange({ ...form, type: t.value })}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Balance */}
      <div className="space-y-2">
        <Label htmlFor="account-balance">Balance</Label>
        <Input
          id="account-balance"
          type="number"
          step="0.01"
          placeholder="0.00"
          value={form.balance}
          onChange={(e) => onChange({ ...form, balance: e.target.value })}
        />
      </div>

      {/* Currency */}
      <div className="space-y-2">
        <Label>Currency</Label>
        <Select
          value={form.currency}
          onValueChange={(v) => onChange({ ...form, currency: v })}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select currency" />
          </SelectTrigger>
          <SelectContent>
            {currencyOptions.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Icon picker */}
      <div className="space-y-2">
        <Label>Icon</Label>
        <div className="flex flex-wrap gap-2">
          {iconOptions.map((opt) => {
            const Icon = opt.icon
            const isActive = form.icon === opt.value
            return (
              <Button
                key={opt.value}
                type="button"
                variant={isActive ? 'default' : 'outline'}
                size="icon"
                className={cn(
                  'relative h-10 w-10',
                  isActive && 'ring-2 ring-primary ring-offset-2'
                )}
                onClick={() => onChange({ ...form, icon: opt.value })}
                title={opt.label}
              >
                <Icon className="h-4 w-4" />
                {isActive && (
                  <Check className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-primary text-primary-foreground" />
                )}
              </Button>
            )
          })}
        </div>
      </div>

      {/* Color picker */}
      <div className="space-y-2">
        <Label>Color</Label>
        <div className="flex flex-wrap gap-2">
          {colorOptions.map((color) => (
            <button
              key={color}
              type="button"
              className={cn(
                'relative h-8 w-8 rounded-full transition-all hover:scale-110 focus:outline-none',
                form.color === color && 'ring-2 ring-primary ring-offset-2'
              )}
              style={{ backgroundColor: color }}
              onClick={() => onChange({ ...form, color })}
              title={color}
            >
              {form.color === color && (
                <Check className="absolute inset-0 m-auto h-4 w-4 text-white drop-shadow" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main Component ──────────────────────────────────────────────────────────

export function AccountsPanel({ accounts, onRefresh }: AccountsPanelProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [selected, setSelected] = useState<Account | null>(null)
  const [form, setForm] = useState<AccountForm>({ ...emptyForm })

  const maxAbs = Math.max(0, ...accounts.map((a) => Math.abs(a.balance)))

  // ── Handlers ─────────────────────────────────────────────────────────────

  function handleAddOpen() {
    setForm({ ...emptyForm })
    setAddOpen(true)
  }

  async function handleAddSubmit() {
    if (!form.name.trim()) {
      toast.error('Please enter an account name.')
      return
    }
    try {
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, type: form.type, balance: parseFloat(form.balance) || 0, currency: form.currency, icon: form.icon, color: form.color }),
      })
      if (!res.ok) throw new Error()
      toast.success(`Account "${form.name}" created successfully.`)
      setAddOpen(false)
      onRefresh?.()
    } catch {
      toast.error('Failed to create account.')
    }
  }

  function handleEditOpen(account: Account) {
    setSelected(account)
    setForm({
      name: account.name,
      type: account.type,
      balance: String(account.balance),
      currency: account.currency,
      icon: account.icon,
      color: account.color,
    })
    setEditOpen(true)
  }

  async function handleEditSubmit() {
    if (!form.name.trim() || !selected) {
      toast.error('Please enter an account name.')
      return
    }
    try {
      const res = await fetch('/api/accounts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selected.id, name: form.name, type: form.type, balance: parseFloat(form.balance) || 0, currency: form.currency, icon: form.icon, color: form.color }),
      })
      if (!res.ok) throw new Error()
      toast.success(`Account "${form.name}" updated successfully.`)
      setEditOpen(false)
      setSelected(null)
      onRefresh?.()
    } catch {
      toast.error('Failed to update account.')
    }
  }

  function handleDeleteOpen(account: Account) {
    setSelected(account)
    setDeleteOpen(true)
  }

  async function handleDeleteConfirm() {
    if (!selected) return
    try {
      const res = await fetch(`/api/accounts?id=${selected.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Failed to delete account.')
        return
      }
      toast.success(`Account "${selected.name}" deleted.`)
      setDeleteOpen(false)
      setSelected(null)
      onRefresh?.()
    } catch {
      toast.error('Failed to delete account.')
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Accounts</CardTitle>
        <Button size="sm" onClick={handleAddOpen}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Account
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {accounts.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No accounts yet. Click &quot;Add Account&quot; to get started.
          </p>
        )}

        {accounts.map((account) => {
          const Icon = iconMap[account.icon] || Landmark
          const pct = maxAbs > 0 ? (Math.abs(account.balance) / maxAbs) * 100 : 0
          const isCredit = account.type === 'credit_card'

          return (
            <div key={account.id} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: account.color + '18' }}
                  >
                    <Icon className="h-4 w-4" style={{ color: account.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-none">
                      {account.name}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {account.type.replace('_', ' ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'text-sm font-semibold tabular-nums',
                      isCredit && 'text-rose-600'
                    )}
                  >
                    {formatCurrency(account.balance, account.currency)}
                  </span>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Account actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEditOpen(account)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDeleteOpen(account)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <Progress value={pct} className="h-1.5" />
            </div>
          )
        })}
      </CardContent>

      {/* ── Add Account Dialog ─────────────────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Account</DialogTitle>
          </DialogHeader>
          <AccountFormFields form={form} onChange={setForm} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddSubmit}>
              <Plus className="mr-1.5 h-4 w-4" />
              Add Account
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Edit Account Dialog ────────────────────────────────────────────── */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Account</DialogTitle>
          </DialogHeader>
          <AccountFormFields form={form} onChange={setForm} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditSubmit}>
              <Check className="mr-1.5 h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation AlertDialog ────────────────────────────────── */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{selected?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              account and all linked records, including transactions and transfers
              associated with it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDeleteConfirm}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}