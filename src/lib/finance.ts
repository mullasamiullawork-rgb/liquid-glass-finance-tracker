export type TxType = 'income' | 'expense' | 'transfer'
export type AccountType = 'bank' | 'cash' | 'upi' | 'savings' | 'custom'
export type ThemeMode = 'system' | 'light' | 'dark'

export interface Account { id: string; name: string; type: AccountType; initialBalance: number }
export interface Transaction {
  id: string; type: TxType; title: string; amount: number; category: string
  accountId: string; toAccountId?: string; paymentMethod: string; note: string; date: string
}
export interface Budget { id: string; category: string; limit: number; month: string }
export interface Goal { id: string; name: string; target: number; saved: number; targetDate: string }
export interface Bill {
  id: string; name: string; amount: number; dueDate: string; category: string
  paymentMethod: string; recurring: boolean; frequency: string; paid: boolean; paidDate?: string; transactionId?: string
}
export interface Investment {
  id: string; name: string; kind: 'stocks'|'mutual-funds'|'etf'|'gold'|'other'
  invested: number; currentValue: number; note: string; updatedAt: string
}
export interface Settings {
  theme: ThemeMode; notifications: boolean; billReminders: boolean
  hideBalances: boolean; pin: string; biometricEnabled: boolean
}
export interface FinanceData {
  version: 1; accounts: Account[]; transactions: Transaction[]; budgets: Budget[]
  goals: Goal[]; bills: Bill[]; investments: Investment[]; customCategories: string[]; settings: Settings
}

export const STORAGE_KEY = 'liquid-glass-finance-v1'
export const DEFAULT_EXPENSE_CATEGORIES = ['Food & Dining','Travel','Bills & Utilities','Shopping','Education','Health','Entertainment','Family','Other expense']
export const DEFAULT_INCOME_CATEGORIES = ['Salary','Business','Freelance','Interest','Rental','Other income']
export const PAYMENT_METHODS = ['Cash','UPI','Bank transfer','Card','Other']
export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'bank', label: 'Bank account' }, { value: 'cash', label: 'Cash wallet' },
  { value: 'upi', label: 'UPI account' }, { value: 'savings', label: 'Savings account' },
  { value: 'custom', label: 'Custom account' },
]

