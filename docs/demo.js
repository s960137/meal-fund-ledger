// A standalone, browser-only playground. It never calls the production API.
const STORAGE_KEY = "meal-fund-ledger-demo-v1";
const money = new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 });
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const localDate = (daysAgo = 0) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

function sampleData() {
  const names = ["小安", "小晴", "宇辰", "樂樂", "棠棠", "珮珮"];
  const topups = [1500, 2000, 1000, 1500, 1200, 800];
  const accounts = names.map((name, index) => ({ id: index + 1, accountName: name, guardianName: "", threshold: 500, active: true }));
  const transactions = names.map((_, index) => ({ id: index + 1, accountId: index + 1, date: localDate(8), type: "topup", amount: topups[index], note: "家長加值" }));
  names.forEach((_, index) => transactions.push({ id: index + 7, accountId: index + 1, date: localDate(1), type: "deduction", amount: index === 5 ? -400 : -100, note: index === 5 ? "午餐與晚餐" : "雞腿便當" }));
  return { accounts, transactions, nextAccountId: 7, nextTransactionId: 13 };
}

function readData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.accounts) && Array.isArray(parsed.transactions) && Number.isInteger(parsed.nextAccountId) && Number.isInteger(parsed.nextTransactionId)) return parsed;
    }
  } catch { /* Private browsing may disable storage; the demo still works for this session. */ }
  return sampleData();
}

let data = readData();
let selectedIds = new Set();
let historyId = data.accounts.find((account) => account.active)?.id ?? null;
let toastTimer;

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
  catch { showToast("瀏覽器無法儲存資料；本次操作仍可繼續體驗。"); }
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function dashboard() {
  const accounts = data.accounts.filter((account) => account.active).map((account) => {
    const balance = data.transactions.filter((transaction) => transaction.accountId === account.id).reduce((sum, transaction) => sum + transaction.amount, 0);
    return { ...account, balance, isLow: balance < account.threshold };
  }).sort((a, b) => a.accountName.localeCompare(b.accountName, "zh-Hant"));
  const activeIds = new Set(accounts.map((account) => account.id));
  const transactions = data.transactions.filter((transaction) => activeIds.has(transaction.accountId)).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return { accounts, transactions };
}

function transactionLabel(type) {
  return type === "topup" ? "家長加值" : type === "deduction" ? "餐費扣款" : "調整款";
}

function render() {
  const { accounts, transactions } = dashboard();
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  selectedIds = new Set([...selectedIds].filter((id) => accountById.has(id)));
  if (!accountById.has(historyId)) historyId = accounts[0]?.id ?? null;

  $("#total-balance").textContent = money.format(accounts.reduce((sum, account) => sum + account.balance, 0));
  $("#active-count").textContent = `${accounts.length} 位孩子`;
  $("#low-count").textContent = `${accounts.filter((account) => account.isLow).length} 戶`;
  $("#transaction-count").textContent = `${transactions.length} 筆`;
  $("#overview-count").textContent = `${accounts.length} 位孩子`;
  $("#selected-count").textContent = `已選 ${selectedIds.size} 位`;
  $("#submit-transaction").textContent = selectedIds.size ? `確認${$("#transaction-type").value === "deduction" ? "扣款" : "寫入"} ${selectedIds.size} 位` : "請先勾選孩子";
  $("#submit-transaction").disabled = !selectedIds.size;

  $("#student-options").innerHTML = accounts.map((account) => `<label class="student-option"><input type="checkbox" data-id="${account.id}" ${selectedIds.has(account.id) ? "checked" : ""}><span>${escapeHtml(account.accountName)}</span><small>${money.format(account.balance)}</small></label>`).join("");
  $("#account-rows").innerHTML = accounts.map((account) => `<tr><td><b>${escapeHtml(account.accountName)}</b></td><td>${escapeHtml(account.guardianName) || "—"}</td><td class="money ${account.isLow ? "low" : "good"}">${money.format(account.balance)}</td><td>${money.format(account.threshold)}</td><td><span class="status-badge ${account.isLow ? "low" : "good"}">${account.isLow ? "需提醒" : "餘額充足"}</span></td><td><div class="actions"><button class="button button-outline button-small" data-action="history" data-id="${account.id}" type="button">查看歷程</button><button class="button button-ghost button-small" data-action="archive" data-id="${account.id}" type="button" title="請先將餘額結清為零元">移除</button></div></td></tr>`).join("");
  $("#empty-accounts").hidden = accounts.length > 0;
  $("#history-select").innerHTML = accounts.length ? accounts.map((account) => `<option value="${account.id}" ${account.id === historyId ? "selected" : ""}>${escapeHtml(account.accountName)}</option>`).join("") : '<option value="">尚無孩子</option>';

  const selected = accountById.get(historyId);
  if (selected) {
    const history = transactions.filter((transaction) => transaction.accountId === historyId);
    $("#history-content").innerHTML = `<div class="balance-panel"><span>${escapeHtml(selected.accountName)} 目前餘額</span><strong>${money.format(selected.balance)}</strong><small class="${selected.isLow ? "warn" : ""}">${selected.isLow ? `低於 ${money.format(selected.threshold)} 提醒門檻` : `提醒門檻 ${money.format(selected.threshold)}`}</small></div><h3 class="subheading">完整交易紀錄（${history.length} 筆）</h3>${history.length ? history.map((transaction) => `<div class="history-row"><div><b>${transactionLabel(transaction.type)}</b><small>${escapeHtml(transaction.date)}　${escapeHtml(transaction.note) || "未填用途"}</small></div><strong class="${transaction.amount < 0 ? "minus" : "plus"}">${transaction.amount < 0 ? "−" : "+"}${money.format(Math.abs(transaction.amount))}</strong></div>`).join("") : '<p class="empty">尚無交易紀錄。</p>'}`;
  } else $("#history-content").innerHTML = '<p class="empty">新增孩子後，即可在這裡查詢完整歷程。</p>';

  const lowAccounts = accounts.filter((account) => account.isLow);
  $("#reminder-list").innerHTML = lowAccounts.length ? lowAccounts.map((account) => `<div class="reminder-row"><div><b>${escapeHtml(account.accountName)}</b><small>餘額 ${money.format(account.balance)}，門檻 ${money.format(account.threshold)}</small></div><button class="button button-soft button-small" data-action="reminder" data-id="${account.id}" type="button">複製提醒</button></div>`).join("") : '<div class="all-clear">✓ 目前沒有低於提醒門檻的孩子。</div>';

  $("#recent-rows").innerHTML = transactions.slice(0, 10).map((transaction) => `<tr><td>${escapeHtml(transaction.date)}</td><td>${escapeHtml(accountById.get(transaction.accountId)?.accountName)}</td><td>${transactionLabel(transaction.type)}<small>${escapeHtml(transaction.note) || "—"}</small></td><td class="money ${transaction.amount < 0 ? "low" : "good"}">${transaction.amount < 0 ? "−" : "+"}${money.format(Math.abs(transaction.amount))}</td></tr>`).join("") || '<tr><td colspan="4">尚無交易紀錄。</td></tr>';
}

