'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  SlidersHorizontal,
  X,
  Pencil,
  Trash2,
  Copy,
  MoreHorizontal,
  StickyNote,
  CheckSquare,
  Square,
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

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface Transaction {
  id: string
  amount: number
  type: string
  description: string
  date: string
  note?: string
  account: { name: string; color: string; currency?: string }
  category: { name: string; color: string; icon: string }
}

interface Category {
  id: string
  name: string
  type: string
}

interface Account {
  id: string
  name: string
  currency?: string
}

interface TransactionListProps {
  transactions: Transaction[]
  categories: Category[]
  accounts: Account[]
  onAdd: (t: Record<string, unknown>) => void
  onRefresh?: () => void
  showFilters?: boolean
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

const emptyForm = {
  description: '',
  amount: '',
  type: 'expense',
  categoryId: '',
  accountId: '',
  date: new Date().toISOString().split('T')[0],
  note: '',
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function TransactionList({
  transactions,
  categories,
  accounts,
  onAdd,
  onRefresh,
  showFilters = true,
}: TransactionListProps) {
  // ---- Search & filter state ----
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterAccount, setFilterAccount] = useState<string>('all')
  const [sortAsc, setSortAsc] = useState(false)

  // ---- Bulk select state ----
  const [bulkMode, setBulkMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // ---- Edit dialog state ----
  const [editOpen, setEditOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState(emptyForm)

  // ---- Note dialog state ----
  const [noteOpen, setNoteOpen] = useState(false)
  const [noteId, setNoteId] = useState<string | null>(null)
  const [noteText, setNoteText] = useState('')

  // ---- Delete confirmation state ----
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  // ---- Derived categories for edit form ----
  const expenseCategories = categories.filter((c) => c.type === 'expense')
  const incomeCategories = categories.filter((c) => c.type === 'income')
  const editFilteredCategories =
    editForm.type === 'income' ? incomeCategories : expenseCategories

  // ---- Filter & sort ----
  const filtered = transactions
    .filter((t) => {
      if (search && !t.description.toLowerCase().includes(search.toLowerCase()))
        return false
      if (filterType !== 'all' && t.type !== filterType) return false
      if (filterCategory !== 'all' && t.category.name !== filterCategory)
        return false
      if (filterAccount !== 'all' && t.account.name !== filterAccount)
        return false
      return true
    })
    .sort((a, b) => {
      const dateA = new Date(a.date).getTime()
      const dateB = new Date(b.date).getTime()
      return sortAsc ? dateA - dateB : dateB - dateA
    })

  // ---- Group by date ----
  const grouped: Record<string, Transaction[]> = {}
  for (const t of filtered) {
    const key = t.date
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(t)
  }
  const sortedDateKeys = Object.keys(grouped).sort((a, b) =>
    sortAsc
      ? new Date(a).getTime() - new Date(b).getTime()
      : new Date(b).getTime() - new Date(a).getTime()
  )

  // ---- Active filter badges ----
  const hasActiveFilters =
    filterType !== 'all' || filterCategory !== 'all' || filterAccount !== 'all'

  function clearAllFilters() {
    setFilterType('all')
    setFilterCategory('all')
    setFilterAccount('all')
  }

  // ---- Bulk select helpers ----
  function toggleBulkMode() {
    if (bulkMode) {
      setBulkMode(false)
      setSelectedIds(new Set())
    } else {
      setBulkMode(true)
      setSelectedIds(new Set())
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function toggleSelectAll() {
    const allSelected = filtered.every((t) => selectedIds.has(t.id))
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filtered.map((t) => t.id)))
    }
  }

  // ---- Edit helpers ----
  function openEdit(t: Transaction) {
    setEditId(t.id)
    setEditForm({
      description: t.description,
      amount: String(t.amount),
      type: t.type,
      categoryId: categories.find((c) => c.name === t.category.name)?.id || '',
      accountId: accounts.find((a) => a.name === t.account.name)?.id || '',
      date: t.date,
      note: t.note || '',
    })
    setEditOpen(true)
  }

  async function handleEditSubmit() {
    if (!editId) return
    if (!editForm.description || !editForm.amount || !editForm.categoryId || !editForm.accountId) {
      toast.error('Please fill in all required fields.')
      return
    }
    try {
      const res = await fetch('/api/transactions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editId,
          description: editForm.description,
          amount: parseFloat(editForm.amount),
          type: editForm.type,
          categoryId: editForm.categoryId,
          accountId: editForm.accountId,
          date: editForm.date,
          note: editForm.note || undefined,
        }),
      })
      if (!res.ok) throw new Error('Failed to update transaction')
      toast.success('Transaction updated successfully.')
      setEditOpen(false)
      onRefresh?.()
    } catch {
      toast.error('Failed to update transaction.')
    }
  }

  // ---- Note helpers ----
  function openNote(t: Transaction) {
    setNoteId(t.id)
    setNoteText(t.note || '')
    setNoteOpen(true)
  }

  async function handleNoteSubmit() {
    if (!noteId) return
    try {
      const res = await fetch('/api/transactions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: noteId, note: noteText || undefined }),
      })
      if (!res.ok) throw new Error('Failed to save note')
      toast.success('Note saved successfully.')
      setNoteOpen(false)
      onRefresh?.()
    } catch {
      toast.error('Failed to save note.')
    }
  }

  // ---- Delete helpers ----
  function openDelete(t: Transaction) {
    setDeleteId(t.id)
    setDeleteOpen(true)
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/transactions?id=${deleteId}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Failed to delete transaction')
      toast.success('Transaction deleted.')
      setDeleteOpen(false)
      setDeleteId(null)
      setSelectedIds((prev) => {
        const next = new Set(prev)
        next.delete(deleteId)
        return next
      })
      onRefresh?.()
    } catch {
      toast.error('Failed to delete transaction.')
    }
  }

  // ---- Duplicate helper ----
  function handleDuplicate(t: Transaction) {
    onAdd({
      description: t.description + ' (copy)',
      amount: t.amount,
      type: t.type,
      categoryId: categories.find((c) => c.name === t.category.name)?.id || '',
      accountId: accounts.find((a) => a.name === t.account.name)?.id || '',
      date: new Date().toISOString().split('T')[0],
      note: t.note,
    })
    toast.success('Transaction duplicated.')
  }

  // ---- Bulk delete helper ----
  async function handleBulkDelete() {
    const ids = Array.from(selectedIds)
    let successCount = 0
    for (const id of ids) {
      try {
        const res = await fetch(`/api/transactions?id=${id}`, {
          method: 'DELETE',
        })
        if (res.ok) successCount++
      } catch {
        // continue deleting the rest
      }
    }
    toast.success(`Deleted ${successCount} transaction(s).`)
    setSelectedIds(new Set())
    setBulkDeleteOpen(false)
    setBulkMode(false)
    onRefresh?.()
  }

  // ---- Resolve display names for filter lookups ----
  const categoryNames = categories.map((c) => c.name)
  const accountNames = accounts.map((a) => a.name)

  // ---- Find the transaction object for delete warning ----
  const deleteTransaction = deleteId
    ? transactions.find((t) => t.id === deleteId)
    : null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-lg font-semibold">Recent Transactions</CardTitle>
        <div className="flex items-center gap-2">
          {bulkMode && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={toggleSelectAll}
            >
              {filtered.length > 0 &&
              filtered.every((t) => selectedIds.has(t.id)) ? (
                <>
                  <Square className="h-3.5 w-3.5" /> Deselect All
                </>
              ) : (
                <>
                  <CheckSquare className="h-3.5 w-3.5" /> Select All
                </>
              )}
            </Button>
          )}
          {selectedIds.size > 0 && (
            <Button
              variant="destructive"
              size="sm"
              className="gap-1.5"
              onClick={() => setBulkDeleteOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete ({selectedIds.size})
            </Button>
          )}
          <Button
            variant={bulkMode ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={toggleBulkMode}
          >
            <CheckSquare className="h-3.5 w-3.5" />
            Select
          </Button>
          <AddTransactionDialog
            categories={categories}
            accounts={accounts}
            onAdd={onAdd}
          />
        </div>
      </CardHeader>
      <CardContent>
        {/* ---------- Search & Filters ---------- */}
        {showFilters && (
          <>
            <div className="mb-3 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-full sm:w-[130px]">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-full sm:w-[140px]">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterAccount} onValueChange={setFilterAccount}>
                  <SelectTrigger className="w-full sm:w-[140px]">
                    <SelectValue placeholder="Account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Accounts</SelectItem>
                    {accountNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0"
                  onClick={() => setSortAsc((prev) => !prev)}
                  title={sortAsc ? 'Oldest first' : 'Newest first'}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Active filter badges */}
            {hasActiveFilters && (
              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                {filterType !== 'all' && (
                  <Badge variant="secondary" className="gap-1 px-2.5 py-0.5 text-xs">
                    Type: {filterType}
                    <button onClick={() => setFilterType('all')}>
                      <X className="h-3 w-3 cursor-pointer" />
                    </button>
                  </Badge>
                )}
                {filterCategory !== 'all' && (
                  <Badge variant="secondary" className="gap-1 px-2.5 py-0.5 text-xs">
                    Category: {filterCategory}
                    <button onClick={() => setFilterCategory('all')}>
                      <X className="h-3 w-3 cursor-pointer" />
                    </button>
                  </Badge>
                )}
                {filterAccount !== 'all' && (
                  <Badge variant="secondary" className="gap-1 px-2.5 py-0.5 text-xs">
                    Account: {filterAccount}
                    <button onClick={() => setFilterAccount('all')}>
                      <X className="h-3 w-3 cursor-pointer" />
                    </button>
                  </Badge>
                )}
                <button
                  onClick={clearAllFilters}
                  className="text-xs text-muted-foreground underline hover:text-foreground"
                >
                  Clear all
                </button>
              </div>
            )}
          </>
        )}

        {/* ---------- Transaction List ---------- */}
        <ScrollArea className="max-h-[500px]">
          <div className="space-y-1">
            {sortedDateKeys.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No transactions found
              </p>
            )}

            {sortedDateKeys.map((dateKey) => {
              const dayLabel = new Date(dateKey + 'T12:00:00').toLocaleDateString(
                'en-US',
                {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                }
              )

              return (
                <div key={dateKey}>
                  {/* Date group label */}
                  <div className="sticky top-0 z-10 -mx-1 bg-background px-1 pt-3 pb-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      {dayLabel}
                    </span>
                  </div>

                  {grouped[dateKey].map((t) => {
                    const isSelected = selectedIds.has(t.id)

                    return (
                      <div
                        key={t.id}
                        className={cn(
                          'flex items-center justify-between rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/50',
                          isSelected && 'bg-muted/70'
                        )}
                      >
                        {/* Checkbox (bulk mode) */}
                        {bulkMode && (
                          <div className="mr-2 flex shrink-0">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelect(t.id)}
                            />
                          </div>
                        )}

                        {/* Category icon */}
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: t.category.color + '18' }}
                          >
                            {t.type === 'income' ? (
                              <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <ArrowDownRight className="h-4 w-4 text-rose-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-none">
                              {t.description}
                            </p>
                            <p className="mt-1 truncate text-xs text-muted-foreground">
                              {t.category.name} &middot; {t.account.name} &middot;{' '}
                              {formatDate(t.date)}
                              {t.note && (
                                <span className="ml-1.5 inline-flex items-center gap-0.5 text-amber-600">
                                  <StickyNote className="inline h-2.5 w-2.5" />
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Amount + actions */}
                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={cn(
                              'text-sm font-semibold tabular-nums',
                              t.type === 'income'
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                            )}
                          >
                            {t.type === 'income' ? '+' : '-'}
                            {formatCurrency(t.amount, t.account.currency)}
                          </span>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(t)}>
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => openNote(t)}>
                                <StickyNote className="mr-2 h-4 w-4" />
                                {t.note ? 'Edit Note' : 'Add Note'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDuplicate(t)}>
                                <Copy className="mr-2 h-4 w-4" />
                                Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive focus:text-destructive"
                                onClick={() => openDelete(t)}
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
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>

      {/* ---------- Edit Dialog ---------- */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Transaction</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {/* Type toggle */}
            <div className="flex gap-2">
              <Button
                variant={editForm.type === 'expense' ? 'default' : 'outline'}
                size="sm"
                onClick={() =>
                  setEditForm({ ...editForm, type: 'expense', categoryId: '' })
                }
              >
                Expense
              </Button>
              <Button
                variant={editForm.type === 'income' ? 'default' : 'outline'}
                size="sm"
                onClick={() =>
                  setEditForm({ ...editForm, type: 'income', categoryId: '' })
                }
              >
                Income
              </Button>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                placeholder="What was it for?"
                value={editForm.description}
                onChange={(e) =>
                  setEditForm({ ...editForm, description: e.target.value })
                }
              />
            </div>

            {/* Amount & Date */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={editForm.amount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, amount: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={editForm.date}
                  onChange={(e) =>
                    setEditForm({ ...editForm, date: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Account */}
            <div className="space-y-2">
              <Label>Account</Label>
              <Select
                value={editForm.accountId}
                onValueChange={(v) => setEditForm({ ...editForm, accountId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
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

            {/* Category (filtered by type) */}
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={editForm.categoryId}
                onValueChange={(v) =>
                  setEditForm({ ...editForm, categoryId: v })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {editFilteredCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Note */}
            <div className="space-y-2">
              <Label>Note</Label>
              <Input
                placeholder="Optional note..."
                value={editForm.note}
                onChange={(e) =>
                  setEditForm({ ...editForm, note: e.target.value })
                }
              />
            </div>

            {/* Submit */}
            <Button
              className="w-full"
              onClick={handleEditSubmit}
              disabled={
                !editForm.description ||
                !editForm.amount ||
                !editForm.categoryId ||
                !editForm.accountId
              }
            >
              Save Changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------- Note Dialog ---------- */}
      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {noteId && transactions.find((t) => t.id === noteId)?.note
                ? 'Edit Note'
                : 'Add Note'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Note</Label>
              <textarea
                className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Write a note..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
            </div>
            <Button className="w-full" onClick={handleNoteSubmit}>
              Save Note
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------- Delete Confirmation ---------- */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Are you sure you want to delete this transaction? This action
                  cannot be undone.
                </p>
                {deleteTransaction && (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
                    <p className="font-medium">{deleteTransaction.description}</p>
                    <p className="mt-1 text-muted-foreground">
                      {deleteTransaction.type === 'income' ? '+' : '-'}
                      {formatCurrency(
                        deleteTransaction.amount,
                        deleteTransaction.account.currency
                      )}{' '}
                      &middot; {formatDate(deleteTransaction.date)}
                    </p>
                    <p className="mt-2 text-xs text-destructive">
                      ⚠ Your account balance will be{' '}
                      {deleteTransaction.type === 'income' ? 'decreased' : 'increased'}{' '}
                      by {formatCurrency(deleteTransaction.amount, deleteTransaction.account.currency)}{' '}
                      to reverse this transaction.
                    </p>
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ---------- Bulk Delete Confirmation ---------- */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} Transaction{selectedIds.size !== 1 ? 's' : ''}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                <p>
                  Are you sure you want to delete {selectedIds.size} selected
                  transaction{selectedIds.size !== 1 ? 's' : ''}? This action
                  cannot be undone.
                </p>
                <p className="text-xs text-destructive">
                  ⚠ Account balances will be adjusted to reverse all deleted
                  transactions.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleBulkDelete}
            >
              Delete {selectedIds.size} Transaction{selectedIds.size !== 1 ? 's' : ''}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Add Transaction Dialog (separate component)
// ---------------------------------------------------------------------------

function AddTransactionDialog({
  categories,
  accounts,
  onAdd,
}: {
  categories: Category[]
  accounts: Account[]
  onAdd: (t: Record<string, unknown>) => void
}) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const expenseCategories = categories.filter((c) => c.type === 'expense')
  const incomeCategories = categories.filter((c) => c.type === 'income')
  const filteredCategories =
    form.type === 'income' ? incomeCategories : expenseCategories

  function handleSubmit() {
    if (!form.description || !form.amount || !form.categoryId || !form.accountId)
      return
    onAdd({
      ...form,
      amount: parseFloat(form.amount),
    })
    setForm(emptyForm)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Transaction</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Type toggle */}
          <div className="flex gap-2">
            <Button
              variant={form.type === 'expense' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setForm({ ...form, type: 'expense', categoryId: '' })}
            >
              Expense
            </Button>
            <Button
              variant={form.type === 'income' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setForm({ ...form, type: 'income', categoryId: '' })}
            >
              Income
            </Button>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              placeholder="What was it for?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          {/* Amount & Date */}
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

          {/* Account */}
          <div className="space-y-2">
            <Label>Account</Label>
            <Select
              value={form.accountId}
              onValueChange={(v) => setForm({ ...form, accountId: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select account" />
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

          {/* Category (filtered by type) */}
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={form.categoryId}
              onValueChange={(v) => setForm({ ...form, categoryId: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Input
              placeholder="Optional note..."
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>

          {/* Submit */}
          <Button
            className="w-full"
            onClick={handleSubmit}
            disabled={
              !form.description ||
              !form.amount ||
              !form.categoryId ||
              !form.accountId
            }
          >
            Add Transaction
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
