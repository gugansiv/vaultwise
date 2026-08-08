'use client'

import { useState, useCallback, useEffect } from 'react'
import { KPICards } from '@/components/vaultwise/kpi-cards'
import { SettingsPanel } from '@/components/vaultwise/settings-panel'
import { CashflowChart } from '@/components/vaultwise/cashflow-chart'
import { CategoryChart } from '@/components/vaultwise/category-chart'
import { AccountsPanel } from '@/components/vaultwise/accounts-panel'
import { TransactionList } from '@/components/vaultwise/transaction-list'
import { BudgetTracker } from '@/components/vaultwise/budget-tracker'
import { TransferPanel } from '@/components/vaultwise/transfer-panel'
import { CategoriesManager } from '@/components/vaultwise/categories-manager'
import { StatisticsPanel } from '@/components/vaultwise/statistics-panel'
import { CalendarView } from '@/components/vaultwise/calendar-view'
import { RecurringPanel } from '@/components/vaultwise/recurring-panel'
import { NotesPanel } from '@/components/vaultwise/notes-panel'
import { ImportExportDialog } from '@/components/vaultwise/import-export-dialog'

import { Toaster, toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  Shield,
  LayoutDashboard,
  Receipt,
  Target,
  Wallet,
  Menu,
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  Repeat,
  StickyNote,
  Settings,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

interface Summary {
  netWorth: number
  monthlyIncome: number
  monthlyExpense: number
  monthlySavings: number
  incomeChange: number
  expenseChange: number
  transactionCount: number
  monthlyData: { month: string; type: string; total: number }[]
  categoryBreakdown: {
    categoryId: string
    name: string
    color: string
    icon: string
    total: number
  }[]
}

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

interface Account {
  id: string
  name: string
  type: string
  balance: number
  currency: string
  icon: string
  color: string
}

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

interface Category {
  id: string
  name: string
  type: string
  color: string
  icon: string
}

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

// ---------------------------------------------------------------------------
// Navigation configuration
// ---------------------------------------------------------------------------

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: Receipt },
  { id: 'budgets', label: 'Budgets', icon: Target },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'accounts', label: 'Accounts', icon: Wallet },
  { id: 'settings', label: 'Settings', icon: Settings },
]

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

