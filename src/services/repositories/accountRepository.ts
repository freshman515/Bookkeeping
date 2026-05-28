import type { Account } from '../../types/account'
import { createId } from '../../utils/id'
import { db } from '../db/database'

export interface AccountDraft {
  name: string
  color: string
  balance: number
}

export async function listAccounts(): Promise<Account[]> {
  const accounts = await db.accounts.toArray()
  return accounts.sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function getAccount(id: string): Promise<Account | undefined> {
  return db.accounts.get(id)
}

export async function createAccount(draft: AccountDraft): Promise<Account> {
  const accounts = await db.accounts.toArray()
  const account: Account = {
    id: createId('acc'),
    name: draft.name.trim(),
    color: draft.color,
    balance: draft.balance,
    sortOrder: Math.max(0, ...accounts.map((item) => item.sortOrder)) + 10,
    archived: false,
  }
  await db.accounts.add(account)
  return account
}

export async function updateAccount(id: string, draft: AccountDraft): Promise<Account> {
  const account = await db.accounts.get(id)
  if (!account) throw new Error('账户不存在')

  const nextAccount: Account = {
    ...account,
    name: draft.name.trim(),
    color: draft.color,
    balance: draft.balance,
  }

  await db.transaction('rw', db.accounts, db.transactions, async () => {
    await db.accounts.put(nextAccount)
    const transactions = await db.transactions.where('accountId').equals(id).toArray()
    await Promise.all(
      transactions.map((transaction) =>
        db.transactions.update(transaction.id, {
          accountName: nextAccount.name,
          updatedAt: new Date().toISOString(),
        }),
      ),
    )
  })

  return nextAccount
}

export async function archiveAccount(id: string): Promise<void> {
  await db.accounts.update(id, { archived: true })
}
