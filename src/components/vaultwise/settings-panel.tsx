'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  Settings,
  Globe,
  Palette,
  Database,
  Shield,
  Trash2,
  RotateCcw,
  Download,
  Upload,
  DollarSign,
} from 'lucide-react'
import { toast } from 'sonner'

const CURRENCIES = [
  { value: 'USD', label: 'USD — US Dollar ($)' },
  { value: 'EUR', label: 'EUR — Euro (€)' },
  { value: 'GBP', label: 'GBP — British Pound (£)' },
  { value: 'INR', label: 'INR — Indian Rupee (₹)' },
  { value: 'JPY', label: 'JPY — Japanese Yen (¥)' },
  { value: 'CAD', label: 'CAD — Canadian Dollar (C$)' },
  { value: 'AUD', label: 'AUD — Australian Dollar (A$)' },
  { value: 'CHF', label: 'CHF — Swiss Franc (CHF)' },
  { value: 'CNY', label: 'CNY — Chinese Yuan (¥)' },
  { value: 'KRW', label: 'KRW — Korean Won (₩)' },
  { value: 'BRL', label: 'BRL — Brazilian Real (R$)' },
  { value: 'MXN', label: 'MXN — Mexican Peso (MX$)' },
  { value: 'SGD', label: 'SGD — Singapore Dollar (S$)' },
  { value: 'HKD', label: 'HKD — Hong Kong Dollar (HK$)' },
  { value: 'NOK', label: 'NOK — Norwegian Krone (kr)' },
  { value: 'SEK', label: 'SEK — Swedish Krona (kr)' },
  { value: 'DKK', label: 'DKK — Danish Krone (kr)' },
  { value: 'NZD', label: 'NZD — New Zealand Dollar (NZ$)' },
  { value: 'ZAR', label: 'ZAR — South African Rand (R)' },
  { value: 'AED', label: 'AED — UAE Dirham (د.إ)' },
]

interface Settings {
  defaultCurrency: string
  compactMode: boolean
  showAnimations: boolean
  fiscalYearStart: string
  dateFormat: string
}

const DEFAULT_SETTINGS: Settings = {
  defaultCurrency: 'USD',
  compactMode: false,
  showAnimations: true,
  fiscalYearStart: 'january',
  dateFormat: 'MM/DD/YYYY',
}

const SETTINGS_KEY = 'vaultwise-settings'

function loadSettings(): Settings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS
  } catch {
    return DEFAULT_SETTINGS
  }
}

