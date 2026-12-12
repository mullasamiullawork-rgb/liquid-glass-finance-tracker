import { describe, expect, it } from 'vitest'
import {
  accountBalance, budgetSpent, defaultData, formatINR, monthlyTotals,
  parseAmount, totals, validateBackup, validateTransaction,
} from './finance'

describe('INR formatting and parsing', () => {
  it('formats in Indian grouping', () => {
    expect(formatINR(1500)).toBe('₹1,500')
    expect(formatINR(150000)).toBe('₹1,50,000')
    expect(formatINR(12345678)).toBe('₹1,23,45,678')
    expect(formatINR(-2500)).toBe('-₹2,500')
    expect(formatINR(100)).toBe('₹100')
  })
  it('parses grouped input', () => {
    expect(parseAmount('1,50,000')).toBe(150000)
    expect(parseAmount('₹1,500.50')).toBe(1500.5)
    expect(Number.isNaN(parseAmount('abc'))).toBe(true)
  })
})

describe('balances exclude transfers from income/expense', () => {
  it('computes account balances and totals', () => {
    const d = defaultData()
    d.accounts[0].initialBalance = 1000
    d.transactions = [
      { id: '1', type: 'income', title: 'Salary', amount: 10000, category: 'Salary', accountId: d.accounts[1].id, paymentMethod: 'Bank transfer', note: '', date: '2026-12-01T09:00' },
      { id: '2', type: 'expense', title: 'Food', amount: 2500, category: 'Food & Dining', accountId: d.accounts[1].id, paymentMethod: 'UPI', note: '', date: '2026-12-02T09:00' },
      { id: '3', type: 'transfer', title: 'Move', amount: 3000, category: 'Transfer', accountId: d.accounts[1].id, toAccountId: d.accounts[0].id, paymentMethod: 'Bank transfer', note: '', date: '2026-12-03T09:00' },
    ]
    expect(accountBalance(d.accounts[0], d.transactions)).toBe(4000)
    expect(accountBalance(d.accounts[1], d.transactions)).toBe(4500)
    const t = totals(d)
    expect(t.income).toBe(10000)
    expect(t.expense).toBe(2500)
    expect(t.savings).toBe(7500)
    expect(t.balance).toBe(8500)
    expect(monthlyTotals(d, '2026-12')).toEqual({ income: 10000, expense: 2500, savings: 7500 })
    expect(budgetSpent(d, { id: 'b', category: 'Food & Dining', limit: 5000, month: '2026-12' })).toBe(2500)
  })
})

describe('validation', () => {
  it('rejects bad transactions and same-account transfers', () => {
    const d = defaultData()
    const base = { title: 'x', amount: 100, category: 'Other', accountId: d.accounts[0].id, paymentMethod: 'Cash', note: '', date: '2026-12-01T09:00' }
    expect(validateTransaction(d, { ...base, type: 'expense' })).toBeNull()
    expect(validateTransaction(d, { ...base, type: 'expense', amount: 0 })).toMatch(/amount/i)
    expect(validateTransaction(d, { ...base, type: 'transfer', toAccountId: d.accounts[0].id })).toMatch(/different/i)
  })
  it('validates backups and keeps accounts', () => {
    const d = validateBackup(defaultData())
    expect(d.accounts.length).toBe(3)
    expect(() => validateBackup({ noAccounts: true })).toThrow(/no accounts/i)
  })
})
