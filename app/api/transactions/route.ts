import { getDb } from "../../../db";
import { transactions } from "../../../db/schema";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { accountId?: number; accountIds?: number[]; date?: string; type?: "topup" | "deduction" | "adjustment"; amount?: number; note?: string };
    const submittedAccountIds = Array.isArray(payload.accountIds) ? payload.accountIds : [payload.accountId];
    const accountIds = [...new Set(submittedAccountIds.map(Number))].filter(Number.isInteger);
    const enteredAmount = Number(payload.amount);
    if (!accountIds.length || !payload.date || !payload.type || !Number.isInteger(enteredAmount) || enteredAmount <= 0) return Response.json({ error: "請勾選至少一位孩子，並完整填寫日期、類型與正整數金額" }, { status: 400 });
    const amount = payload.type === "deduction" ? -enteredAmount : enteredAmount;
    const createdTransactions = await getDb().insert(transactions).values(accountIds.map((accountId) => ({ accountId, transactionDate: payload.date!, type: payload.type!, amount, note: payload.note?.trim() ?? "" }))).returning();
    return Response.json({ transactions: createdTransactions }, { status: 201 });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "新增交易失敗" }, { status: 500 }); }
}
