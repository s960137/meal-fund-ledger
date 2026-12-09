"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, CircleDollarSign, ClipboardCopy, ClipboardList, Loader2, Plus, RefreshCw, ShieldCheck, Trash2, Utensils } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

type Account = { id: number; accountName: string; childName: string | null; lowBalanceThreshold: number; balance: number; isLowBalance: boolean };
type Transaction = { id: number; accountId: number; transactionDate: string; type: "topup" | "deduction" | "adjustment"; amount: number; note: string };
type Dashboard = { accounts: Account[]; transactions: Transaction[]; totalBalance: number; lowBalanceCount: number };
type TransactionForm = { accountIds: string[]; date: string; type: "topup" | "deduction" | "adjustment"; amount: string; note: string };

const money = new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 });
const today = new Date().toISOString().slice(0, 10);

export default function Home() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [notice, setNotice] = useState("正在讀取帳本…");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [form, setForm] = useState<TransactionForm>({ accountIds: [], date: today, type: "deduction", amount: "", note: "" });
  const [newAccount, setNewAccount] = useState({ childName: "", guardianName: "", threshold: "500" });
  const [historyAccountId, setHistoryAccountId] = useState("");
  const historySectionRef = useRef<HTMLElement | null>(null);

  const load = async (isRetry = false) => {
    setLoading(true);
    setLoadFailed(false);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store", signal: controller.signal });
      const dashboard = await response.json() as Dashboard & { error?: string };
      if (!response.ok) throw new Error(dashboard.error);
      setData(dashboard);
      setNotice(dashboard.accounts.length ? "帳本已同步" : "建立第一個帳戶後即可開始記錄");
      const firstAccountId = dashboard.accounts[0] ? String(dashboard.accounts[0].id) : "";
      setForm((current) => ({ ...current, accountIds: current.accountIds.filter((id) => dashboard.accounts.some((account: Account) => String(account.id) === id)) }));
      setHistoryAccountId((current) => dashboard.accounts.some((account: Account) => String(account.id) === current) ? current : firstAccountId);
    } catch (error) {
      const message = error instanceof DOMException && error.name === "AbortError" ? "資料讀取逾時" : error instanceof Error ? error.message : "資料庫暫時無法使用";
      if (!isRetry) {
        setNotice(`${message}，正在自動重試…`);
        window.setTimeout(() => void load(true), 1200);
      } else {
        setLoadFailed(true);
        setNotice(`${message}，請按重新整理再試。`);
      }
    } finally {
      window.clearTimeout(timeout);
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    if ("caches" in window) {
      void caches.keys().then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("lunch-fee-shell-")).map((key) => caches.delete(key)),
      ));
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js?v=14", { updateViaCache: "none" }).catch(() => undefined);
    }
  }, []);

  const post = async (url: string, body: unknown) => {
    setBusy(true);
    try {
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error);
      setNotice("已儲存");
      await load();
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "操作失敗");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const lowAccounts = useMemo(() => data?.accounts.filter((account) => account.isLowBalance) ?? [], [data]);
  const selectedHistoryAccount = data?.accounts.find((account) => account.id === Number(historyAccountId)) ?? null;
  const selectedTransactions = useMemo(() => data?.transactions.filter((transaction) => transaction.accountId === Number(historyAccountId)) ?? [], [data, historyAccountId]);
  const transactionLabel = (type: Transaction["type"]) => type === "topup" ? "家長加值" : type === "deduction" ? "餐費扣款" : "調整款";
  const toggleAccount = (accountId: string) => setForm((current) => ({ ...current, accountIds: current.accountIds.includes(accountId) ? current.accountIds.filter((id) => id !== accountId) : [...current.accountIds, accountId] }));
  const openHistory = (accountId: number) => {
    setHistoryAccountId(String(accountId));
    window.requestAnimationFrame(() => historySectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const copyReminder = async (account: Account) => {
    const recipient = account.childName || `${account.accountName}爸爸媽媽`;
    try {
      await navigator.clipboard.writeText(`${recipient}您好～🌷 溫馨提醒您，${account.accountName}的餐費餘額目前剩下 ${money.format(account.balance)} 囉！方便時再麻煩您協助加值，謝謝您 😊`);
      setNotice(`已複製 ${account.accountName} 的提醒文字`);
      toast.success("複製成功", { description: "提醒文字已複製，可以直接貼到 LINE 私訊。" });
    } catch {
      toast.error("複製失敗", { description: "請確認瀏覽器已允許使用剪貼簿。" });
    }
  };

  const archiveAccount = async (account: Account) => {
    setBusy(true);
    try {
      const response = await fetch("/api/accounts", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accountId: account.id }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error);
      toast.success("已移除孩子", { description: `${account.accountName} 已從目前名單隱藏，既有帳務紀錄仍安全保留。` });
      setNotice(`已移除 ${account.accountName}`);
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : "移除失敗";
      setNotice(message);
      toast.error("無法移除", { description: message });
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <main className="loading">{loadFailed ? <><RefreshCw /><p>{notice}</p><Button onClick={() => void load()}>重新讀取帳本</Button></> : <><Loader2 className="spin" /><p>{notice}</p></>}</main>;

  return <>
    <Toaster position="top-center" richColors />
    <main className="shell">
    <aside className="rail"><div className="brand"><Utensils />餐費簿</div><p><ShieldCheck size={16} />午餐、晚餐與其他餐費皆由交易帳本即時計算。</p></aside>
    <section className="main">
      <header><div><small>MEAL FUND / 內部管理</small><h1>餐費帳本</h1></div><div className="status"><i />{notice}<Button variant="outline" size="icon" onClick={() => void load()} disabled={loading} aria-label="重新整理"><RefreshCw className={loading ? "spin" : ""} /></Button></div></header>

      <section className="stats">
        <article><CircleDollarSign /><p>代管總餘額</p><strong>{money.format(data.totalBalance)}</strong><small>{data.accounts.length} 位孩子</small></article>
        <article><Bell /><p>待聯絡家長</p><strong>{data.lowBalanceCount} 戶</strong><small>低於各帳戶提醒門檻</small></article>
        <article><ClipboardList /><p>近期交易</p><strong>{data.transactions.length} 筆</strong><small>加值、午餐、晚餐皆統一記錄</small></article>
      </section>

      <section className="card quick-entry">
        <div className="heading"><div><small>常用操作</small><h2>快速新增餐費交易</h2></div><Plus /></div>
        <form className="quick-form" onSubmit={async (event) => { event.preventDefault(); if (!form.accountIds.length) { toast.error("請先勾選孩子"); return; } if (await post("/api/transactions", { ...form, accountIds: form.accountIds.map(Number), amount: Number(form.amount) })) { toast.success(`已寫入 ${form.accountIds.length} 位孩子的帳本`); setForm((current) => ({ ...current, accountIds: [], amount: "", note: "" })); } }}>
          <fieldset className="student-picker" disabled={busy || !data.accounts.length}>
            <legend>勾選孩子（可複選）</legend>
            <div className="picker-toolbar"><span>已選 {form.accountIds.length} 位</span><div><Button type="button" variant="outline" size="sm" onClick={() => setForm((current) => ({ ...current, accountIds: data.accounts.map((account) => String(account.id)) }))}>全選</Button><Button type="button" variant="ghost" size="sm" onClick={() => setForm((current) => ({ ...current, accountIds: [] }))}>清除</Button></div></div>
            <div className="student-options">{data.accounts.map((account) => { const accountId = String(account.id); return <label className="student-option" key={account.id}><input type="checkbox" checked={form.accountIds.includes(accountId)} onChange={() => toggleAccount(accountId)} /><span>{account.accountName}</span><small>{money.format(account.balance)}</small></label>; })}</div>
          </fieldset>
          <div className="transaction-fields"><label>日期<input required type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></label><label>類型<select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as TransactionForm["type"] })}><option value="deduction">餐費扣款</option><option value="topup">家長加值</option><option value="adjustment">調整款</option></select></label><label>每位金額<input required min="1" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="例如 100" /></label><label>用途／餐別<input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="例如：雞腿便當" /></label><Button disabled={busy || !data.accounts.length || !form.accountIds.length}>{form.type === "deduction" ? `確認扣款 ${form.accountIds.length} 位` : `確認寫入 ${form.accountIds.length} 位`}</Button></div>
        </form>
      </section>

      <section className="card balance-list">
        <div className="heading"><div><small>即時總覽</small><h2>所有孩子目前餘額</h2></div><small>{data.accounts.length} 位孩子</small></div>
        {data.accounts.length ? <div className="table-wrap"><table><thead><tr><th>孩子姓名</th><th>家長稱呼</th><th>目前餘額</th><th>提醒門檻</th><th>狀態</th><th aria-label="帳戶操作" /></tr></thead><tbody>{data.accounts.map((account) => <tr key={account.id}><td><b>{account.accountName}</b></td><td>{account.childName || "—"}</td><td className={account.isLowBalance ? "minus" : "plus"}>{money.format(account.balance)}</td><td>{money.format(account.lowBalanceThreshold)}</td><td><span className={account.isLowBalance ? "status-badge low" : "status-badge good"}>{account.isLowBalance ? "需提醒" : "餘額充足"}</span></td><td><div className="row-actions"><Button variant="outline" size="sm" onClick={() => openHistory(account.id)}>查看歷程</Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="remove-child"><Trash2 />移除</Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>確定要移除 {account.accountName}？</AlertDialogTitle><AlertDialogDescription>{account.balance === 0 ? "移除後將不再出現在即時總覽、交易選單與歷史查詢中；既有帳務紀錄仍會安全保留。" : `目前餘額為 ${money.format(account.balance)}。請先完成退款或補款，將餘額結清為 0 元後才能移除。`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>先不要</AlertDialogCancel><AlertDialogAction variant="destructive" disabled={busy || account.balance !== 0} onClick={() => void archiveAccount(account)}>確認移除</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></td></tr>)}</tbody></table></div> : <div className="all-clear"><ClipboardList /><span>尚未新增孩子。</span></div>}
      </section>

      <section className="grid lower">
        <article className="card history-card" ref={historySectionRef}><div className="heading"><div><small>查詢紀錄</small><h2>單一孩子歷史</h2></div></div><label>選擇孩子<select value={historyAccountId} onChange={(event) => setHistoryAccountId(event.target.value)} disabled={!data.accounts.length}><option value="">請選擇孩子</option>{data.accounts.map((account) => <option key={account.id} value={account.id}>{account.accountName}</option>)}</select></label>{selectedHistoryAccount ? <><div className="balance"><p>{selectedHistoryAccount.accountName} 目前餘額</p><strong>{money.format(selectedHistoryAccount.balance)}</strong><em className={selectedHistoryAccount.isLowBalance ? "warn" : ""}>{selectedHistoryAccount.isLowBalance ? `低於 ${money.format(selectedHistoryAccount.lowBalanceThreshold)} 提醒門檻` : `提醒門檻 ${money.format(selectedHistoryAccount.lowBalanceThreshold)}`}</em></div><h3>完整交易紀錄（{selectedTransactions.length} 筆）</h3>{selectedTransactions.length ? selectedTransactions.map((transaction) => <div className="history" key={transaction.id}><span><b>{transactionLabel(transaction.type)}</b><small>{transaction.transactionDate}　{transaction.note || "未填用途"}</small></span><strong className={transaction.amount < 0 ? "minus" : "plus"}>{transaction.amount < 0 ? "−" : "+"}{money.format(Math.abs(transaction.amount))}</strong></div>) : <p className="history-empty">尚無交易紀錄。</p>}</> : <p className="history-empty">新增孩子後，即可在這裡查詢完整歷程。</p>}</article>
        <article className="card"><div className="heading"><div><small>需要處理</small><h2>低餘額清單</h2></div></div>{lowAccounts.length ? lowAccounts.map((account) => <div className="alert-row" key={account.id}><div><b>{account.accountName}{account.childName ? `／${account.childName}` : ""}</b><span>餘額 {money.format(account.balance)}，門檻 {money.format(account.lowBalanceThreshold)}</span></div><Button variant="secondary" size="sm" onClick={() => copyReminder(account)}><ClipboardCopy />複製提醒</Button></div>) : <div className="all-clear"><ShieldCheck /><span>目前沒有低於提醒門檻的孩子。</span></div>}</article>
      </section>

      <section className="card lower create-account"><small>建立新紀錄</small><h2>新增孩子</h2><form onSubmit={async (event) => { event.preventDefault(); if (await post("/api/accounts", { ...newAccount, threshold: Number(newAccount.threshold) })) setNewAccount({ childName: "", guardianName: "", threshold: "500" }); }}><label>孩子姓名<input required value={newAccount.childName} onChange={(event) => setNewAccount({ ...newAccount, childName: event.target.value })} placeholder="例如：小安" /></label><label>家長稱呼（可不填）<input value={newAccount.guardianName} onChange={(event) => setNewAccount({ ...newAccount, guardianName: event.target.value })} placeholder="例如：小安家長" /></label><label>提醒門檻<input required min="0" type="number" value={newAccount.threshold} onChange={(event) => setNewAccount({ ...newAccount, threshold: event.target.value })} /></label><Button variant="secondary" disabled={busy}>新增孩子</Button></form></section>

      <section className="card lower"><div className="heading"><div><small>最近資料</small><h2>全部近期交易</h2></div></div>{data.transactions.length ? <div className="table-wrap"><table><thead><tr><th>日期</th><th>孩子</th><th>項目</th><th>金額</th></tr></thead><tbody>{data.transactions.slice(0, 10).map((transaction) => <tr key={transaction.id}><td>{transaction.transactionDate}</td><td>{data.accounts.find((account) => account.id === transaction.accountId)?.accountName}</td><td>{transactionLabel(transaction.type)}<small>{transaction.note || "—"}</small></td><td className={transaction.amount < 0 ? "minus" : "plus"}>{transaction.amount < 0 ? "−" : "+"}{money.format(Math.abs(transaction.amount))}</td></tr>)}</tbody></table></div> : <div className="all-clear"><ClipboardList /><span>尚無交易紀錄。</span></div>}</section>
    </section>
    </main>
  </>;
}
