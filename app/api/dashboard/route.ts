import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { accounts, transactions } from "../../../db/schema";
import { makeDashboard } from "../../../lib/ledger";

export async function GET() {
  try {
    const db = getDb();
    const [accountRows, transactionRows] = await Promise.all([
      db.select().from(accounts).where(eq(accounts.isActive, true)).orderBy(accounts.accountName),
      db.select().from(transactions).orderBy(desc(transactions.transactionDate), desc(transactions.id)),
    ]);
    const activeAccountIds = new Set(accountRows.map((account) => account.id));
    return Response.json(makeDashboard(accountRows, transactionRows.filter((transaction) => activeAccountIds.has(transaction.accountId))));
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "無法讀取資料" }, { status: 500 }); }
}
