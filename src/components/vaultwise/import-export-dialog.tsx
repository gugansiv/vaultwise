"use client"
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
        const lines = text.trim().split('\n')
        if (lines.length < 2) { toast.error('Empty CSV'); setImporting(false); return }
        const headers = (lines[0].match(/"[^"]*"|[^,]+/g) || []).map(h => h.replace(/"/g, '').trim().toLowerCase())
        const dateIdx = headers.indexOf('date')
        const descIdx = headers.indexOf('description')
        const typeIdx = headers.indexOf('type')
        const amtIdx = headers.indexOf('amount')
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
