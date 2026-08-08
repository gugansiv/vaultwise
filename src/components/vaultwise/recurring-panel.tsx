"use client"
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
  async function handleToggle(r: RecurringTx) {
    const res = await fetch('/api/recurring', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: r.id, isActive: !r.isActive }) })
    if (res.ok) { toast.success(r.isActive ? 'Paused' : 'Resumed'); fetchRecurring() }
    else toast.error('Failed to toggle')
  }
  async function handleDelete() {
    if (!deleteTarget) return
    const res = await fetch(`/api/recurring?id=${deleteTarget.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success(`"${deleteTarget.description}" removed`); setDeleteTarget(null); fetchRecurring() }
    else toast.error('Failed to delete')
  }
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
