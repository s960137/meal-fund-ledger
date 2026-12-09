import { eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { accounts, transactions } from "../../../db/schema";

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { childName?: string; guardianName?: string; threshold?: number };
    const childName = payload.childName?.trim() ?? "";
    const threshold = Number(payload.threshold ?? 500);
    if (!childName) return Response.json({ error: "請輸入孩子姓名" }, { status: 400 });
    if (!Number.isInteger(threshold) || threshold < 0) return Response.json({ error: "提醒門檻必須是 0 以上的整數" }, { status: 400 });
    const [account] = await getDb().insert(accounts).values({ accountName: childName, childName: payload.guardianName?.trim() || null, lowBalanceThreshold: threshold }).returning();
    return Response.json({ account }, { status: 201 });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "新增帳戶失敗" }, { status: 500 }); }
}

export async function DELETE(request: Request) {
  try {
    const payload = (await request.json()) as { accountId?: number };
    const accountId = Number(payload.accountId);
    if (!Number.isInteger(accountId) || accountId <= 0) return Response.json({ error: "孩子資料不正確" }, { status: 400 });

    const db = getDb();
    const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId)).limit(1);
    if (!account || !account.isActive) return Response.json({ error: "找不到這位孩子" }, { status: 404 });

    const rows = await db.select({ amount: transactions.amount }).from(transactions).where(eq(transactions.accountId, accountId));
    const balance = rows.reduce((sum, row) => sum + row.amount, 0);
    if (balance !== 0) {
      return Response.json({ error: "請先將餐費餘額結清為 0 元，再移除孩子。" }, { status: 409 });
    }

    await db.update(accounts).set({ isActive: false }).where(eq(accounts.id, accountId));
    return Response.json({ success: true });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "移除孩子失敗" }, { status: 500 }); }
}
