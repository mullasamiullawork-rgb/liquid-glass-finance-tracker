import { App as CapacitorApp } from '@capacitor/app'
import { Haptics, ImpactStyle } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'

import { GlassActionButton } from './components/liquid-glass/glass-action-button'
import { GlassButton } from './components/liquid-glass/glass-button'
import { GlassButtonGroup, GlassButtonGroupItem } from './components/liquid-glass/glass-button-group'
import { GlassCard } from './components/liquid-glass/glass-card'
import { GlassDateReel } from './components/liquid-glass/glass-date-reel'
import { GlassDropdownMenu, GlassDropdownMenuContent, GlassDropdownMenuItem, GlassDropdownMenuSeparator, GlassDropdownMenuTrigger } from './components/liquid-glass/glass-dropdown-menu'
import { GlassInput } from './components/liquid-glass/glass-input'
import {
  GlassMenu, GlassMenuCheckboxItem, GlassMenuContent, GlassMenuGroup, GlassMenuItem, GlassMenuLabel,
  GlassMenuRadioGroup, GlassMenuRadioItem, GlassMenuSeparator, GlassMenuSub, GlassMenuSubContent,
  GlassMenuSubTrigger, GlassMenuTrigger,
} from './components/liquid-glass/glass-menu'
import { GlassSearch, type GlassSearchLayer } from './components/liquid-glass/glass-search'
import { GlassSelect } from './components/liquid-glass/glass-select'
import { GlassSlideToConfirm } from './components/liquid-glass/glass-slide-to-confirm'
import { GlassTabs } from './components/liquid-glass/glass-tabs'
import { Checkbox } from './components/liquid-glass/controls/Checkbox'
import { Switch } from './components/liquid-glass/controls/Switch'
import {
  ACCOUNT_TYPES, PAYMENT_METHODS, accountBalance, balancesByAccount, budgetSpent, categoryOptions,
  defaultData, downloadFile, formatINR, loadData, monthlyTotals, monthKey, nowLocalInputValue,
  parseAmount, prettyDate, prettyDateTime, saveData, todayISO, totals, transactionsCSV, uid,
  validateBackup, validateTransaction,
  type Account, type Bill, type FinanceData, type Investment, type ThemeMode, type Transaction, type TxType,
} from './lib/finance'

type Screen = 'home' | 'transactions' | 'budget' | 'analytics' | 'more'
type MorePage = 'overview' | 'accounts' | 'goals' | 'bills' | 'investments' | 'settings' | 'backup' | 'search'
type TxFilter = 'all' | TxType
type PeriodFilter = 'all' | 'daily' | 'weekly' | 'monthly' | 'yearly'
type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly'

interface TxDraft {
  id?: string; type: TxType; title: string; amount: string; category: string
  accountId: string; toAccountId: string; paymentMethod: string; note: string; date: string
}

const iconProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
const I = {
  home: <svg {...iconProps}><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M9 21v-6h6v6" /></svg>,
  list: <svg {...iconProps}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>,
  budget: <svg {...iconProps}><path d="M12 21s-7-4.6-9.3-9A5.4 5.4 0 0 1 12 6.4 5.4 5.4 0 0 1 21.3 12C19 16.4 12 21 12 21Z" /></svg>,
  chart: <svg {...iconProps}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>,
  grid: <svg {...iconProps}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>,
  search: <svg {...iconProps}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  wallet: <svg {...iconProps}><path d="M4 7a2 2 0 0 1 2-2h12v3" /><path d="M4 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2Z" /><path d="M16.5 14h.01" /></svg>,
  target: <svg {...iconProps}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg>,
  receipt: <svg {...iconProps}><path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21Z" /><path d="M9 8h6M9 12h6" /></svg>,
  trend: <svg {...iconProps}><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>,
  settings: <svg {...iconProps}><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" /></svg>,
  shield: <svg {...iconProps}><path d="M12 3 5 5.8v5.4c0 4.5 3 7.6 7 9.8 4-2.2 7-5.3 7-9.8V5.8Z" /><path d="m9 12 2 2 4-4" /></svg>,
  download: <svg {...iconProps}><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>,
  upload: <svg {...iconProps}><path d="M12 15V3m0 0 4 4m-4-4L8 7" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>,
  dots: <svg {...iconProps}><path d="M5 12h.01M12 12h.01M19 12h.01" /></svg>,
  back: <svg {...iconProps}><path d="m15 5-7 7 7 7" /></svg>,
}