function saveSettings(s: Settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

export function SettingsPanel() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    setSettings(loadSettings())
  }, [])

  const update = (key: keyof Settings, value: string | boolean) => {
    const next = { ...settings, [key]: value }
    setSettings(next)
    saveSettings(next)
    toast.success('Setting saved')
  }

  const handleResetAll = async () => {
    try {
      const tables = ['Transaction', 'Transfer', 'Budget', 'RecurringTransaction', 'Note', 'Category', 'Account']
      for (const table of tables) {
        await fetch(`/api/settings?table=${table}`, { method: 'DELETE' })
      }
      toast.success('All data has been reset')
      setResetOpen(false)
      setTimeout(() => window.location.reload(), 1000)
    } catch {
      toast.error('Failed to reset data')
    }
  }

  const handleExportAll = async () => {
    const tables = ['accounts', 'categories', 'transactions', 'transfers', 'budgets', 'recurring', 'notes']
    const data: Record<string, unknown> = {}
    for (const table of tables) {
      try {
        const res = await fetch(`/api/${table}`)
        if (res.ok) data[table] = await res.json()
      } catch { /* skip */ }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `vaultwise-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Full backup downloaded')
  }

  const handleImportAll = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      try {
        const text = await file.text()
        const data = JSON.parse(text)
        const res = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        })
        if (res.ok) {
          toast.success('Backup restored — reloading...')
          setTimeout(() => window.location.reload(), 1000)
        } else {
          toast.error('Failed to restore backup')
        }
      } catch {
        toast.error('Invalid backup file')
      }
    }
    input.click()
  }

  return (
    <>
      <div className="mx-auto max-w-2xl space-y-6">
        {/* General */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" /> General
            </CardTitle>
            <CardDescription>Configure your default preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <DollarSign className="h-4 w-4" /> Default Currency
              </Label>
              <Select
                value={settings.defaultCurrency}
                onValueChange={(v) => update('defaultCurrency', v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Used as the default when creating new accounts and budgets
              </p>
            </div>

            <Separator />

            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <Globe className="h-4 w-4" /> Date Format
              </Label>
              <Select
                value={settings.dateFormat}
                onValueChange={(v) => update('dateFormat', v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                  <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                  <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Separator />

            <div className="grid gap-2">
              <Label className="flex items-center gap-2">
                <Globe className="h-4 w-4" /> Fiscal Year Start
              </Label>
              <Select
                value={settings.fiscalYearStart}
                onValueChange={(v) => update('fiscalYearStart', v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="january">January</SelectItem>
                  <SelectItem value="april">April</SelectItem>
                  <SelectItem value="july">July</SelectItem>
                  <SelectItem value="october">October</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Determines the start of your financial year for reports
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Display */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" /> Display
            </CardTitle>
            <CardDescription>Customize how Vaultwise looks and feels</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <Label>Compact Mode</Label>
                <p className="text-xs text-muted-foreground">Reduce spacing for denser information display</p>
              </div>
              <Switch
                checked={settings.compactMode}
                onCheckedChange={(v) => update('compactMode', v)}
              />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div>
                <Label>Animations</Label>
                <p className="text-xs text-muted-foreground">Enable smooth transitions and progress bar animations</p>
              </div>
              <Switch
                checked={settings.showAnimations}
                onCheckedChange={(v) => update('showAnimations', v)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Privacy */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" /> Privacy
            </CardTitle>
            <CardDescription>Your data security and privacy information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <Shield className="mt-0.5 h-5 w-5 text-emerald-600" />
                <div>
                  <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                    100% Local Processing
                  </p>
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                    All your financial data is stored exclusively on this device. No data is ever sent to external servers, cloud services, or third-party APIs. Your information never leaves this application.
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border p-3">
                <p className="font-medium">Storage</p>
                <p className="text-xs text-muted-foreground">Local SQLite database</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium">Network Requests</p>
                <p className="text-xs text-muted-foreground">None — fully offline</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium">Analytics / Tracking</p>
                <p className="text-xs text-muted-foreground">None</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium">Third-Party Sharing</p>
                <p className="text-xs text-muted-foreground">None</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" /> Data Management
            </CardTitle>
            <CardDescription>Backup, restore, or reset your financial data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button variant="outline" className="flex-1 gap-2" onClick={handleExportAll}>
                <Download className="h-4 w-4" /> Export Full Backup
              </Button>
              <Button variant="outline" className="flex-1 gap-2" onClick={handleImportAll}>
                <Upload className="h-4 w-4" /> Restore from Backup
              </Button>
            </div>
            <Separator />
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-rose-600">Reset All Data</Label>
                  <p className="text-xs text-muted-foreground">
                    Permanently delete all accounts, transactions, budgets, and other data. This cannot be undone.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  onClick={() => setResetOpen(true)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Reset
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Version */}
        <div className="text-center text-xs text-muted-foreground pb-4">
          Vaultwise v2.0 — Privacy-First Personal Finance
        </div>
      </div>

      {/* Reset confirmation dialog */}
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset All Data</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all your accounts, transactions, budgets, transfers,
              recurring transactions, notes, and categories. This action cannot be undone.
              Consider exporting a backup first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetAll} className="bg-rose-600 hover:bg-rose-700">
              <Trash2 className="mr-1.5 h-4 w-4" /> Delete Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