function SidebarContent({
  activeTab,
  onTabChange,
}: {
  activeTab: string
  onTabChange: (tab: string) => void
}) {
  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="px-6 pt-6 lg:px-4 lg:pt-4">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Shield className="h-4 w-4" />
          </div>
          <span className="font-bold tracking-tight">Vaultwise</span>
        </div>
      </div>

      {/* Nav links */}
      <nav className="mt-6 flex-1 space-y-1 px-3 lg:px-2">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              activeTab === item.id
                ? 'bg-emerald-600 text-white'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <item.icon className="h-4 w-4" />
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge && (
              <Badge
                variant={activeTab === item.id ? 'secondary' : 'outline'}
                className={`text-[9px] px-1.5 py-0 ${
                  activeTab === item.id
                    ? 'bg-white/20 text-white border-white/30'
                    : 'text-muted-foreground'
                }`}
              >
                {item.badge}
              </Badge>
            )}
          </button>
        ))}
      </nav>

      {/* Footer branding */}
      <div className="border-t p-4">
        <p className="text-xs text-muted-foreground">Vaultwise v2.0</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount)
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function Home() {
  // -- State -----------------------------------------------------------------
  const [activeTab, setActiveTab] = useState('dashboard')
  const [summary, setSummary] = useState<Summary | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [transfers, setTransfers] = useState<TransferRecord[]>([])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [txSubTab, setTxSubTab] = useState('transactions')

  // -- Data fetching ---------------------------------------------------------
  const fetchAll = useCallback(async () => {
    const safe = <T,>(p: Promise<T>): Promise<T | null> => p.catch(() => null)

    const [s, t, a, b, c, tr] = await Promise.all([
      fetch('/api/summary').then((r) => r.json()),
      fetch('/api/transactions?limit=200').then((r) => r.json()).then((d) => d.transactions),
      fetch('/api/accounts').then((r) => r.json()),
      fetch('/api/budgets').then((r) => r.json()),
      fetch('/api/categories').then((r) => r.json()),
      safe(fetch('/api/transfers').then((r) => r.json())),
    ])

    setSummary(s)
    setTransactions(t)
    setAccounts(a)
    setBudgets(b)
    setCategories(c)
    if (tr) setTransfers(tr)
  }, [])

  useEffect(() => {
    void fetchAll()
  }, [fetchAll])

  // -- Handlers ---------------------------------------------------------------
  const handleAddTransaction = async (data: Record<string, unknown>) => {
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      toast.success('Transaction recorded')
      fetchAll()
    } else {
      toast.error('Failed to record transaction')
    }
  }

  const handleAddAccount = async (data: Record<string, unknown>) => {
    const res = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      toast.success('Account created')
      fetchAll()
    } else {
      toast.error('Failed to create account')
    }
  }

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    setMobileOpen(false)
  }

  const activeLabel =
    navItems.find((n) => n.id === activeTab)?.label ?? 'Dashboard'

  // -- Loading state ----------------------------------------------------------
  if (!summary) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
          <span className="text-muted-foreground">Loading Vaultwise…</span>
        </div>
      </div>
    )
  }

  // -- Render -----------------------------------------------------------------
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r bg-card lg:block">
        <SidebarContent activeTab={activeTab} onTabChange={handleTabChange} />
      </aside>

      {/* Main content area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        {/* ---- Top Header ---- */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-card/80 px-4 backdrop-blur-sm sm:px-6">
          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-60 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SidebarContent
                activeTab={activeTab}
                onTabChange={handleTabChange}
              />
            </SheetContent>
          </Sheet>

          {/* Page title */}
          <div className="flex-1">
            <h1 className="text-lg font-semibold">{activeLabel}</h1>
          </div>

          {/* Actions */}
          <ImportExportDialog onRefresh={fetchAll} />

          {/* User avatar */}
          <div className="hidden items-center gap-2 sm:flex">
            <div className="text-right">
              <p className="text-sm font-medium">Welcome back</p>
              <p className="text-xs text-muted-foreground">
                Vaultwise Dashboard
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
              V
            </div>
          </div>
        </header>

        {/* ---- Page Content ---- */}
        <main className="flex-1 p-4 sm:p-6">
          {/* ==================== DASHBOARD ==================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <KPICards data={summary} currency={accounts[0]?.currency || 'USD'} />

              {/* Charts row — 2:1 */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <CashflowChart data={summary.monthlyData} />
                </div>
                <CategoryChart data={summary.categoryBreakdown} />
              </div>

              {/* Bottom row — 2:1 */}
              <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <TransactionList
                    transactions={transactions.slice(0, 8)}
                    categories={categories}
                    accounts={accounts}
                    onAdd={handleAddTransaction}
                    onRefresh={fetchAll}
                  />
                </div>
                <div className="space-y-6">
                  <AccountsPanel
                    accounts={accounts}
                    onRefresh={fetchAll}
                    onAddAccount={handleAddAccount}
                  />
                  <BudgetTracker budgets={budgets} accounts={accounts} categories={categories} onRefresh={fetchAll} />
                </div>
              </div>
            </div>
          )}

          {/* ==================== TRANSACTIONS ==================== */}
          {activeTab === 'transactions' && (
            <Tabs value={txSubTab} onValueChange={setTxSubTab}>
              <TabsList>
                <TabsTrigger value="transactions">
                  <Receipt className="mr-1.5 h-4 w-4" />
                  Transactions
                </TabsTrigger>
                <TabsTrigger value="transfers">
                  <ArrowLeftRight className="mr-1.5 h-4 w-4" />
                  Transfers
                </TabsTrigger>
                <TabsTrigger value="calendar">
                  <CalendarDays className="mr-1.5 h-4 w-4" />
                  Calendar
                </TabsTrigger>
                <TabsTrigger value="scheduled">
                  <Repeat className="mr-1.5 h-4 w-4" />
                  Scheduled
                </TabsTrigger>
                <TabsTrigger value="categories">
                  <BarChart3 className="mr-1.5 h-4 w-4" />
                  Categories
                </TabsTrigger>
              </TabsList>

              <div className="mt-6">
                <TabsContent value="transactions">
                  <TransactionList
                    transactions={transactions}
                    categories={categories}
                    accounts={accounts}
                    showFilters
                    onAdd={handleAddTransaction}
                    onRefresh={fetchAll}
                  />
                </TabsContent>

                <TabsContent value="transfers">
                  <TransferPanel
                    transfers={transfers}
                    accounts={accounts}
                    onRefresh={fetchAll}
                  />
                </TabsContent>

                <TabsContent value="calendar">
                  <CalendarView transactions={transactions} />
                </TabsContent>

                <TabsContent value="scheduled">
                  <RecurringPanel categories={categories} accounts={accounts} onRefresh={fetchAll} />
                </TabsContent>

                <TabsContent value="categories">
                  <CategoriesManager
                    categories={categories}
                    onRefresh={fetchAll}
                  />
                </TabsContent>
              </div>
            </Tabs>
          )}

          {/* ==================== BUDGETS ==================== */}
          {activeTab === 'budgets' && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <BudgetTracker budgets={budgets} accounts={accounts} categories={categories} onRefresh={fetchAll} />
              </div>
              <Card>
                <CardHeader>
                  <CardTitle>Budget Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Active Budgets</span>
                      <span className="font-semibold">{budgets.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Over Budget
                      </span>
                      <span className="font-semibold text-rose-600">
                        {budgets.filter((b) => b.spent > b.amount).length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Near Limit (80%+)
                      </span>
                      <span className="font-semibold text-amber-600">
                        {budgets.filter((b) => {
                          const pct = b.amount > 0 ? (b.spent / b.amount) * 100 : 0
                          return pct >= 80 && b.spent <= b.amount
                        }).length}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm border-t pt-3">
                      <span className="text-muted-foreground">Currencies Used</span>
                      <span className="font-semibold">
                        {[...new Set(budgets.map((b) => b.currency || 'USD'))].join(', ')}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ==================== NOTES ==================== */}
          {activeTab === 'notes' && <NotesPanel onRefresh={fetchAll} />}

          {/* ==================== STATISTICS ==================== */}
          {activeTab === 'statistics' && (
            <div className="space-y-6">
              <StatisticsPanel
                summary={summary}
                transactions={transactions}
                accounts={accounts}
                budgets={budgets}
                categories={categories}
              />
              <RecurringPanel categories={categories} accounts={accounts} onRefresh={fetchAll} />
            </div>
          )}

          {/* ==================== ACCOUNTS ==================== */}
          {activeTab === 'accounts' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <AccountsPanel
                accounts={accounts}
                onRefresh={fetchAll}
                onAddAccount={handleAddAccount}
              />
              <Card>
                <CardHeader>
                  <CardTitle>Portfolio Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Total Net Worth
                    </span>
                    <span className="text-2xl font-bold">
                      {formatCurrency(summary.netWorth)}
                    </span>
                  </div>
                  {accounts.map((a) => {
                    const pct =
                      summary.netWorth !== 0
                        ? (a.balance / summary.netWorth) * 100
                        : 0
                    return (
                      <div
                        key={a.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted-foreground">{a.name}</span>
                        <span className="tabular-nums">{pct.toFixed(1)}%</span>
                      </div>
                    )
                  })}
                </CardContent>
              </Card>
            </div>
          )}
          {/* ==================== SETTINGS ==================== */}
          {activeTab === 'settings' && <SettingsPanel />}

        </main>

        {/* ---- Footer ---- */}
        <footer className="mt-auto border-t px-6 py-4">
          <p className="text-center text-xs text-muted-foreground">
            Vaultwise — Secure Personal Finance Dashboard
          </p>
        </footer>
      </div>

      {/* Global toaster */}
      <Toaster position="top-right" richColors />
    </div>
  )
}