function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {sub ? <p className="mt-0.5 text-sm text-neutral-500 dark:text-neutral-400">{sub}</p> : null}
      </div>
      {action}
    </div>
  )
}
function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="frost-row rounded-[1.4rem] px-5 py-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">{body}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  )
}
function Progress({ value, tone = 'bg-[#3291ff]' }: { value: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-black/10 dark:bg-white/15" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full transition-[width] duration-500 ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
function FieldLabel({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block px-1 text-sm font-medium text-neutral-700 dark:text-neutral-300">{children}</span>
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
function billNotifId(id: string): number {
  let h = 7
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 2147483646
  return h + 1
}
async function buzz() {
  try { await Haptics.impact({ style: ImpactStyle.Light }) } catch { try { navigator.vibrate?.(12) } catch { /* no haptics */ } }
}
async function scheduleBillReminder(bill: Bill, enabled: boolean) {
  if (!enabled || !Capacitor.isNativePlatform()) return
  try {
    const perm = await LocalNotifications.requestPermissions()
    if (perm.display !== 'granted') return
    const at = new Date(`${bill.dueDate}T09:00:00`)
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return
    await LocalNotifications.schedule({
      notifications: [{
        id: billNotifId(bill.id), title: `Bill due: ${bill.name}`,
        body: `${formatINR(bill.amount)} is due on ${prettyDate(bill.dueDate)}.`,
        schedule: { at }, extra: { billId: bill.id },
      }],
    })
  } catch { /* reminders are best-effort; the bill still lives in the app */ }
}
async function cancelBillReminder(bill: Bill) {
  if (!Capacitor.isNativePlatform()) return
  try { await LocalNotifications.cancel({ notifications: [{ id: billNotifId(bill.id) }] }) } catch { /* best-effort */ }
}

export default function App() {
  const [data, setData] = useState<FinanceData>(() => loadData())
  const [screen, setScreen] = useState<Screen>('home')
  const [morePage, setMorePage] = useState<MorePage>('overview')
  const [editorOpen, setEditorOpen] = useState(false)
  const [draft, setDraft] = useState<TxDraft | null>(null)
  const [editorError, setEditorError] = useState('')
  const [toast, setToast] = useState('')
  const [unlocked, setUnlocked] = useState(() => !loadData().settings.pin)
  const [lockPin, setLockPin] = useState('')
  const [lockError, setLockError] = useState('')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TxFilter>('all')
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all')
  const [accountFilter, setAccountFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')
  const [showTransfers, setShowTransfers] = useState(true)
  const [analyticsPeriod, setAnalyticsPeriod] = useState<AnalyticsPeriod>('monthly')
  const [selectedBucket, setSelectedBucket] = useState<string | null>(null)
  const [confirmDeleteTx, setConfirmDeleteTx] = useState<Transaction | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const hide = data.settings.hideBalances
  const money = useCallback((n: number) => formatINR(n, { hide }), [hide])
  const resolvedDark = useMemo(() => {
    if (data.settings.theme === 'dark') return true
    if (data.settings.theme === 'light') return false
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  }, [data.settings.theme])
  const glassTheme = resolvedDark ? 'dark' : 'light'

  useEffect(() => { saveData(data) }, [data])
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedDark ? 'dark' : 'light'
    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({ style: resolvedDark ? Style.Dark : Style.Light }).catch(() => undefined)
    }
  }, [resolvedDark])
  useEffect(() => {
    const t = setTimeout(() => { void SplashScreen.hide().catch(() => undefined) }, 350)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    let remove: (() => void) | undefined
    void CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (editorOpen) { setEditorOpen(false); return }
      if (confirmDeleteTx) { setConfirmDeleteTx(null); return }
      if (screen === 'more' && morePage !== 'overview') { setMorePage('overview'); return }
      if (screen !== 'home') { setScreen('home'); return }
      if (canGoBack) window.history.back()
    }).then((h) => { remove = () => { void h.remove() } })
    return () => remove?.()
  }, [editorOpen, confirmDeleteTx, screen, morePage])

  const update = useCallback((fn: (d: FinanceData) => FinanceData) => setData((d) => fn(d)), [])
  const patchSettings = useCallback((patch: Partial<FinanceData['settings']>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }))
  }, [])

  const accountName = useCallback((id?: string) => data.accounts.find((a) => a.id === id)?.name ?? 'Account', [data.accounts])
  const sortedTx = useMemo(() => [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)), [data.transactions])
  const sum = useMemo(() => totals(data), [data])
  const thisMonth = monthKey(new Date())
  const monthSum = useMemo(() => monthlyTotals(data, thisMonth), [data, thisMonth])
  const savingsRate = monthSum.income > 0 ? Math.round((monthSum.savings / monthSum.income) * 100) : 0
  const upcomingBills = useMemo(() => data.bills.filter((b) => !b.paid).sort((a, b) => a.dueDate.localeCompare(b.dueDate)), [data.bills])
  const investmentTotals = useMemo(() => {
    const invested = data.investments.reduce((s, i) => s + i.invested, 0)
    const current = data.investments.reduce((s, i) => s + i.currentValue, 0)
    return { invested, current, pnl: current - invested, pct: invested > 0 ? ((current - invested) / invested) * 100 : 0 }
  }, [data.investments])

  const filteredTx = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    return sortedTx.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false
      if (!showTransfers && t.type === 'transfer') return false
      if (accountFilter !== 'all' && t.accountId !== accountFilter && t.toAccountId !== accountFilter) return false
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false
      if (paymentFilter !== 'all' && t.paymentMethod !== paymentFilter) return false
      const ts = new Date(t.date).getTime()
      if (periodFilter === 'daily' && ts < now - 24 * 3600_000) return false
      if (periodFilter === 'weekly' && ts < now - 7 * 24 * 3600_000) return false
      if (periodFilter === 'monthly' && monthKey(t.date) !== thisMonth) return false
      if (periodFilter === 'yearly' && new Date(t.date).getFullYear() !== new Date().getFullYear()) return false
      if (q) {
        const hay = `${t.title} ${t.category} ${t.paymentMethod} ${t.note} ${accountName(t.accountId)} ${accountName(t.toAccountId)}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [sortedTx, typeFilter, showTransfers, accountFilter, categoryFilter, paymentFilter, periodFilter, query, accountName, thisMonth])

  const openNewTx = useCallback((type: TxType = 'expense', preset?: Partial<TxDraft>) => {
    const first = data.accounts[0]
    const second = data.accounts[1] ?? first
    setDraft({
      type, title: '', amount: '', category: type === 'income' ? 'Salary' : type === 'transfer' ? 'Transfer' : 'Food & Dining',
      accountId: type === 'transfer' ? first.id : (first?.id ?? ''), toAccountId: second?.id ?? '',
      paymentMethod: type === 'income' ? 'Bank transfer' : 'UPI', note: '', date: nowLocalInputValue(), ...preset,
    })
    setEditorError('')
    setEditorOpen(true)
  }, [data.accounts])

  const openEditTx = useCallback((t: Transaction) => {
    setDraft({
      id: t.id, type: t.type, title: t.title, amount: String(t.amount), category: t.category,
      accountId: t.accountId, toAccountId: t.toAccountId ?? '', paymentMethod: t.paymentMethod, note: t.note,
      date: t.date.includes('T') ? t.date.slice(0, 16) : `${t.date}T12:00`,
    })
    setEditorError('')
    setEditorOpen(true)
  }, [])

  const saveDraft = useCallback(async () => {
    if (!draft) throw new Error('Open a transaction first.')
    const amount = parseAmount(draft.amount)
    const tx: Omit<Transaction, 'id'> & { id?: string } = {
      id: draft.id, type: draft.type, title: draft.title.trim(), amount,
      category: draft.type === 'transfer' ? 'Transfer' : draft.category,
      accountId: draft.accountId, toAccountId: draft.type === 'transfer' ? draft.toAccountId : undefined,
      paymentMethod: draft.paymentMethod, note: draft.note.trim(), date: draft.date,
    }
    const problem = validateTransaction(data, tx)
    if (problem) { setEditorError(problem); throw new Error(problem) }
    const clean: Transaction = { ...tx, id: tx.id ?? uid('tx') }
    setData((d) => ({
      ...d,
      transactions: tx.id ? d.transactions.map((x) => (x.id === tx.id ? clean : x)) : [...d.transactions, clean],
    }))
    await buzz()
    await wait(1500)
    setEditorOpen(false)
    setDraft(null)
    setScreen('transactions')
    setToast(tx.id ? 'Transaction updated.' : 'Transaction saved.')
  }, [draft, data])

  const deleteTx = useCallback((t: Transaction) => {
    setData((d) => ({ ...d, transactions: d.transactions.filter((x) => x.id !== t.id), bills: d.bills.map((b) => (b.transactionId === t.id ? { ...b, transactionId: undefined } : b)) }))
    setConfirmDeleteTx(null)
    setToast('Transaction deleted.')
  }, [])

  const duplicateTx = useCallback((t: Transaction) => {
    const copy: Transaction = { ...t, id: uid('tx'), title: `${t.title} copy` }
    setData((d) => ({ ...d, transactions: [...d.transactions, copy] }))
    setToast('Transaction duplicated.')
  }, [])

  const goMore = useCallback((page: MorePage) => { setScreen('more'); setMorePage(page) }, [])

  const searchLayers = useMemo<GlassSearchLayer[]>(() => [
    {
      value: 'transactions', label: 'Transactions', icon: I.list,
      items: sortedTx.map((t) => ({ value: t.id, label: t.title, description: `${formatINR(t.amount)} · ${t.category} · ${prettyDate(t.date)}`, keywords: [t.note, t.paymentMethod, accountName(t.accountId)] })),
    },
    {
      value: 'accounts', label: 'Accounts', icon: I.wallet,
      items: data.accounts.map((a) => ({ value: a.id, label: a.name, description: hide ? 'Balance hidden' : formatINR(accountBalance(a, data.transactions)), keywords: ['wallet', 'bank', 'upi'] })),
    },
    {
      value: 'categories', label: 'Categories', icon: I.budget,
      items: [...new Set([...categoryOptions(data, 'expense'), ...categoryOptions(data, 'income')])].map((c) => ({ value: c, label: c })).slice(0, 40),
    },
    {
      value: 'more', label: 'Goals, bills & portfolio', icon: I.grid,
      items: [
        ...data.goals.map((g) => ({ value: `goal:${g.id}`, label: g.name, description: `Goal · ${formatINR(g.saved)} of ${formatINR(g.target)}` })),
        ...data.bills.map((b) => ({ value: `bill:${b.id}`, label: b.name, description: `Bill · ${formatINR(b.amount)} · ${prettyDate(b.dueDate)}` })),
        ...data.investments.map((i) => ({ value: `inv:${i.id}`, label: i.name, description: `Investment · ${i.kind}` })),
      ],
    },
  ], [sortedTx, data.accounts, data, accountName, hide, data.transactions, data.goals, data.bills, data.investments])

  const handleSearchAction = useCallback((item: { value: string }, layer: { value: string }) => {
    if (layer.value === 'transactions') {
      const t = data.transactions.find((x) => x.id === item.value)
      if (t) { setScreen('transactions'); openEditTx(t) }
    } else if (layer.value === 'accounts') goMore('accounts')
    else if (layer.value === 'categories') { setCategoryFilter(item.value); setScreen('transactions') }
    else if (item.value.startsWith('goal:')) goMore('goals')
    else if (item.value.startsWith('bill:')) goMore('bills')
    else if (item.value.startsWith('inv:')) goMore('investments')
  }, [data.transactions, goMore, openEditTx])

  function exportJSON() {
    const safe: FinanceData = { ...data, settings: { ...data.settings, pin: '' } }
    downloadFile(`liquid-glass-finance-backup-${todayISO()}.json`, JSON.stringify(safe, null, 2), 'application/json')
    setToast('JSON backup downloaded. Your PIN was left out of the file.')
  }
  function exportCSV() {
    downloadFile(`liquid-glass-finance-transactions-${todayISO()}.csv`, transactionsCSV(data), 'text/csv')
    setToast('Transactions CSV downloaded.')
  }
  async function restoreFile(file: File) {
    try {
      const parsed = validateBackup(JSON.parse(await file.text()))
      setData(parsed)
      setUnlocked(!parsed.settings.pin)
      setToast('Backup restored. Please check your balances.')
      goMore('overview')
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'That backup could not be read.')
    }
  }

  const txRow = (t: Transaction) => {
    const signed = t.type === 'income' ? `+${money(t.amount)}` : t.type === 'expense' ? `-${money(t.amount)}` : money(t.amount)
    const tone = t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : t.type === 'expense' ? 'text-rose-600 dark:text-rose-400' : 'text-neutral-600 dark:text-neutral-300'
    const sub = t.type === 'transfer'
      ? `${accountName(t.accountId)} → ${accountName(t.toAccountId)} · ${t.paymentMethod}`
      : `${t.category} · ${accountName(t.accountId)} · ${t.paymentMethod}`
    return (
      <article key={t.id} className="frost-row flex items-center gap-3 rounded-[1.35rem] px-4 py-3.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="truncate font-medium">{t.title}</h3>
            <p className={`shrink-0 font-semibold tabular-nums ${tone}`}>{signed}</p>
          </div>
          <p className="mt-0.5 truncate text-[13px] text-neutral-500 dark:text-neutral-400">{sub}</p>
          <p className="text-xs text-neutral-400 dark:text-neutral-500">{prettyDateTime(t.date)}{t.note ? ` · ${t.note}` : ''}</p>
        </div>
        <GlassDropdownMenu>
          <GlassDropdownMenuTrigger aria-label={`Actions for ${t.title}`} className="grid size-10 shrink-0 place-items-center rounded-full text-neutral-600 transition hover:bg-black/5 dark:text-neutral-300 dark:hover:bg-white/10">
            <span className="pointer-events-none flex">{I.dots}</span>
          </GlassDropdownMenuTrigger>
          <GlassDropdownMenuContent align="end" className="min-w-48">
            <GlassDropdownMenuItem onSelect={() => openEditTx(t)}>Edit transaction</GlassDropdownMenuItem>
            <GlassDropdownMenuItem onSelect={() => duplicateTx(t)}>Duplicate</GlassDropdownMenuItem>
            <GlassDropdownMenuSeparator />
            <GlassDropdownMenuItem destructive onSelect={() => setConfirmDeleteTx(t)}>Delete</GlassDropdownMenuItem>
          </GlassDropdownMenuContent>
        </GlassDropdownMenu>
      </article>
    )
  }

  const homeScreen = (
    <div className="lgf-rise space-y-6">
      <header>
        <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">{new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">Good day<span className="text-[#3291ff]">.</span></h1>
        <p className="mt-1 max-w-xl text-[15px] leading-relaxed text-neutral-500 dark:text-neutral-400">Your money, in glass. Add a transaction by sliding — never by accident.</p>
      </header>

      <GlassSearch label="Search everything" placeholder="Search transactions, accounts, bills…" layers={searchLayers} onAction={handleSearchAction} empty={<p className="px-4 py-3 text-sm text-neutral-500">Nothing matches. Try a merchant, category or account name.</p>} className="w-full" />

      <GlassCard live className="p-6 sm:p-8">
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">Total available balance</p>
        <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{money(sum.balance)}</p>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Across {data.accounts.length} account{data.accounts.length === 1 ? '' : 's'} · transfers move money, never income</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10">
            <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Income · this month</p>
            <p className="mt-1 text-xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">{money(monthSum.income)}</p>
          </div>
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10">
            <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Expenses · this month</p>
            <p className="mt-1 text-xl font-semibold text-rose-700 tabular-nums dark:text-rose-300">{money(monthSum.expense)}</p>
          </div>
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10">
            <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Net savings · {savingsRate}% of income</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">{money(monthSum.savings)}</p>
          </div>
        </div>
      </GlassCard>

      <section>
        <SectionTitle title="Quick actions" sub="The big ones run through the original liquid-glass action button." />
        <div className="flex flex-wrap gap-2.5">
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Opening" successLabel="Add transaction" resetAfter={1600} onAction={async () => { openNewTx('expense'); await wait(250) }}>Add transaction</GlassActionButton>
          <GlassActionButton size="lg" pendingLabel="Opening" successLabel="Income" resetAfter={1600} onAction={async () => { openNewTx('income'); await wait(250) }}>Add income</GlassActionButton>
          <GlassActionButton size="lg" pendingLabel="Opening" successLabel="Expense" resetAfter={1600} onAction={async () => { openNewTx('expense'); await wait(250) }}>Add expense</GlassActionButton>
          <GlassActionButton size="lg" pendingLabel="Opening" successLabel="Transfer" resetAfter={1600} onAction={async () => { openNewTx('transfer'); await wait(250) }}>Transfer money</GlassActionButton>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <SectionTitle title="Recent transactions" action={<GlassButton size="sm" onClick={() => setScreen('transactions')}>View all</GlassButton>} />
          <div className="space-y-2.5">
            {sortedTx.slice(0, 5).map(txRow)}
            {!sortedTx.length ? <Empty title="No transactions yet" body="Slide to confirm your first income or expense in the Add transaction sheet. Nothing here is sample data." action={<GlassButton size="sm" material="tinted" className="bg-[#007AFF] text-white" onClick={() => openNewTx('expense')}>Add transaction</GlassButton>} /> : null}
          </div>
        </section>
        <section className="lg:col-span-2">
          <SectionTitle title="Accounts" action={<GlassButton size="sm" onClick={() => goMore('accounts')}>Manage</GlassButton>} />
          <div className="space-y-2.5">
            {data.accounts.map((a) => (
              <div key={a.id} className="frost-row flex items-center justify-between gap-3 rounded-[1.35rem] px-4 py-3.5">
                <div>
                  <p className="font-medium">{a.name}</p>
                  <p className="text-[13px] text-neutral-500 capitalize dark:text-neutral-400">{ACCOUNT_TYPES.find((x) => x.value === a.type)?.label ?? a.type}</p>
                </div>
                <p className="font-semibold tabular-nums">{money(accountBalance(a, data.transactions))}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <GlassButton size="sm" onClick={() => goMore('accounts')}>＋ Add account</GlassButton>
            <GlassButton size="sm" onClick={() => goMore('goals')}>Savings goals</GlassButton>
            <GlassButton size="sm" onClick={() => goMore('bills')}>Bills due {upcomingBills.length ? `(${upcomingBills.length})` : ''}</GlassButton>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="frost-panel rounded-[1.6rem] p-5">
          <SectionTitle title="Budgets" sub="This month" />
          {data.budgets.filter((b) => b.month === thisMonth).length ? data.budgets.filter((b) => b.month === thisMonth).slice(0, 3).map((b) => {
            const spent = budgetSpent(data, b); const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0
            return <div key={b.id} className="mb-4 last:mb-0"><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{b.category}</span><span className="tabular-nums text-neutral-500">{money(spent)} / {money(b.limit)}</span></div><Progress value={pct} tone={pct > 100 ? 'bg-rose-500' : 'bg-[#3291ff]'} />{pct > 100 ? <p className="mt-1 text-xs font-medium text-rose-600">Over budget by {money(spent - b.limit)}</p> : null}</div>
          }) : <p className="text-sm text-neutral-500">No budgets yet. <button className="font-medium text-[#007AFF] underline" onClick={() => setScreen('budget')}>Set one</button></p>}
        </section>
        <section className="frost-panel rounded-[1.6rem] p-5">
          <SectionTitle title="Spending split" sub="Biggest categories, all time" />
          {(() => {
            const byCat = new Map<string, number>()
            for (const t of data.transactions) if (t.type === 'expense') byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
            const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4)
            const totalExp = [...byCat.values()].reduce((s, n) => s + n, 0)
            return top.length ? top.map(([c, v]) => <div key={c} className="mb-3.5 last:mb-0"><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{c}</span><span className="tabular-nums text-neutral-500">{money(v)}</span></div><Progress value={totalExp ? (v / totalExp) * 100 : 0} tone="bg-violet-500" /></div>) : <p className="text-sm text-neutral-500">Expenses you add will appear here.</p>
          })()}
        </section>
        <section className="frost-panel rounded-[1.6rem] p-5">
          <SectionTitle title="Portfolio" sub="Manual values you enter" />
          {data.investments.length ? <>
            <p className="text-2xl font-semibold tabular-nums">{money(investmentTotals.current)}</p>
            <p className={`mt-1 text-sm font-medium tabular-nums ${investmentTotals.pnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{investmentTotals.pnl >= 0 ? '+' : ''}{money(investmentTotals.pnl)} ({investmentTotals.pct.toFixed(1)}%)</p>
            <GlassButton size="sm" className="mt-3" onClick={() => goMore('investments')}>Open portfolio</GlassButton>
          </> : <p className="text-sm text-neutral-500">No investments recorded. <button className="font-medium text-[#007AFF] underline" onClick={() => goMore('investments')}>Add a manual record</button></p>}
          {upcomingBills[0] ? <p className="mt-4 border-t border-black/5 pt-3 text-sm dark:border-white/10">Next bill: <span className="font-medium">{upcomingBills[0].name}</span> · {money(upcomingBills[0].amount)} · {prettyDate(upcomingBills[0].dueDate)}</p> : null}
        </section>
      </div>
    </div>
  )

  const allCategoriesForFilter = useMemo(() => [...new Set([...categoryOptions(data, 'expense'), ...categoryOptions(data, 'income')])], [data.transactions, data.customCategories]) // eslint-disable-line react-hooks/exhaustive-deps

  const transactionsScreen = (
    <div className="lgf-rise space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{filteredTx.length} shown · {money(sum.income)} in · {money(sum.expense)} out · transfers excluded</p>
        </div>
        <div className="flex gap-2">
          <GlassButton onClick={exportCSV}>{I.download}<span className="ml-1.5">CSV</span></GlassButton>
          <GlassActionButton material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Opening" successLabel="Add" resetAfter={1400} onAction={async () => { openNewTx('expense'); await wait(200) }}>Add transaction</GlassActionButton>
        </div>
      </header>

      <GlassSearch label="Search transactions" placeholder="Search merchant, category, account…" layers={searchLayers} onAction={handleSearchAction} onQueryChange={setQuery} empty={<p className="px-4 py-3 text-sm text-neutral-500">No matches.</p>} className="w-full" />

      <div className="frost-panel space-y-4 rounded-[1.6rem] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium">Type</span>
          <GlassButtonGroup aria-label="Transaction type filter" size="md">
            <GlassButtonGroupItem aria-pressed={typeFilter === 'all'} className={typeFilter === 'all' ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setTypeFilter('all')}>All</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-pressed={typeFilter === 'income'} className={typeFilter === 'income' ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setTypeFilter('income')}>Income</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-pressed={typeFilter === 'expense'} className={typeFilter === 'expense' ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setTypeFilter('expense')}>Expense</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-pressed={typeFilter === 'transfer'} className={typeFilter === 'transfer' ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setTypeFilter('transfer')}>Transfer</GlassButtonGroupItem>
          </GlassButtonGroup>
          <span className="text-sm font-medium">Period</span>
          <GlassButtonGroup aria-label="Period filter" size="md">
            {(['all', 'daily', 'weekly', 'monthly', 'yearly'] as PeriodFilter[]).map((p) => (
              <GlassButtonGroupItem key={p} aria-pressed={periodFilter === p} className={periodFilter === p ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setPeriodFilter(p)}>{p === 'all' ? 'All' : p[0].toUpperCase() + p.slice(1)}</GlassButtonGroupItem>
            ))}
          </GlassButtonGroup>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <GlassSelect label="Account" value={accountFilter} onValueChange={(v) => setAccountFilter(v ?? 'all')} options={[{ value: 'all', label: 'All accounts' }, ...data.accounts.map((a) => ({ value: a.id, label: a.name }))]} className="w-full" />
          <GlassSelect label="Category" value={categoryFilter} onValueChange={(v) => setCategoryFilter(v ?? 'all')} options={[{ value: 'all', label: 'All categories' }, ...allCategoriesForFilter.map((c) => ({ value: c, label: c }))]} className="w-full" />
          <GlassSelect label="Payment method" value={paymentFilter} onValueChange={(v) => setPaymentFilter(v ?? 'all')} options={[{ value: 'all', label: 'All methods' }, ...PAYMENT_METHODS.map((m) => ({ value: m, label: m }))]} className="w-full" />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Checkbox label="Show transfers" checked={showTransfers} onChange={setShowTransfers} theme={glassTheme} />
          <GlassButton size="sm" onClick={() => { setQuery(''); setTypeFilter('all'); setPeriodFilter('all'); setAccountFilter('all'); setCategoryFilter('all'); setPaymentFilter('all'); setShowTransfers(true) }}>Clear filters</GlassButton>
        </div>
      </div>

      <div className="space-y-2.5">
        {filteredTx.map(txRow)}
        {!filteredTx.length ? <Empty title="Nothing here yet" body={data.transactions.length ? 'No transactions match these filters.' : 'Your first income or expense starts with a slide.'} action={!data.transactions.length ? <GlassButton size="sm" material="tinted" className="bg-[#007AFF] text-white" onClick={() => openNewTx('expense')}>Add transaction</GlassButton> : undefined} /> : null}
      </div>
    </div>
  )

  const [budgetCategory, setBudgetCategory] = useState('Food & Dining')
  const [budgetLimit, setBudgetLimit] = useState('')
  const [budgetError, setBudgetError] = useState('')
  const [budgetEdits, setBudgetEdits] = useState<Record<string, string>>({})
  const [goalName, setGoalName] = useState('')
  const [goalTarget, setGoalTarget] = useState('')
  const [goalSaved, setGoalSaved] = useState('')
  const [goalDate, setGoalDate] = useState(`${todayISO().slice(0, 8)}28`)
  const [goalDateKey, setGoalDateKey] = useState(0)
  const [goalError, setGoalError] = useState('')
  const [goalAdds, setGoalAdds] = useState<Record<string, string>>({})
  const [billName, setBillName] = useState('')
  const [billAmount, setBillAmount] = useState('')
  const [billCategory, setBillCategory] = useState('Bills & Utilities')
  const [billPayment, setBillPayment] = useState('UPI')
  const [billDate, setBillDate] = useState(todayISO())
  const [billDateKey, setBillDateKey] = useState(0)
  const [billRecurring, setBillRecurring] = useState(false)
  const [billFrequency, setBillFrequency] = useState('Monthly')
  const [billError, setBillError] = useState('')
  const [invName, setInvName] = useState('')
  const [invKind, setInvKind] = useState('other')
  const [invInvested, setInvInvested] = useState('')
  const [invCurrent, setInvCurrent] = useState('')
  const [invNote, setInvNote] = useState('')
  const [invError, setInvError] = useState('')
  const [accountNameInput, setAccountNameInput] = useState('')
  const [accountTypeInput, setAccountTypeInput] = useState('bank')
  const [accountInitial, setAccountInitial] = useState('')
  const [accountError, setAccountError] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [currentPinInput, setCurrentPinInput] = useState('')
  const [newPinInput, setNewPinInput] = useState('')
  const [pinError, setPinError] = useState('')

  const currentBudgets = data.budgets.filter((b) => b.month === thisMonth)
  const budgetScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Budget</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Category limits for {new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date())}. Spending updates the moment a transaction is saved.</p></header>
      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="Set a monthly budget" sub="One budget per category per month." />
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <GlassSelect label="Category" value={budgetCategory} onValueChange={(v) => setBudgetCategory(v ?? 'Food & Dining')} options={categoryOptions(data, 'expense').map((c) => ({ value: c, label: c }))} className="w-full" />
          <div><FieldLabel>Monthly limit (₹)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="5,000" value={budgetLimit} onValueChange={setBudgetLimit} clearLabel="Clear budget limit" className="w-full" /></div>
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="Budget added" errorLabel="Check the budget" resetAfter={1800}
            onAction={async () => {
              const limit = parseAmount(budgetLimit)
              if (!Number.isFinite(limit) || limit <= 0) throw new Error('Enter a limit above ₹0.')
              if (data.budgets.some((b) => b.month === thisMonth && b.category === budgetCategory)) throw new Error('This category already has a budget this month.')
              setData((d) => ({ ...d, budgets: [...d.budgets, { id: uid('budget'), category: budgetCategory, limit, month: thisMonth }] }))
              setBudgetLimit(''); setBudgetError(''); await buzz()
            }}
            onActionError={(e) => setBudgetError(e instanceof Error ? e.message : 'Could not save that budget.')}>Add budget</GlassActionButton>
        </div>
        {budgetError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{budgetError}</p> : null}
      </GlassCard>
      <div className="space-y-3">
        {currentBudgets.map((b) => {
          const spent = budgetSpent(data, b); const pct = b.limit > 0 ? (spent / b.limit) * 100 : 0; const remain = b.limit - spent
          return (
            <article key={b.id} className="frost-panel rounded-[1.6rem] p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><h3 className="font-semibold">{b.category}</h3><p className="text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">{money(spent)} spent · {money(b.limit)} limit</p></div>
                <p className={`font-semibold tabular-nums ${remain >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{remain >= 0 ? `${money(remain)} left` : `${money(Math.abs(remain))} over`}</p>
              </div>
              <div className="mt-3"><Progress value={pct} tone={pct > 100 ? 'bg-rose-500' : pct > 85 ? 'bg-amber-500' : 'bg-[#3291ff]'} /></div>
              {pct > 100 ? <p className="mt-2 text-sm font-medium text-rose-600 dark:text-rose-400">Overspending warning — this category is past its limit.</p> : pct > 85 ? <p className="mt-2 text-sm font-medium text-amber-600 dark:text-amber-400">Almost there — close to the limit.</p> : null}
              <div className="mt-4 flex flex-wrap items-end gap-2">
                <div className="min-w-40 flex-1"><FieldLabel>New limit (₹)</FieldLabel><GlassInput inputMode="decimal" placeholder={formatINR(b.limit)} value={budgetEdits[b.id] ?? ''} onValueChange={(v) => setBudgetEdits((m) => ({ ...m, [b.id]: v }))} clearLabel="Clear new limit" className="w-full" /></div>
                <GlassButton size="sm" onClick={() => {
                  const limit = parseAmount(budgetEdits[b.id] ?? '')
                  if (!Number.isFinite(limit) || limit <= 0) { setBudgetError('Enter a new limit above ₹0 to update a budget.'); return }
                  setData((d) => ({ ...d, budgets: d.budgets.map((x) => x.id === b.id ? { ...x, limit } : x) }))
                  setBudgetEdits((m) => ({ ...m, [b.id]: '' })); setBudgetError(''); setToast('Budget updated.')
                }}>Update limit</GlassButton>
                <GlassDropdownMenu>
                  <GlassDropdownMenuTrigger aria-label={`More actions for ${b.category} budget`} className="grid size-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><span className="pointer-events-none flex">{I.dots}</span></GlassDropdownMenuTrigger>
                  <GlassDropdownMenuContent align="end"><GlassDropdownMenuItem destructive onSelect={() => setData((d) => ({ ...d, budgets: d.budgets.filter((x) => x.id !== b.id) }))}>Delete budget</GlassDropdownMenuItem></GlassDropdownMenuContent>
                </GlassDropdownMenu>
              </div>
            </article>
          )
        })}
        {!currentBudgets.length ? <Empty title="No budgets for this month" body="Pick a category and a limit above. Budgets count expenses only — transfers never inflate them." /> : null}
      </div>
    </div>
  )

  const goalsScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Savings goals</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Targets you fund card by card. Adding savings here does not move account money — it tracks progress toward the goal.</p></header>
      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="Create a goal" />
        <div className="grid gap-3 md:grid-cols-2">
          <div><FieldLabel>Goal name</FieldLabel><GlassInput size="lg" placeholder="Emergency fund" value={goalName} onValueChange={setGoalName} clearLabel="Clear goal name" className="w-full" /></div>
          <div><FieldLabel>Target date</FieldLabel><div className="overflow-x-auto pb-1"><GlassDateReel key={`goal-${goalDateKey}`} aria-label="Goal target date" mode="date" intro={false} defaultValue={goalDate} onValueChange={(v) => { if (v) setGoalDate(String(v).slice(0, 10)) }} /></div></div>
          <div><FieldLabel>Target amount (₹)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="50,000" value={goalTarget} onValueChange={setGoalTarget} clearLabel="Clear target" className="w-full" /></div>
          <div><FieldLabel>Starting savings (₹, optional)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="0" value={goalSaved} onValueChange={setGoalSaved} clearLabel="Clear starting savings" className="w-full" /></div>
        </div>
        <div className="mt-4">
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="Goal created" errorLabel="Check the goal" resetAfter={1800}
            onAction={async () => {
              const target = parseAmount(goalTarget); const saved = goalSaved.trim() ? parseAmount(goalSaved) : 0
              if (!goalName.trim()) throw new Error('Name your goal.')
              if (!Number.isFinite(target) || target <= 0) throw new Error('Enter a target above ₹0.')
              if (!Number.isFinite(saved) || saved < 0) throw new Error('Starting savings cannot be negative.')
              setData((d) => ({ ...d, goals: [...d.goals, { id: uid('goal'), name: goalName.trim(), target, saved, targetDate: goalDate }] }))
              setGoalName(''); setGoalTarget(''); setGoalSaved(''); setGoalError(''); setGoalDateKey((k) => k + 1); await buzz()
            }}
            onActionError={(e) => setGoalError(e instanceof Error ? e.message : 'Could not create that goal.')}>Add financial goal</GlassActionButton>
        </div>
        {goalError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{goalError}</p> : null}
      </GlassCard>
      <div className="grid gap-4 md:grid-cols-2">
        {data.goals.map((g) => {
          const pct = g.target > 0 ? (g.saved / g.target) * 100 : 0
          return (
            <article key={g.id} className="frost-panel rounded-[1.6rem] p-5">
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-semibold">{g.name}</h3><p className="text-sm text-neutral-500 dark:text-neutral-400">Target {prettyDate(g.targetDate)} · {Math.min(100, Math.round(pct))}% there</p></div>
                <GlassDropdownMenu>
                  <GlassDropdownMenuTrigger aria-label={`Actions for goal ${g.name}`} className="grid size-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><span className="pointer-events-none flex">{I.dots}</span></GlassDropdownMenuTrigger>
                  <GlassDropdownMenuContent align="end"><GlassDropdownMenuItem destructive onSelect={() => setData((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== g.id) }))}>Delete goal</GlassDropdownMenuItem></GlassDropdownMenuContent>
                </GlassDropdownMenu>
              </div>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{money(g.saved)} <span className="text-base font-normal text-neutral-500 dark:text-neutral-400">of {money(g.target)}</span></p>
              <div className="mt-3"><Progress value={pct} tone="bg-emerald-500" /></div>
              <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">{money(Math.max(0, g.target - g.saved))} to go</p>
              <div className="mt-4 flex items-end gap-2">
                <div className="min-w-0 flex-1"><FieldLabel>Add savings (₹)</FieldLabel><GlassInput inputMode="decimal" placeholder="1,000" value={goalAdds[g.id] ?? ''} onValueChange={(v) => setGoalAdds((m) => ({ ...m, [g.id]: v }))} clearLabel="Clear savings amount" className="w-full" /></div>
                <GlassActionButton size="sm" pendingLabel="Adding" successLabel="Added" errorLabel="Check amount" resetAfter={1500}
                  onAction={async () => {
                    const amt = parseAmount(goalAdds[g.id] ?? '')
                    if (!Number.isFinite(amt) || amt <= 0) throw new Error('Enter savings above ₹0.')
                    setData((d) => ({ ...d, goals: d.goals.map((x) => x.id === g.id ? { ...x, saved: Math.min(x.target, Math.round((x.saved + amt) * 100) / 100) } : x) }))
                    setGoalAdds((m) => ({ ...m, [g.id]: '' })); await buzz()
                  }}>Add savings</GlassActionButton>
              </div>
            </article>
          )
        })}
        {!data.goals.length ? <Empty title="No savings goals yet" body="Create one above — a phone, a course, an emergency cushion." /> : null}
      </div>
    </div>
  )

  const setBillPaid = async (bill: Bill, paid: boolean) => {
    if (paid) {
      const account = data.accounts.find((a) => a.type === 'upi') ?? data.accounts.find((a) => a.type === 'bank') ?? data.accounts[0]
      if (!account) { setToast('Add an account first, then mark bills paid.'); return }
      const tx: Transaction = { id: bill.transactionId ?? uid('tx'), type: 'expense', title: bill.name, amount: bill.amount, category: bill.category, accountId: account.id, paymentMethod: bill.paymentMethod, note: 'Bill payment', date: `${todayISO()}T12:00` }
      setData((d) => ({
        ...d,
        transactions: bill.transactionId ? d.transactions.map((x) => x.id === bill.transactionId ? tx : x) : [...d.transactions, tx],
        bills: d.bills.map((b) => b.id === bill.id ? { ...b, paid: true, paidDate: todayISO(), transactionId: tx.id } : b),
      }))
      await cancelBillReminder(bill); await buzz(); setToast(`${bill.name} marked paid and recorded as an expense.`)
    } else {
      setData((d) => ({
        ...d,
        transactions: bill.transactionId ? d.transactions.filter((x) => x.id !== bill.transactionId) : d.transactions,
        bills: d.bills.map((b) => b.id === bill.id ? { ...b, paid: false, paidDate: undefined, transactionId: undefined } : b),
      }))
      setToast(`${bill.name} is unpaid again; its payment expense was removed.`)
    }
  }

  const billsScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Bills & payments</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Upcoming bills, recurring expenses and payment history. Marking paid records a real expense.</p></header>
      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="Add a bill" sub="Reminders fire at 9:00 AM on the due date when notifications are on (Android)." />
        <div className="grid gap-3 md:grid-cols-2">
          <div><FieldLabel>Bill name</FieldLabel><GlassInput size="lg" placeholder="Electricity" value={billName} onValueChange={setBillName} clearLabel="Clear bill name" className="w-full" /></div>
          <div><FieldLabel>Due date</FieldLabel><div className="overflow-x-auto pb-1"><GlassDateReel key={`bill-${billDateKey}`} aria-label="Bill due date" mode="date" intro={false} defaultValue={billDate} onValueChange={(v) => { if (v) setBillDate(String(v).slice(0, 10)) }} /></div></div>
          <div><FieldLabel>Amount (₹)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="1,200" value={billAmount} onValueChange={setBillAmount} clearLabel="Clear bill amount" className="w-full" /></div>
          <GlassSelect label="Category" value={billCategory} onValueChange={(v) => setBillCategory(v ?? 'Bills & Utilities')} options={categoryOptions(data, 'expense').map((c) => ({ value: c, label: c }))} className="w-full" />
          <GlassSelect label="Payment method" value={billPayment} onValueChange={(v) => setBillPayment(v ?? 'UPI')} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} className="w-full" />
          <div className="space-y-3 rounded-2xl bg-black/[.03] p-3 dark:bg-white/[.06]">
            <Switch label="Recurring bill" description="A subscription or monthly expense you track here" checked={billRecurring} onChange={setBillRecurring} theme={glassTheme} />
            {billRecurring ? <GlassSelect label="Frequency" value={billFrequency} onValueChange={(v) => setBillFrequency(v ?? 'Monthly')} options={['Weekly', 'Monthly', 'Quarterly', 'Yearly'].map((f) => ({ value: f, label: f }))} className="w-full" /> : null}
          </div>
        </div>
        <div className="mt-4">
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="Bill added" errorLabel="Check the bill" resetAfter={1800}
            onAction={async () => {
              const amount = parseAmount(billAmount)
              if (!billName.trim()) throw new Error('Name the bill.')
              if (!Number.isFinite(amount) || amount <= 0) throw new Error('Enter an amount above ₹0.')
              const bill: Bill = { id: uid('bill'), name: billName.trim(), amount, dueDate: billDate, category: billCategory, paymentMethod: billPayment, recurring: billRecurring, frequency: billRecurring ? billFrequency : 'Once', paid: false }
              setData((d) => ({ ...d, bills: [...d.bills, bill] }))
              setBillName(''); setBillAmount(''); setBillRecurring(false); setBillError(''); setBillDateKey((k) => k + 1)
              await scheduleBillReminder(bill, data.settings.notifications && data.settings.billReminders)
              await buzz()
            }}
            onActionError={(e) => setBillError(e instanceof Error ? e.message : 'Could not add that bill.')}>Add bill</GlassActionButton>
        </div>
        {billError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{billError}</p> : null}
      </GlassCard>

      <section>
        <SectionTitle title="Upcoming" sub={upcomingBills.length ? `${money(upcomingBills.reduce((s, b) => s + b.amount, 0))} still to pay` : 'Nothing outstanding'} />
        <div className="space-y-2.5">
          {upcomingBills.map((b) => (
            <article key={b.id} className="frost-panel flex flex-wrap items-center gap-3 rounded-[1.5rem] px-4 py-4">
              <div className="min-w-44 flex-1">
                <p className="font-medium">{b.name}</p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{prettyDate(b.dueDate)} · {b.category} · {b.paymentMethod}{b.recurring ? ` · ${b.frequency}` : ''}</p>
              </div>
              <p className="font-semibold tabular-nums">{money(b.amount)}</p>
              <Checkbox label="Paid" checked={b.paid} onChange={(v) => { void setBillPaid(b, v) }} theme={glassTheme} />
              <GlassDropdownMenu>
                <GlassDropdownMenuTrigger aria-label={`Actions for bill ${b.name}`} className="grid size-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><span className="pointer-events-none flex">{I.dots}</span></GlassDropdownMenuTrigger>
                <GlassDropdownMenuContent align="end"><GlassDropdownMenuItem destructive onSelect={() => { void cancelBillReminder(b); setData((d) => ({ ...d, bills: d.bills.filter((x) => x.id !== b.id) })) }}>Delete bill</GlassDropdownMenuItem></GlassDropdownMenuContent>
              </GlassDropdownMenu>
            </article>
          ))}
          {!upcomingBills.length ? <Empty title="No upcoming bills" body="Add one above and it will show here until you mark it paid." /> : null}
        </div>
      </section>

      <section>
        <SectionTitle title="Payment history" />
        <div className="space-y-2.5">
          {[...data.bills].filter((b) => b.paid).sort((a, b) => (b.paidDate ?? '').localeCompare(a.paidDate ?? '')).map((b) => (
            <article key={b.id} className="frost-row flex flex-wrap items-center gap-3 rounded-[1.4rem] px-4 py-3.5">
              <div className="min-w-44 flex-1"><p className="font-medium">{b.name}</p><p className="text-sm text-neutral-500 dark:text-neutral-400">Paid {b.paidDate ? prettyDate(b.paidDate) : ''} · due {prettyDate(b.dueDate)}</p></div>
              <p className="font-semibold tabular-nums">{money(b.amount)}</p>
              <Checkbox label="Paid" description="Uncheck to undo the payment expense" checked={b.paid} onChange={(v) => { void setBillPaid(b, v) }} theme={glassTheme} />
            </article>
          ))}
          {!data.bills.some((b) => b.paid) ? <Empty title="No payments yet" body="Paid bills land here, with their expense recorded in Transactions." /> : null}
        </div>
      </section>
    </div>
  )

  const investmentsScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Investment portfolio</h1><p className="mt-1 max-w-2xl text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">Manual records for Indian stocks, mutual funds, ETFs and gold. Current values are the numbers you enter — this app never invents a market price.</p></header>
      <GlassCard className="p-5 sm:p-7">
        <p className="text-sm font-medium text-neutral-600 dark:text-neutral-300">Current value (manual)</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{money(investmentTotals.current)}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10"><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Invested</p><p className="mt-1 font-semibold tabular-nums">{money(investmentTotals.invested)}</p></div>
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10"><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Profit / loss</p><p className={`mt-1 font-semibold tabular-nums ${investmentTotals.pnl >= 0 ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>{investmentTotals.pnl >= 0 ? '+' : ''}{money(investmentTotals.pnl)}</p></div>
          <div className="rounded-2xl bg-white/45 p-4 dark:bg-white/10"><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Return</p><p className="mt-1 font-semibold tabular-nums">{investmentTotals.pct.toFixed(1)}%</p></div>
        </div>
      </GlassCard>

      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="Add a manual investment" sub="Update the current value whenever your broker app shows a new one." />
        <div className="grid gap-3 md:grid-cols-2">
          <div><FieldLabel>Investment name</FieldLabel><GlassInput size="lg" placeholder="e.g. Nifty 50 index fund" value={invName} onValueChange={setInvName} clearLabel="Clear investment name" className="w-full" /></div>
          <GlassSelect label="Type" value={invKind} onValueChange={(v) => setInvKind(v ?? 'other')} options={[{ value: 'stocks', label: 'Indian stocks' }, { value: 'mutual-funds', label: 'Mutual funds' }, { value: 'etf', label: 'ETFs' }, { value: 'gold', label: 'Gold' }, { value: 'other', label: 'Other' }]} className="w-full" />
          <div><FieldLabel>Invested amount (₹)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="10,000" value={invInvested} onValueChange={setInvInvested} clearLabel="Clear invested amount" className="w-full" /></div>
          <div><FieldLabel>Current value (₹, as your broker shows)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="10,450" value={invCurrent} onValueChange={setInvCurrent} clearLabel="Clear current value" className="w-full" /></div>
          <div className="md:col-span-2"><FieldLabel>Note (optional)</FieldLabel><GlassInput placeholder="Broker / folio / units — kept only on this phone" value={invNote} onValueChange={setInvNote} clearLabel="Clear note" className="w-full" /></div>
        </div>
        <div className="mt-4">
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="Investment added" errorLabel="Check the investment" resetAfter={1800}
            onAction={async () => {
              const invested = parseAmount(invInvested); const current = invCurrent.trim() ? parseAmount(invCurrent) : invested
              if (!invName.trim()) throw new Error('Name the investment.')
              if (!Number.isFinite(invested) || invested < 0) throw new Error('Enter an invested amount of ₹0 or more.')
              if (!Number.isFinite(current) || current < 0) throw new Error('Enter a current value of ₹0 or more.')
              setData((d) => ({ ...d, investments: [...d.investments, { id: uid('inv'), name: invName.trim(), kind: invKind as Investment['kind'], invested, currentValue: current, note: invNote.trim(), updatedAt: todayISO() }] }))
              setInvName(''); setInvInvested(''); setInvCurrent(''); setInvNote(''); setInvError(''); await buzz()
            }}
            onActionError={(e) => setInvError(e instanceof Error ? e.message : 'Could not add that investment.')}>Add investment</GlassActionButton>
        </div>
        {invError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{invError}</p> : null}
      </GlassCard>

      <section>
        <SectionTitle title="Holdings" />
        <div className="grid gap-4 md:grid-cols-2">
          {data.investments.map((i) => {
            const pnl = i.currentValue - i.invested; const pct = i.invested > 0 ? (pnl / i.invested) * 100 : 0
            const share = investmentTotals.current > 0 ? (i.currentValue / investmentTotals.current) * 100 : 0
            return (
              <article key={i.id} className="frost-panel rounded-[1.6rem] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div><h3 className="font-semibold">{i.name}</h3><p className="text-sm text-neutral-500 capitalize dark:text-neutral-400">{i.kind.replace('-', ' ')} · updated {prettyDate(i.updatedAt)}</p></div>
                  <GlassDropdownMenu>
                    <GlassDropdownMenuTrigger aria-label={`Actions for ${i.name}`} className="grid size-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><span className="pointer-events-none flex">{I.dots}</span></GlassDropdownMenuTrigger>
                    <GlassDropdownMenuContent align="end"><GlassDropdownMenuItem destructive onSelect={() => setData((d) => ({ ...d, investments: d.investments.filter((x) => x.id !== i.id) }))}>Delete record</GlassDropdownMenuItem></GlassDropdownMenuContent>
                  </GlassDropdownMenu>
                </div>
                <p className="mt-3 text-xl font-semibold tabular-nums">{money(i.currentValue)} <span className={`text-sm font-medium ${pnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{pnl >= 0 ? '+' : ''}{money(pnl)} ({pct.toFixed(1)}%)</span></p>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">Invested {money(i.invested)}{i.note ? ` · ${i.note}` : ''}</p>
                <div className="mt-3"><Progress value={share} tone="bg-violet-500" /></div>
                <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">{share.toFixed(1)}% of portfolio</p>
              </article>
            )
          })}
          {!data.investments.length ? <Empty title="No investments recorded" body="Add a manual record above with the current value from your broker app." /> : null}
        </div>
      </section>
    </div>
  )

  const analyticsBuckets = useMemo(() => {
    const out: { key: string; label: string; income: number; expense: number }[] = []
    const agg = (key: string, label: string, test: (t: Transaction) => boolean) => {
      let income = 0, expense = 0
      for (const t of data.transactions) { if (!test(t)) continue; if (t.type === 'income') income += t.amount; else if (t.type === 'expense') expense += t.amount }
      out.push({ key, label, income, expense })
    }
    const now = new Date()
    if (analyticsPeriod === 'monthly') {
      for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; agg(k, new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(d), (t) => monthKey(t.date) === k) }
    } else if (analyticsPeriod === 'yearly') {
      for (let i = 4; i >= 0; i--) { const y = now.getFullYear() - i; agg(String(y), String(y), (t) => new Date(t.date).getFullYear() === y) }
    } else if (analyticsPeriod === 'weekly') {
      for (let i = 7; i >= 0; i--) { const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(now.getDate() - i * 7); const end = start.getTime() + 7 * 86400000; agg(start.toISOString(), new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(start), (t) => { const x = new Date(t.date).getTime(); return x >= start.getTime() && x < end }) }
    } else {
      for (let i = 13; i >= 0; i--) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(now.getDate() - i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; agg(k, new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(d), (t) => t.date.slice(0, 10) === k) }
    }
    return out
  }, [data.transactions, analyticsPeriod])

  const analyticsScreen = (() => {
    const max = Math.max(1, ...analyticsBuckets.flatMap((b) => [b.income, b.expense]))
    const selected = analyticsBuckets.find((b) => b.key === selectedBucket) ?? analyticsBuckets[analyticsBuckets.length - 1]
    const byCat = new Map<string, number>()
    for (const t of data.transactions) if (t.type === 'expense') byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
    const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]); const totalExp = cats.reduce((s, [, v]) => s + v, 0)
    const savingsTrend = analyticsBuckets.map((b) => ({ label: b.label, value: b.income - b.expense }))
    const trendMax = Math.max(1, ...savingsTrend.flatMap((b) => [Math.abs(b.value)]))
    return (
      <div className="lgf-rise space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div><h1 className="text-3xl font-semibold tracking-tight">Analytics</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Income vs expenses and cash-flow. Tap a bar for its numbers.</p></div>
          <GlassButtonGroup aria-label="Analytics period" size="md">
            {(['daily', 'weekly', 'monthly', 'yearly'] as AnalyticsPeriod[]).map((p) => (
              <GlassButtonGroupItem key={p} aria-pressed={analyticsPeriod === p} className={analyticsPeriod === p ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => { setAnalyticsPeriod(p); setSelectedBucket(null) }}>{p[0].toUpperCase() + p.slice(1)}</GlassButtonGroupItem>
            ))}
          </GlassButtonGroup>
        </header>

        <GlassCard className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-emerald-500" />Income</span>
            <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-rose-500" />Expenses</span>
            {selected ? <span className="ml-auto font-medium tabular-nums">{selected.label}: in {money(selected.income)} · out {money(selected.expense)} · net {money(selected.income - selected.expense)}</span> : null}
          </div>
          <div className="mt-6 flex h-52 items-end gap-2 overflow-x-auto pb-1 sm:gap-3" role="list">
            {analyticsBuckets.map((b) => (
              <button key={b.key} type="button" role="listitem" aria-label={`${b.label}, income ${formatINR(b.income)}, expenses ${formatINR(b.expense)}`} onClick={() => setSelectedBucket(b.key)} className={`group flex min-w-9 flex-1 flex-col items-center gap-2 rounded-2xl px-1 pt-2 pb-1 transition ${selected?.key === b.key ? 'bg-black/[.04] dark:bg-white/[.08]' : ''}`}>
                <span className="flex h-36 items-end gap-1">
                  <span className="w-3 rounded-t-md bg-emerald-500 transition-all group-hover:opacity-80 sm:w-4" style={{ height: `${Math.max(b.income ? 4 : 0, (b.income / max) * 100)}%` }} />
                  <span className="w-3 rounded-t-md bg-rose-500 transition-all group-hover:opacity-80 sm:w-4" style={{ height: `${Math.max(b.expense ? 4 : 0, (b.expense / max) * 100)}%` }} />
                </span>
                <span className="max-w-full truncate text-[11px] text-neutral-500 dark:text-neutral-400">{b.label}</span>
              </button>
            ))}
          </div>
        </GlassCard>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="frost-panel rounded-[1.6rem] p-5">
            <SectionTitle title="Category breakdown" sub="All expenses" />
            {cats.length ? cats.map(([c, v], idx) => <div key={c} className="mb-3.5 last:mb-0"><div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{idx + 1}. {c}</span><span className="tabular-nums text-neutral-500">{money(v)} · {totalExp ? Math.round((v / totalExp) * 100) : 0}%</span></div><Progress value={totalExp ? (v / totalExp) * 100 : 0} tone="bg-[#3291ff]" /></div>) : <p className="text-sm text-neutral-500">No expenses yet.</p>}
          </section>
          <section className="frost-panel rounded-[1.6rem] p-5">
            <SectionTitle title="Savings trend" sub="Income minus expenses per period" />
            <div className="space-y-2.5">
              {savingsTrend.map((b) => { const pct = (Math.abs(b.value) / trendMax) * 100; return (
                <div key={b.label + b.value} className="flex items-center gap-3 text-sm"><span className="w-16 shrink-0 text-neutral-500 dark:text-neutral-400">{b.label}</span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15"><div className={`h-full rounded-full ${b.value >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${pct}%` }} /></div><span className="w-24 shrink-0 text-right font-medium tabular-nums">{money(b.value)}</span></div>
              ) })}
            </div>
            <div className="mt-5 border-t border-black/5 pt-4 dark:border-white/10">
              <h3 className="mb-2 text-sm font-semibold">Account-wise cash-flow</h3>
              {data.accounts.map((a) => {
                let inc = 0, exp = 0
                for (const t of data.transactions) { if (t.accountId === a.id && t.type === 'income') inc += t.amount; if (t.accountId === a.id && t.type === 'expense') exp += t.amount }
                return <div key={a.id} className="flex justify-between py-1.5 text-sm"><span>{a.name}</span><span className="tabular-nums text-neutral-500">in {money(inc)} · out {money(exp)} · <span className="font-medium text-neutral-800 dark:text-neutral-100">{money(inc - exp)}</span></span></div>
              })}
            </div>
          </section>
        </div>
      </div>
    )
  })()

  const [editingAccountId, setEditingAccountId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')

  const accountsScreen = (
    <div className="lgf-rise space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-semibold tracking-tight">Accounts & wallets</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Bank, cash, UPI, savings and custom accounts. Transfers never count as income or expenses.</p></div>
        <GlassMenu>
          <GlassMenuTrigger className="h-11 rounded-full px-5 font-medium">Manage</GlassMenuTrigger>
          <GlassMenuContent align="end" className="min-w-60">
            <GlassMenuGroup>
              <GlassMenuLabel>View</GlassMenuLabel>
              <GlassMenuCheckboxItem value="hide-balances" checked={hide} onCheckedChange={(v) => patchSettings({ hideBalances: v })}>Hide balances</GlassMenuCheckboxItem>
            </GlassMenuGroup>
            <GlassMenuSeparator />
            <GlassMenuGroup>
              <GlassMenuLabel>Theme</GlassMenuLabel>
              <GlassMenuRadioGroup value={data.settings.theme} onValueChange={(v) => patchSettings({ theme: v as ThemeMode })}>
                <GlassMenuRadioItem value="system">System</GlassMenuRadioItem>
                <GlassMenuRadioItem value="light">Light</GlassMenuRadioItem>
                <GlassMenuRadioItem value="dark">Dark</GlassMenuRadioItem>
              </GlassMenuRadioGroup>
            </GlassMenuGroup>
            <GlassMenuSeparator />
            <GlassMenuSub>
              <GlassMenuSubTrigger>Export backup</GlassMenuSubTrigger>
              <GlassMenuSubContent>
                <GlassMenuItem onSelect={exportJSON}>JSON backup</GlassMenuItem>
                <GlassMenuItem onSelect={exportCSV}>Transactions CSV</GlassMenuItem>
              </GlassMenuSubContent>
            </GlassMenuSub>
          </GlassMenuContent>
        </GlassMenu>
      </header>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.accounts.map((a) => {
          const bal = accountBalance(a, data.transactions)
          const editing = editingAccountId === a.id
          return (
            <GlassCard key={a.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {editing ? (
                    <div className="space-y-2">
                      <GlassInput aria-label={`Rename ${a.name}`} value={renameDraft} onValueChange={setRenameDraft} clearLabel="Clear new name" className="w-full" />
                      <div className="flex gap-2">
                        <GlassButton size="sm" material="tinted" className="bg-[#007AFF] text-white" onClick={() => { const name = renameDraft.trim(); if (!name) { setToast('Enter a name first.'); return } setData((d) => ({ ...d, accounts: d.accounts.map((x) => x.id === a.id ? { ...x, name } : x) })); setEditingAccountId(null); setToast('Account renamed.') }}>Save name</GlassButton>
                        <GlassButton size="sm" onClick={() => setEditingAccountId(null)}>Cancel</GlassButton>
                      </div>
                    </div>
                  ) : <h3 className="truncate font-semibold">{a.name}</h3>}
                  <p className="text-sm text-neutral-500 capitalize dark:text-neutral-400">{ACCOUNT_TYPES.find((x) => x.value === a.type)?.label ?? a.type}</p>
                </div>
                <GlassMenu>
                  <GlassMenuTrigger aria-label={`Manage account ${a.name}`} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"><span className="pointer-events-none flex">{I.dots}</span></GlassMenuTrigger>
                  <GlassMenuContent align="end">
                    <GlassMenuItem onSelect={() => { setRenameDraft(a.name); setEditingAccountId(a.id) }}>Rename account</GlassMenuItem>
                    <GlassMenuItem onSelect={() => openNewTx('transfer', { accountId: a.id })}>Transfer money</GlassMenuItem>
                    <GlassMenuSeparator />
                    <GlassMenuItem destructive onSelect={() => {
                      if (data.accounts.length <= 1) { setToast('Keep at least one account.'); return }
                      if (data.transactions.some((t) => t.accountId === a.id || t.toAccountId === a.id)) { setToast('This account has transactions. Delete or move them first.'); return }
                      setData((d) => ({ ...d, accounts: d.accounts.filter((x) => x.id !== a.id) })); setToast(`${a.name} deleted.`)
                    }}>Delete account</GlassMenuItem>
                  </GlassMenuContent>
                </GlassMenu>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{money(bal)}</p>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 tabular-nums">Opening balance {money(a.initialBalance)}</p>
              <GlassButton size="sm" className="mt-4" onClick={() => openNewTx('transfer', { accountId: a.id })}>Transfer from here</GlassButton>
            </GlassCard>
          )
        })}
      </div>

      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="Add an account" />
        <div className="grid gap-3 md:grid-cols-3">
          <div><FieldLabel>Account name</FieldLabel><GlassInput size="lg" placeholder="SBI savings" value={accountNameInput} onValueChange={setAccountNameInput} clearLabel="Clear account name" className="w-full" /></div>
          <GlassSelect label="Account type" value={accountTypeInput} onValueChange={(v) => setAccountTypeInput(v ?? 'bank')} options={ACCOUNT_TYPES} className="w-full" />
          <div><FieldLabel>Opening balance (₹)</FieldLabel><GlassInput size="lg" inputMode="decimal" placeholder="0" value={accountInitial} onValueChange={setAccountInitial} clearLabel="Clear opening balance" className="w-full" /></div>
        </div>
        <div className="mt-4">
          <GlassActionButton size="lg" material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="Account added" errorLabel="Check the account" resetAfter={1800}
            onAction={async () => {
              const initial = accountInitial.trim() ? parseAmount(accountInitial) : 0
              if (!accountNameInput.trim()) throw new Error('Name the account.')
              if (!Number.isFinite(initial)) throw new Error('Opening balance must be a number.')
              setData((d) => ({ ...d, accounts: [...d.accounts, { id: uid('acc'), name: accountNameInput.trim(), type: accountTypeInput as Account['type'], initialBalance: initial }] }))
              setAccountNameInput(''); setAccountInitial(''); setAccountError(''); await buzz()
            }}
            onActionError={(e) => setAccountError(e instanceof Error ? e.message : 'Could not add that account.')}>Add account</GlassActionButton>
        </div>
        {accountError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{accountError}</p> : null}
      </GlassCard>
    </div>
  )

  const moreOverview = (
    <div className="lgf-rise space-y-6">
      <header><h1 className="text-3xl font-semibold tracking-tight">More</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Accounts, goals, bills, portfolio, search, settings and backup.</p></header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { page: 'accounts' as MorePage, icon: I.wallet, title: 'Accounts & wallets', body: `${data.accounts.length} accounts · ${money(sum.balance)} total` },
          { page: 'goals' as MorePage, icon: I.target, title: 'Savings goals', body: data.goals.length ? `${data.goals.length} goal${data.goals.length === 1 ? '' : 's'} tracked` : 'Set a target and fund it' },
          { page: 'bills' as MorePage, icon: I.receipt, title: 'Bills & payments', body: upcomingBills.length ? `${upcomingBills.length} upcoming · ${money(upcomingBills.reduce((s, b) => s + b.amount, 0))}` : 'Nothing outstanding' },
          { page: 'investments' as MorePage, icon: I.trend, title: 'Investment portfolio', body: data.investments.length ? `${money(investmentTotals.current)} manual value` : 'Manual stock, fund, ETF & gold records' },
          { page: 'search' as MorePage, icon: I.search, title: 'Global search', body: 'Transactions, accounts, categories, goals and bills' },
          { page: 'settings' as MorePage, icon: I.settings, title: 'Settings & security', body: 'Theme, notifications, PIN lock and categories' },
          { page: 'backup' as MorePage, icon: I.download, title: 'Backup & restore', body: 'JSON backup, CSV export and restore' },
        ].map((item) => (
          <button key={item.page} type="button" onClick={() => setMorePage(item.page)} className="frost-panel group rounded-[1.6rem] p-5 text-left transition hover:-translate-y-0.5">
            <span className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-[#3291ff]/15 text-[#007AFF] dark:text-[#7cb0ff]">{item.icon}</span>
            <span className="block font-semibold">{item.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">{item.body}</span>
          </button>
        ))}
      </div>
      <GlassCard className="p-5 sm:p-6">
        <SectionTitle title="This month at a glance" />
        <div className="grid gap-3 text-center sm:grid-cols-4">
          <div><p className="text-2xl font-semibold tabular-nums">{money(monthSum.income)}</p><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">Income</p></div>
          <div><p className="text-2xl font-semibold tabular-nums">{money(monthSum.expense)}</p><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">Expenses</p></div>
          <div><p className="text-2xl font-semibold tabular-nums">{money(monthSum.savings)}</p><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">Net savings</p></div>
          <div><p className="text-2xl font-semibold tabular-nums">{data.transactions.length}</p><p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">Transactions</p></div>
        </div>
      </GlassCard>
    </div>
  )

  const searchScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Search</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">One glass field across transactions, accounts, categories, goals, bills and investments. Choosing a transaction opens it for editing.</p></header>
      <GlassSearch label="Global finance search" placeholder="Try salary, UPI, rent…" layers={searchLayers} onAction={handleSearchAction} empty={<p className="px-4 py-3 text-sm text-neutral-500">Nothing matches that yet.</p>} className="w-full" />
      <section>
        <SectionTitle title="Latest transactions" />
        <div className="space-y-2.5">{sortedTx.slice(0, 6).map(txRow)}{!sortedTx.length ? <Empty title="Nothing to search yet" body="Add a transaction and it becomes searchable here immediately." /> : null}</div>
      </section>
    </div>
  )

  const settingsScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Settings</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Preferences stay on this device. Nothing syncs anywhere.</p></header>

      <section className="frost-panel rounded-[1.6rem] p-5">
        <SectionTitle title="Appearance" sub="System follows your phone." />
        <GlassButtonGroup aria-label="Theme" size="md">
          {(['system', 'light', 'dark'] as ThemeMode[]).map((t) => (
            <GlassButtonGroupItem key={t} aria-pressed={data.settings.theme === t} className={data.settings.theme === t ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => patchSettings({ theme: t })}>{t[0].toUpperCase() + t.slice(1)}</GlassButtonGroupItem>
          ))}
        </GlassButtonGroup>
      </section>

      <section className="frost-panel space-y-4 rounded-[1.6rem] p-5">
        <SectionTitle title="Notifications & privacy" />
        <Switch label="Notifications" description="Allow bill reminders on Android" checked={data.settings.notifications} theme={glassTheme}
          onChange={async (v) => {
            patchSettings({ notifications: v })
            if (v && Capacitor.isNativePlatform()) { try { await LocalNotifications.requestPermissions() } catch { /* permission prompt is best-effort */ } }
            if (v) { for (const b of data.bills.filter((x) => !x.paid)) await scheduleBillReminder(b, data.settings.billReminders) }
            setToast(v ? 'Notifications on. Upcoming bills will remind you at 9:00 AM.' : 'Notifications off.')
          }} />
        <Switch label="Bill reminders" description="Remind me on each bill's due date" checked={data.settings.billReminders} onChange={(v) => patchSettings({ billReminders: v })} theme={glassTheme} />
        <Switch label="Hide balances" description="Mask every amount with dots" checked={hide} onChange={(v) => patchSettings({ hideBalances: v })} theme={glassTheme} />
      </section>

      <section className="frost-panel rounded-[1.6rem] p-5">
        <SectionTitle title="App lock" sub="PIN lock works offline on this device. It is a convenience lock for the app screen, kept in local storage — not bank-grade encryption." />
        <div className="flex items-center gap-3">
          <Checkbox label="Biometric unlock" description="Not available in this WebView build — use the PIN lock below" checked={false} disabled theme={glassTheme} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><FieldLabel>{data.settings.pin ? 'Current PIN' : 'Current PIN (none set)'}</FieldLabel><GlassInput type="password" inputMode="numeric" size="lg" placeholder="••••" value={currentPinInput} onValueChange={setCurrentPinInput} clearLabel="Clear current PIN" className="w-full" /></div>
          <div><FieldLabel>New PIN</FieldLabel><GlassInput type="password" inputMode="numeric" size="lg" placeholder="4–12 digits" value={newPinInput} onValueChange={setNewPinInput} clearLabel="Clear new PIN" className="w-full" /></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <GlassActionButton material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" pendingLabel="Saving" successLabel="PIN saved" errorLabel="Check the PIN" resetAfter={1800}
            onAction={async () => {
              if (data.settings.pin && currentPinInput !== data.settings.pin) throw new Error('Enter your current PIN first.')
              if (!/^\d{4,12}$/.test(newPinInput)) throw new Error('Use a PIN of 4–12 digits.')
              patchSettings({ pin: newPinInput }); setCurrentPinInput(''); setNewPinInput(''); setPinError(''); setUnlocked(true); await buzz()
            }}
            onActionError={(e) => setPinError(e instanceof Error ? e.message : 'Could not save that PIN.')}>Set PIN lock</GlassActionButton>
          {data.settings.pin ? <GlassButton onClick={() => {
            if (currentPinInput !== data.settings.pin) { setPinError('Enter your current PIN to remove the lock.'); return }
            patchSettings({ pin: '' }); setCurrentPinInput(''); setNewPinInput(''); setPinError(''); setUnlocked(true); setToast('PIN lock removed.')
          }}>Remove PIN</GlassButton> : null}
        </div>
        {pinError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{pinError}</p> : null}
      </section>

      <section className="frost-panel rounded-[1.6rem] p-5">
        <SectionTitle title="Custom categories" sub="Available for both income and expenses." />
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-52 flex-1"><FieldLabel>New category</FieldLabel><GlassInput size="lg" placeholder="e.g. Books" value={newCategory} onValueChange={setNewCategory} clearLabel="Clear category" className="w-full" /></div>
          <GlassActionButton size="lg" pendingLabel="Adding" successLabel="Added" errorLabel="Check category" resetAfter={1500}
            onAction={async () => {
              const c = newCategory.trim()
              if (!c) throw new Error('Type a category name.')
              if (categoryOptions(data, 'expense').includes(c) || categoryOptions(data, 'income').includes(c)) throw new Error('That category already exists.')
              setData((d) => ({ ...d, customCategories: [...d.customCategories, c] })); setNewCategory(''); await buzz()
            }}>Add category</GlassActionButton>
        </div>
        {data.customCategories.length ? <div className="mt-4 flex flex-wrap gap-2">{data.customCategories.map((c) => (
          <span key={c} className="inline-flex items-center gap-2 rounded-full bg-black/[.05] py-1.5 pr-2 pl-4 text-sm font-medium dark:bg-white/10">{c}<button type="button" aria-label={`Delete category ${c}`} className="grid size-6 place-items-center rounded-full hover:bg-black/10 dark:hover:bg-white/15" onClick={() => setData((d) => ({ ...d, customCategories: d.customCategories.filter((x) => x !== c) }))}>×</button></span>
        ))}</div> : <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">No custom categories yet.</p>}
      </section>
    </div>
  )

  const backupScreen = (
    <div className="lgf-rise space-y-5">
      <header><h1 className="text-3xl font-semibold tracking-tight">Backup & restore</h1><p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Your data lives only in this app's storage. Export before clearing app data or switching phones.</p></header>
      <div className="grid gap-4 md:grid-cols-2">
        <GlassCard className="p-5">
          <SectionTitle title="JSON backup" sub="Full restore file — accounts, transactions, budgets, goals, bills and portfolio. Your PIN is never included." />
          <GlassButton material="tinted" className="bg-[#007AFF] text-white dark:bg-[#0A84FF]" onClick={exportJSON}>{I.download}<span className="ml-1.5">Download backup</span></GlassButton>
        </GlassCard>
        <GlassCard className="p-5">
          <SectionTitle title="Transactions CSV" sub="For spreadsheets. Transfers are listed as transfers." />
          <GlassButton onClick={exportCSV}>{I.download}<span className="ml-1.5">Download CSV</span></GlassButton>
        </GlassCard>
        <GlassCard className="p-5 md:col-span-2">
          <SectionTitle title="Restore a backup" sub="Replaces everything currently in the app. Invalid files are rejected before anything changes." />
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Choose a JSON backup file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restoreFile(f); e.target.value = '' }} />
          <GlassButton onClick={() => fileRef.current?.click()}>{I.upload}<span className="ml-1.5">Choose backup file…</span></GlassButton>
        </GlassCard>
        <section className="frost-panel rounded-[1.6rem] p-5 md:col-span-2">
          <SectionTitle title="Start over" sub="Deletes every account, transaction and record on this device. Export a backup first." />
          <Checkbox label="I understand this erases the app's data" checked={confirmReset} onChange={setConfirmReset} theme={glassTheme} color="#ff2d55" />
          <div className="mt-3">
            <GlassActionButton className="bg-rose-600 text-white" material="tinted" pendingLabel="Erasing" successLabel="Erased" errorLabel="Tick the box first" resetAfter={1600}
              onAction={async () => {
                if (!confirmReset) throw new Error('Tick the confirmation box first.')
                setData(defaultData()); setConfirmReset(false); setUnlocked(true); goMore('overview'); await buzz()
              }}>Erase all data</GlassActionButton>
          </div>
        </section>
      </div>
      <p className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">Stored on this phone: {data.accounts.length} accounts · {data.transactions.length} transactions · {data.budgets.length} budgets · {data.goals.length} goals · {data.bills.length} bills · {data.investments.length} investments.</p>
    </div>
  )

  const moreScreen = (
    <div>
      {morePage === 'overview' && moreOverview}
      {morePage === 'accounts' && accountsScreen}
      {morePage === 'goals' && goalsScreen}
      {morePage === 'bills' && billsScreen}
      {morePage === 'investments' && investmentsScreen}
      {morePage === 'search' && searchScreen}
      {morePage === 'settings' && settingsScreen}
      {morePage === 'backup' && backupScreen}
      {morePage !== 'overview' ? <div className="mt-6 flex justify-center"><GlassButton onClick={() => setMorePage('overview')}>{I.back}<span className="ml-1.5">Back to More</span></GlassButton></div> : null}
    </div>
  )

  const editor = editorOpen && draft ? (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/35 p-3 backdrop-blur-sm sm:p-6" role="dialog" aria-modal="true" aria-label={draft.id ? 'Edit transaction' : 'Add transaction'}>
      <div className="mx-auto my-4 w-full max-w-2xl lgf-rise">
        <GlassCard className="p-5 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">{draft.id ? 'Edit transaction' : 'Add transaction'}</h2>
              <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Nothing saves until you slide to confirm.</p>
            </div>
            <GlassButton size="sm" aria-label="Close transaction editor" onClick={() => { if (!editorOpen) return; setEditorOpen(false); setDraft(null) }}>Close</GlassButton>
          </div>

          <GlassButtonGroup aria-label="Transaction type" size="lg" className="w-full justify-center">
            <GlassButtonGroupItem aria-pressed={draft.type === 'income'} className={draft.type === 'income' ? 'bg-emerald-500/20 font-semibold text-emerald-700 dark:text-emerald-300' : ''} onClick={() => setDraft({ ...draft, type: 'income', category: 'Salary' })}>Income</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-pressed={draft.type === 'expense'} className={draft.type === 'expense' ? 'bg-rose-500/20 font-semibold text-rose-700 dark:text-rose-300' : ''} onClick={() => setDraft({ ...draft, type: 'expense', category: 'Food & Dining' })}>Expense</GlassButtonGroupItem>
            <GlassButtonGroupItem aria-pressed={draft.type === 'transfer'} className={draft.type === 'transfer' ? 'bg-black/10 font-semibold dark:bg-white/20' : ''} onClick={() => setDraft({ ...draft, type: 'transfer', category: 'Transfer' })}>Transfer</GlassButtonGroupItem>
          </GlassButtonGroup>

          <div className="mt-5 space-y-4">
            <div>
              <FieldLabel>Amount (₹)</FieldLabel>
              <GlassInput size="lg" inputMode="decimal" autoComplete="off" placeholder="0" start="₹" value={draft.amount} onValueChange={(v) => setDraft({ ...draft, amount: v })} clearLabel="Clear amount" className="w-full" />
            </div>
            <div>
              <FieldLabel>Title</FieldLabel>
              <GlassInput size="lg" placeholder={draft.type === 'income' ? 'Salary received' : draft.type === 'transfer' ? 'Move to savings' : 'Groceries'} value={draft.title} onValueChange={(v) => setDraft({ ...draft, title: v })} clearLabel="Clear title" className="w-full" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {draft.type !== 'transfer' ? (
                <GlassSelect label="Category" value={draft.category} onValueChange={(v) => setDraft({ ...draft, category: v ?? draft.category })} options={categoryOptions(data, draft.type).map((c) => ({ value: c, label: c }))} className="w-full" />
              ) : (
                <div className="rounded-2xl bg-black/[.03] px-4 py-3 dark:bg-white/[.06]"><p className="text-sm font-medium">Category</p><p className="text-sm text-neutral-500 dark:text-neutral-400">Transfer — excluded from income & expenses</p></div>
              )}
              <GlassSelect label={draft.type === 'transfer' ? 'From account' : 'Account'} value={draft.accountId} onValueChange={(v) => setDraft({ ...draft, accountId: v ?? draft.accountId })} options={data.accounts.map((a) => ({ value: a.id, label: a.name }))} className="w-full" />
              {draft.type === 'transfer' ? <GlassSelect label="To account" value={draft.toAccountId} onValueChange={(v) => setDraft({ ...draft, toAccountId: v ?? '' })} options={data.accounts.filter((a) => a.id !== draft.accountId).map((a) => ({ value: a.id, label: a.name }))} className="w-full" /> : null}
              <GlassSelect label="Payment method" value={draft.paymentMethod} onValueChange={(v) => setDraft({ ...draft, paymentMethod: v ?? draft.paymentMethod })} options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))} className="w-full" />
            </div>
            <div>
              <FieldLabel>Date & time</FieldLabel>
              <div className="overflow-x-auto pb-1">
                <GlassDateReel aria-label="Transaction date and time" mode="datetime" intro={false} value={draft.date} minuteStep={1} onValueChange={(v) => { if (v) setDraft({ ...draft, date: String(v) }) }} />
              </div>
              <p className="mt-1 px-1 text-xs text-neutral-500 dark:text-neutral-400">Selected: {prettyDateTime(draft.date)}</p>
            </div>
            <div>
              <FieldLabel>Notes (optional)</FieldLabel>
              <GlassInput placeholder="Anything to remember…" value={draft.note} onValueChange={(v) => setDraft({ ...draft, note: v })} clearLabel="Clear notes" className="w-full" />
            </div>
            {editorError ? <p key={editorError + draft.amount + draft.title} role="alert" className="lgf-rise rounded-2xl bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-300">{editorError}</p> : null}
            <GlassSlideToConfirm
              size="xl"
              className="w-full"
              hint
              resetAfter={0}
              pendingLabel="Saving…"
              successLabel="Saved"
              errorLabel="Check the form, then slide again"
              fillClassName={draft.type === 'income' ? 'bg-emerald-500 text-white' : draft.type === 'expense' ? 'bg-rose-500 text-white' : 'bg-[#007AFF] text-white'}
              onConfirm={saveDraft}
              onConfirmError={(e) => setEditorError(e instanceof Error ? e.message : 'Could not save. Check the form and slide again.')}
            >
              {draft.type === 'income' ? `Slide to save income ${draft.amount ? formatINR(parseAmount(draft.amount) || 0) : ''}` : draft.type === 'expense' ? `Slide to save expense ${draft.amount ? formatINR(parseAmount(draft.amount) || 0) : ''}` : `Slide to transfer ${draft.amount ? formatINR(parseAmount(draft.amount) || 0) : ''}`}
            </GlassSlideToConfirm>
            <p className="text-center text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">Keyboard works too: focus the slider, then hold Enter or press End. The transaction saves only at the end of the slide.</p>
          </div>
        </GlassCard>
      </div>
    </div>
  ) : null

  if (data.settings.pin && !unlocked) {
    return (
      <main className="relative mx-auto flex min-h-dvh w-full max-w-md items-center px-4 py-10">
        <div aria-hidden className="lgf-orb pointer-events-none fixed -top-24 -left-24 size-80 rounded-full bg-[#3291ff]/30 blur-3xl" />
        <div aria-hidden className="lgf-orb pointer-events-none fixed -right-24 -bottom-24 size-80 rounded-full bg-violet-500/25 blur-3xl" />
        <form className="lgf-rise relative w-full" onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (lockPin === data.settings.pin) { setUnlocked(true); setLockError(''); setLockPin(''); void buzz() }
          else { setLockError('Wrong PIN. Try again.'); setLockPin('') }
        }}>
          <GlassCard className="p-7">
            <span className="mb-4 flex size-14 items-center justify-center rounded-[1.2rem] bg-[#3291ff]/15 text-[#007AFF] dark:text-[#7cb0ff]">{I.shield}</span>
            <h1 className="text-2xl font-semibold tracking-tight">Liquid Glass Finance is locked</h1>
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Enter your PIN to open your tracker.</p>
            <div className="mt-5"><FieldLabel>PIN</FieldLabel><GlassInput type="password" inputMode="numeric" size="lg" required placeholder="••••" value={lockPin} onValueChange={setLockPin} clearLabel="Clear PIN" className="w-full" /></div>
            {lockError ? <p role="alert" className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-400">{lockError}</p> : null}
            <GlassButton type="submit" size="lg" material="tinted" className="mt-5 w-full bg-[#007AFF] text-white dark:bg-[#0A84FF]">Unlock</GlassButton>
          </GlassCard>
        </form>
      </main>
    )
  }

  return (
    <div className="relative min-h-dvh text-neutral-900 dark:text-neutral-50">
      <div aria-hidden className="lgf-orb pointer-events-none fixed -top-28 -left-28 size-96 rounded-full bg-[#3291ff]/25 blur-3xl" />
      <div aria-hidden className="lgf-orb pointer-events-none fixed top-1/3 -right-32 size-96 rounded-full bg-violet-500/20 blur-3xl" />
      <div aria-hidden className="lgf-orb pointer-events-none fixed -bottom-32 left-1/3 size-96 rounded-full bg-emerald-400/20 blur-3xl" />

      <main className="lgf-page relative mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-9">
        {screen === 'home' && homeScreen}
        {screen === 'transactions' && transactionsScreen}
        {screen === 'budget' && budgetScreen}
        {screen === 'analytics' && analyticsScreen}
        {screen === 'more' && moreScreen}
        <footer className="mt-10 border-t border-black/5 pt-4 pb-2 text-center text-xs leading-relaxed text-neutral-500 dark:border-white/10 dark:text-neutral-400">
          Liquid Glass Finance 1.0 · offline-first · data stays on this device · glass components by Bilal Gürşen (MIT), see THIRD_PARTY_NOTICE.
        </footer>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] [background:linear-gradient(to_top,rgba(0,0,0,.10),transparent)] dark:[background:linear-gradient(to_top,rgba(0,0,0,.35),transparent)]">
        <nav aria-label="Main navigation" className="pointer-events-auto mx-auto w-full max-w-2xl">
          <GlassTabs
            aria-label="Main navigation"
            value={screen}
            onValueChange={(v) => setScreen(v)}
            options={[
              { value: 'home', label: <span className="hidden min-[480px]:inline">Home</span>, 'aria-label': 'Home', icon: I.home },
              { value: 'transactions', label: <span className="hidden min-[480px]:inline">Transactions</span>, 'aria-label': 'Transactions', icon: I.list },
              { value: 'budget', label: <span className="hidden min-[480px]:inline">Budget</span>, 'aria-label': 'Budget', icon: I.budget },
              { value: 'analytics', label: <span className="hidden min-[480px]:inline">Analytics</span>, 'aria-label': 'Analytics', icon: I.chart },
              { value: 'more', label: <span className="hidden min-[480px]:inline">More</span>, 'aria-label': 'More', icon: I.grid },
            ]}
            className="w-full [&>*]:flex-1"
          />
        </nav>
      </div>

      {toast ? <div role="status" className="fixed inset-x-0 bottom-28 z-[60] flex justify-center px-4"><p className="frost-panel max-w-md rounded-full px-5 py-3 text-center text-sm font-medium shadow-xl lgf-rise">{toast}</p></div> : null}

      {confirmDeleteTx ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Delete transaction">
          <GlassCard className="w-full max-w-md p-6 lgf-rise">
            <h2 className="text-xl font-semibold">Delete this transaction?</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">“{confirmDeleteTx.title}” · {money(confirmDeleteTx.amount)} will be removed and balances recalculated. This cannot be undone.</p>
            <div className="mt-5 flex justify-end gap-2">
              <GlassButton onClick={() => setConfirmDeleteTx(null)}>Keep it</GlassButton>
              <GlassActionButton material="tinted" className="bg-rose-600 text-white" pendingLabel="Deleting" successLabel="Deleted" resetAfter={1200} onAction={async () => { deleteTx(confirmDeleteTx); await wait(200) }}>Delete transaction</GlassActionButton>
            </div>
          </GlassCard>
        </div>
      ) : null}

      {editor}
    </div>
  )
}
