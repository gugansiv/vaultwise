"use client"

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