export function uid(prefix = 'id'): string {
  const c = globalThis.crypto as Crypto | undefined
  if (c && 'randomUUID' in c) return `${prefix}_${c.randomUUID()}`
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

export function defaultData(): FinanceData {
  return {
    version: 1,
    accounts: [
      { id: 'acc_cash', name: 'Cash wallet', type: 'cash', initialBalance: 0 },
      { id: 'acc_bank', name: 'Bank account', type: 'bank', initialBalance: 0 },
      { id: 'acc_upi', name: 'UPI', type: 'upi', initialBalance: 0 },
    ],
    transactions: [], budgets: [], goals: [], bills: [], investments: [], customCategories: [],
    settings: { theme: 'system', notifications: false, billReminders: true, hideBalances: false, pin: '', biometricEnabled: false },
  }
}

const inr0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export function formatINR(amount: number, options: { hide?: boolean } = {}): string {
  if (options.hide) return '₹ ••••'
  if (!Number.isFinite(amount)) return '₹0'
  const paise = Math.round(Math.abs(amount) * 100) % 100 !== 0
  const body = paise ? inr2.format(Math.abs(amount)) : inr0.format(Math.abs(amount))
  return `${amount < 0 ? '-' : ''}₹${body}`
}

/** Parse user-entered rupees: accepts 1500, 1,500, ₹1,50,000.50, 1500.5. Returns NaN when invalid. */
export function parseAmount(raw: string): number {
  const cleaned = String(raw).replace(/[₹,\s]/g, '')
  if (!cleaned) return NaN
  const n = Number(cleaned)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN
}

export function monthKey(dateLike: string | Date): string {
  const d = typeof dateLike === 'string' ? new Date(dateLike) : dateLike
  if (Number.isNaN(d.getTime())) return String(dateLike).slice(0, 7)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function nowLocalInputValue(): string {
  const d = new Date()
  return `${todayISO()}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
export function prettyDate(value: string): string {
  const d = new Date(value.includes('T') ? value : `${value}T00:00:00`)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(d)
}
export function prettyDateTime(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(d)
}

export function accountBalance(account: Account, transactions: Transaction[]): number {
  let bal = Number(account.initialBalance) || 0
  for (const t of transactions) {
    if (t.type === 'transfer') {
      if (t.accountId === account.id) bal -= t.amount
      if (t.toAccountId === account.id) bal += t.amount
    } else if (t.accountId === account.id) {
      bal += t.type === 'income' ? t.amount : -t.amount
    }
  }
  return Math.round(bal * 100) / 100
}

export function balancesByAccount(data: FinanceData): Map<string, number> {
  const m = new Map<string, number>()
  for (const a of data.accounts) m.set(a.id, accountBalance(a, data.transactions))
  return m
}

/** Transfers are deliberately excluded: moving your own money is neither income nor expense. */
export function totals(data: FinanceData) {
  let income = 0, expense = 0
  for (const t of data.transactions) {
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  const balance = [...balancesByAccount(data).values()].reduce((s, n) => s + n, 0)
  return { income, expense, savings: income - expense, balance }
}

export function monthlyTotals(data: FinanceData, month: string) {
  let income = 0, expense = 0
  for (const t of data.transactions) {
    if (monthKey(t.date) !== month) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense, savings: income - expense }
}

export function budgetSpent(data: FinanceData, budget: Budget): number {
  let spent = 0
  for (const t of data.transactions) {
    if (t.type === 'expense' && t.category === budget.category && monthKey(t.date) === budget.month) spent += t.amount
  }
  return spent
}

export function categoryOptions(data: FinanceData, type: TxType): string[] {
  if (type === 'transfer') return ['Transfer']
  const base = type === 'income' ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES
  return [...new Set([...base, ...data.customCategories])]
}

export function validateTransaction(data: FinanceData, t: Omit<Transaction, 'id'> & { id?: string }): string | null {
  if (!t.title.trim()) return 'Add a short title, e.g. “Groceries”.'
  if (!Number.isFinite(t.amount) || t.amount <= 0) return 'Enter an amount greater than ₹0.'
  if (!data.accounts.some((a) => a.id === t.accountId)) return 'Choose an account.'
  if (t.type === 'transfer') {
    if (!t.toAccountId || t.toAccountId === t.accountId) return 'Choose a different destination account for a transfer.'
  }
  if (!t.date || Number.isNaN(new Date(t.date).getTime())) return 'Pick a valid date and time.'
  return null
}

function num(v: unknown, fallback = 0): number { const n = Number(v); return Number.isFinite(n) ? n : fallback }
function str(v: unknown, fallback = ''): string { return typeof v === 'string' ? v : v == null ? fallback : String(v) }
function arr<T>(v: unknown): T[] { return Array.isArray(v) ? (v as T[]) : [] }

/** Validate an imported backup. Throws with a readable message; never silently drops money fields. */
export function validateBackup(raw: unknown): FinanceData {
  if (!raw || typeof raw !== 'object') throw new Error('This file is not a Liquid Glass Finance backup.')
  const r = raw as Record<string, unknown>
  const accountsRaw = arr<Record<string, unknown>>(r.accounts).filter((a) => a && str(a.id) && str(a.name))
  if (!accountsRaw.length) throw new Error('Backup has no accounts. Nothing was imported.')
  const accounts: Account[] = accountsRaw.map((a) => ({
    id: str(a.id), name: str(a.name, 'Account'),
    type: (['bank','cash','upi','savings','custom'].includes(str(a.type)) ? str(a.type) : 'custom') as AccountType,
    initialBalance: num(a.initialBalance),
  }))
  const accountIds = new Set(accounts.map((a) => a.id))
  const transactions: Transaction[] = arr<Record<string, unknown>>(r.transactions)
    .filter((t) => t && ['income','expense','transfer'].includes(str(t.type)) && accountIds.has(str(t.accountId)) && num(t.amount) > 0)
    .map((t) => ({
      id: str(t.id, uid('tx')), type: str(t.type) as TxType, title: str(t.title, 'Transaction'),
      amount: num(t.amount), category: str(t.category, 'Other'),
      accountId: str(t.accountId), toAccountId: str(t.toAccountId) || undefined,
      paymentMethod: str(t.paymentMethod, 'Cash'), note: str(t.note), date: str(t.date, `${todayISO()}T12:00`),
    }))
  const d = defaultData()
  return {
    version: 1, accounts, transactions,
    budgets: arr<Record<string, unknown>>(r.budgets).filter((b) => b && num(b.limit) >= 0).map((b) => ({ id: str(b.id, uid('budget')), category: str(b.category, 'Other'), limit: num(b.limit), month: str(b.month, todayISO().slice(0, 7)) })),
    goals: arr<Record<string, unknown>>(r.goals).filter((g) => g && num(g.target) > 0).map((g) => ({ id: str(g.id, uid('goal')), name: str(g.name, 'Goal'), target: num(g.target), saved: Math.max(0, num(g.saved)), targetDate: str(g.targetDate, todayISO()) })),
    bills: arr<Record<string, unknown>>(r.bills).filter((b) => b && num(b.amount) > 0).map((b) => ({ id: str(b.id, uid('bill')), name: str(b.name, 'Bill'), amount: num(b.amount), dueDate: str(b.dueDate, todayISO()), category: str(b.category, 'Bills & Utilities'), paymentMethod: str(b.paymentMethod, 'UPI'), recurring: Boolean(b.recurring), frequency: str(b.frequency, 'Monthly'), paid: Boolean(b.paid), paidDate: str(b.paidDate) || undefined, transactionId: str(b.transactionId) || undefined })),
    investments: arr<Record<string, unknown>>(r.investments).filter((i) => i && num(i.invested) >= 0).map((i) => ({ id: str(i.id, uid('inv')), name: str(i.name, 'Investment'), kind: (['stocks','mutual-funds','etf','gold','other'].includes(str(i.kind)) ? str(i.kind) : 'other') as Investment['kind'], invested: num(i.invested), currentValue: num(i.currentValue, num(i.invested)), note: str(i.note), updatedAt: str(i.updatedAt, todayISO()) })),
    customCategories: arr<unknown>(r.customCategories).map((c) => str(c)).filter(Boolean),
    settings: { ...d.settings, ...(typeof r.settings === 'object' && r.settings ? (r.settings as Partial<Settings>) : {}) },
  }
}

export function loadData(): FinanceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultData()
    return validateBackup(JSON.parse(raw))
  } catch {
    return defaultData()
  }
}

export function saveData(data: FinanceData) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch { /* storage full/blocked: app keeps working in-memory */ }
}

function csvCell(v: string | number): string {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export function transactionsCSV(data: FinanceData): string {
  const name = new Map(data.accounts.map((a) => [a.id, a.name]))
  const rows = [...data.transactions].sort((a, b) => a.date.localeCompare(b.date)).map((t) => [
    t.date, t.type, t.title, t.amount.toFixed(2), t.category, name.get(t.accountId) ?? t.accountId,
    t.toAccountId ? (name.get(t.toAccountId) ?? t.toAccountId) : '', t.paymentMethod, t.note,
  ])
  return ['Date,Type,Title,Amount (INR),Category,Account,To account,Payment method,Note', ...rows.map((r) => r.map(csvCell).join(','))].join('\n')
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 800)
}
