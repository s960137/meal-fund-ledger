export type AccountRow = { id: number; accountName: string; childName: string | null; lowBalanceThreshold: number; isActive: boolean };
export type TransactionRow = { id: number; accountId: number; transactionDate: string; type: "topup" | "deduction" | "adjustment"; amount: number; note: string; source: string; createdBy: string };

export function makeDashboard(accountRows: AccountRow[], transactionRows: TransactionRow[]) {
  const balanceByAccount = new Map<number, number>();
  for (const row of transactionRows) balanceByAccount.set(row.accountId, (balanceByAccount.get(row.accountId) ?? 0) + row.amount);
  const accounts = accountRows.map((account) => {
    const balance = balanceByAccount.get(account.id) ?? 0;
    return { ...account, balance, isLowBalance: balance < account.lowBalanceThreshold };
  });
  return { accounts, transactions: transactionRows, totalBalance: accounts.reduce((sum, account) => sum + account.balance, 0), lowBalanceCount: accounts.filter((account) => account.isLowBalance).length };
}
