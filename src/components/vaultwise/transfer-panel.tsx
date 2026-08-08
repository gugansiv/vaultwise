'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Plus,
  ArrowRight,
  ArrowLeftRight,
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
import { toast } from 'sonner'

interface TransferRecord {
  id: string
  amount: number
  description: string
  date: string
  note?: string
  fromAccount: { name: string; color: string; icon: string; currency?: string }
  toAccount: { name: string; color: string; icon: string; currency?: string }
  fromAccountId: string
  toAccountId: string
}

interface Account {
  id: string
  name: string
  currency?: string
}

const emptyForm = {
  fromAccountId: '',
  toAccountId: '',
  amount: '',
  description: '',
  date: new Date().toISOString().split('T')[0],
  note: '',
}

function formatCurrency(amount: number, currency?: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
  }).format(amount)
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

interface TransferPanelProps {
  transfers: TransferRecord[]
  accounts: Account[]
  onRefresh?: () => void
}

export function TransferPanel({ transfers, accounts, onRefresh }: TransferPanelProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  function resetForm() {
    setForm(emptyForm)
  }

  function openAddDialog() {
    resetForm()
    setAddOpen(true)
  }

  function openEditDialog(t: TransferRecord) {
    setForm({
      fromAccountId: t.fromAccountId,
      toAccountId: t.toAccountId,
      amount: String(t.amount),
      description: t.description,
      date: t.date,
      note: t.note || '',
    })
    setEditingId(t.id)
    setEditOpen(true)
  }

  function openDeleteDialog(t: TransferRecord) {
    setDeletingId(t.id)
    setDeleteOpen(true)
  }

  async function handleAdd() {
    if (!form.fromAccountId || !form.toAccountId || !form.amount) {
      toast.error('Please fill in all required fields')
      return
    }
    if (form.fromAccountId === form.toAccountId) {
      toast.error('Source and destination accounts must differ')
      return
    }
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }),
      })
      if (res.ok) {
        toast.success('Transfer created')
        setAddOpen(false)
        resetForm()
        onRefresh?.()
      } else {
        toast.error('Failed to create transfer')
      }
    } catch {
      toast.error('Failed to create transfer')
    }
  }

  async function handleEdit() {
    if (!editingId || !form.fromAccountId || !form.toAccountId || !form.amount) {
      toast.error('Please fill in all required fields')
      return
    }
    if (form.fromAccountId === form.toAccountId) {
      toast.error('Source and destination accounts must differ')
      return
    }
    try {
      const res = await fetch('/api/transfers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingId, ...form, amount: parseFloat(form.amount) }),
      })
      if (res.ok) {
        toast.success('Transfer updated')
        setEditOpen(false)
        setEditingId(null)
        resetForm()
        onRefresh?.()
      } else {
        toast.error('Failed to update transfer')
      }
    } catch {
      toast.error('Failed to update transfer')
    }
  }

  async function handleDelete() {
    if (!deletingId) return
    try {
      const res = await fetch(`/api/transfers?id=${deletingId}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        toast.success('Transfer deleted')
        setDeleteOpen(false)
        setDeletingId(null)
        onRefresh?.()
      } else {
        toast.error('Failed to delete transfer')
      }
    } catch {
      toast.error('Failed to delete transfer')
    }
  }

  const formFields = (
    <div className="space-y-4 pt-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>From</Label>
          <Select
            value={form.fromAccountId}
            onValueChange={(v) => setForm({ ...form, fromAccountId: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Source account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>To</Label>
          <Select
            value={form.toAccountId}
            onValueChange={(v) => setForm({ ...form, toAccountId: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Destination account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Amount</Label>
          <Input
            type="number"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label>Date</Label>
          <Input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Input
          placeholder="What's this for?"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label>Note</Label>
        <Input
          placeholder="Optional note"
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
        />
      </div>
      <Button
        className="w-full"
        onClick={addOpen ? handleAdd : handleEdit}
        disabled={!form.fromAccountId || !form.toAccountId || !form.amount}
      >
        {addOpen ? 'Execute Transfer' : 'Update Transfer'}
      </Button>
    </div>
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-5 w-5" />
          <CardTitle>Transfers</CardTitle>
        </div>
        <Button size="sm" className="gap-1.5" onClick={openAddDialog}>
          <Plus className="h-4 w-4" /> New Transfer
        </Button>
      </CardHeader>
      <CardContent>
        <ScrollArea className="max-h-[400px]">
          <div className="space-y-1">
            {transfers.map((t) => {
              const isCrossCurrency =
                t.fromAccount.currency &&
                t.toAccount.currency &&
                t.fromAccount.currency !== t.toAccount.currency

              return (
                <div
                  key={t.id}
                  className="group flex items-center justify-between rounded-lg p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-xs font-medium"
                        style={{ color: t.fromAccount.color }}
                      >
                        {t.fromAccount.name}
                      </span>
                      <ArrowRight className="h-3 w-3 text-muted-foreground" />
                      <span
                        className="text-xs font-medium"
                        style={{ color: t.toAccount.color }}
                      >
                        {t.toAccount.name}
                      </span>
                    </div>
                    {isCrossCurrency && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {t.fromAccount.currency} → {t.toAccount.currency}
                      </Badge>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatDate(t.date)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        {formatCurrency(t.amount, t.fromAccount.currency)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t.description}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => openEditDialog(t)}
                        >
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => openDeleteDialog(t)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              )
            })}
            {transfers.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No transfers yet
              </p>
            )}
          </div>
        </ScrollArea>
      </CardContent>

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm() }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Transfer</DialogTitle>
          </DialogHeader>
          {formFields}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingId(null); resetForm() } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transfer</DialogTitle>
          </DialogHeader>
          {formFields}
        </DialogContent>
      </Dialog>

      {/* Delete AlertDialog */}
      <AlertDialog open={deleteOpen} onOpenChange={(open) => { setDeleteOpen(open); if (!open) setDeletingId(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transfer</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this transfer? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
