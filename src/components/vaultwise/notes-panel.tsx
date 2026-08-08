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
  async function handleToggle(n: Note) {
    const res = await fetch('/api/notes', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: n.id, isCompleted: !n.isCompleted }) })
    if (res.ok) fetchNotes()
    else toast.error('Failed to update note')
  }
  async function handleDelete() {
    if (!deleteTarget) return
    const res = await fetch(`/api/notes?id=${deleteTarget.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Note deleted'); setDeleteTarget(null); fetchNotes() }
    else toast.error('Failed to delete note')
  }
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