$("#transaction-date").value = localDate();
$("#transaction-type").addEventListener("change", render);
$("#student-options").addEventListener("change", (event) => {
  const checkbox = event.target.closest("input[data-id]");
  if (!checkbox) return;
  const id = Number(checkbox.dataset.id);
  if (checkbox.checked) selectedIds.add(id);
  else selectedIds.delete(id);
  render();
});
$("#select-all").addEventListener("click", () => { selectedIds = new Set(dashboard().accounts.map((account) => account.id)); render(); });
$("#clear-selection").addEventListener("click", () => { selectedIds.clear(); render(); });
$("#transaction-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number($("#transaction-amount").value);
  const date = $("#transaction-date").value;
  const type = $("#transaction-type").value;
  if (!selectedIds.size || !Number.isInteger(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return showToast("請勾選孩子，並填寫日期與正整數金額。");
  const ids = [...selectedIds].filter((id) => data.accounts.some((account) => account.id === id && account.active));
  if (!ids.length) return showToast("請先勾選孩子。");
  for (const accountId of ids) data.transactions.push({ id: data.nextTransactionId++, accountId, date, type, amount: type === "deduction" ? -amount : amount, note: $("#transaction-note").value.trim() });
  save();
  selectedIds.clear();
  $("#transaction-amount").value = "";
  $("#transaction-note").value = "";
  render();
  showToast(`已寫入 ${ids.length} 位孩子的示範帳本。`);
});
$("#history-select").addEventListener("change", (event) => { historyId = Number(event.target.value); render(); });
$("#account-rows").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const account = dashboard().accounts.find((item) => item.id === id);
  if (!account) return;
  if (button.dataset.action === "history") {
    historyId = id;
    render();
    $("#history-section").scrollIntoView({ behavior: "smooth", block: "start" });
  } else if (button.dataset.action === "archive") {
    if (account.balance !== 0) return showToast("請先將餘額結清為 0 元，再移除孩子。");
    if (!confirm(`確定要從示範名單移除 ${account.accountName}？`)) return;
    data.accounts.find((item) => item.id === id).active = false;
    save();
    render();
    showToast(`已從示範名單移除 ${account.accountName}。`);
  }
});
$("#reminder-list").addEventListener("click", async (event) => {
  const button = event.target.closest('button[data-action="reminder"]');
  if (!button) return;
  const account = dashboard().accounts.find((item) => item.id === Number(button.dataset.id));
  if (!account) return;
  const recipient = account.guardianName || `${account.accountName}爸爸媽媽`;
  const message = `${recipient}您好～🌷 溫馨提醒您，${account.accountName}的餐費餘額目前剩下 ${money.format(account.balance)} 囉！方便時再麻煩您協助加值，謝謝您 😊`;
  try { await navigator.clipboard.writeText(message); showToast("複製成功！可貼到 LINE 私訊。"); }
  catch { showToast("複製失敗，請確認瀏覽器允許使用剪貼簿。"); }
});
$("#child-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const accountName = $("#child-name").value.trim();
  const guardianName = $("#guardian-name").value.trim();
  const threshold = Number($("#threshold").value);
  if (!accountName || !Number.isInteger(threshold) || threshold < 0) return showToast("請填寫孩子姓名與有效提醒門檻。");
  const id = data.nextAccountId++;
  data.accounts.push({ id, accountName, guardianName, threshold, active: true });
  historyId = id;
  save();
  event.target.reset();
  $("#threshold").value = "500";
  render();
  showToast(`已新增 ${accountName} 的示範帳戶。`);
});
$("#reset-demo").addEventListener("click", () => {
  if (!confirm("確定要清除這個瀏覽器中的示範操作，重新載入虛構資料？")) return;
  data = sampleData();
  selectedIds.clear();
  historyId = data.accounts[0].id;
  save();
  render();
  showToast("示範資料已重設。");
});

render();
