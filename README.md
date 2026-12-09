<div align="center">

# 餐費帳本

### Meal Fund Ledger

給安親班與補習班的一本輕巧餐費簿。從家長加值、多人訂餐扣款，到餘額提醒，都讓老師在同一個畫面完成。

**免費分享 · 手機也能用 · 不需要家長加入 LINE 官方帳號**

[**▶ 開啟互動示範**](https://s960137.github.io/meal-fund-ledger/)　·　[查看原始碼](https://github.com/s960137/meal-fund-ledger)

</div>

![餐費帳本示範畫面，畫面中的姓名與金額均為虛構資料](docs/images/dashboard-demo.png)

> 畫面為依照實際介面製作的示範圖，姓名與金額皆為虛構資料。正式帳本只開放受邀的內部人員使用。

互動示範可直接體驗新增孩子、多人扣款、查詢歷程與複製提醒。示範資料僅儲存在訪客自己的瀏覽器，可隨時重設；它不連接正式帳本，也不會和其他訪客同步。請勿在示範頁輸入真實個資。

## 為什麼做這個專案

安親班每天可能替多位孩子訂午餐、晚餐。用紙本或試算表記錄加值與扣款，很容易在重複填寫、計算餘額和提醒家長時花掉大量時間。餐費帳本把這些日常工作集中在一個容易操作的內部網站：老師輸入一筆交易，所有餘額立即更新。

這是一個從實際教學現場需求出發、以非營利方式開發與分享的專案。

## 適合誰使用

安親班、課後照顧中心、補習班，以及需要代收餐費、替學生訂餐的小型教育團隊。系統預設由老師或行政人員管理帳本；家長不需要安裝 App 或登入，老師可自行把提醒文字貼到既有的 LINE 對話。

## 主要功能

| 日常工作 | 餐費帳本如何處理 |
| --- | --- |
| 家長加值 | 選擇孩子、輸入金額，即時更新餘額 |
| 多人訂相同餐點 | 一次勾選多位孩子，輸入每位金額與餐點，分別建立扣款紀錄 |
| 查詢餘額 | 在同一張列表查看所有孩子的目前餘額與提醒狀態 |
| 對帳 | 點選「查看歷程」，查詢單一孩子的完整加值與扣款紀錄 |
| 提醒家長 | 餘額不足時，一鍵複製溫暖的提醒文字，再自行傳送 |
| 孩子離班 | 結清至零元後，可從目前名單移除；既有交易保留在資料庫 |

支援午餐、晚餐與其他餐費；手機瀏覽器也可使用。資料存於 Cloudflare D1，受邀的老師與行政人員共用同一本帳。

## 操作流程

```text
新增孩子 → 家長加值 → 勾選訂餐孩子並扣款 → 查看餘額或個別歷程 → 複製提醒文字
```

每位孩子都有獨立交易紀錄。多人扣款時，畫面上的「每位金額」會分別寫入每一位被勾選孩子的帳本。

## 技術與部署

- 介面：React、TypeScript、Tailwind CSS、shadcn/ui
- 網站：Vinext、Cloudflare Workers
- 資料：Cloudflare D1、Drizzle ORM
- 安裝：可由瀏覽器加入主畫面，提供類似 App 的使用方式

這份公開原始碼不包含正式環境的孩子資料、家長資料、資料庫內容或網站專案識別碼。正式站台的存取權限由 Sites 管理；如果自行部署，請建立自己的 D1 資料庫，並設定只允許授權人員存取。單純把網站設為公開，並不能保護帳本資料。

### 本機啟動

需要 Node.js 22.13 以上。

```bash
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_thankful_sharon_ventura.sql
npm run dev
```

首次執行時套用一次資料庫 migration 即可。若想用虛構資料體驗，可在 migration 後執行：

```bash
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file docs/demo-seed.sql
```

本機資料只寫入 `.wrangler/state`；不會連接正式環境。正式部署需要在自己的 Sites 專案中設定 `.openai/hosting.json` 的 `project_id` 與 D1 綁定，並另外設定授權使用者。請勿把正式帳本資料或憑證提交至 GitHub。

## 授權

程式碼以 [MIT License](LICENSE) 開放使用。歡迎依照自己團隊的流程調整；導入時請自行確認資料保護與存取權限。

---

### Author

徐良慶 (Jasper Hsu)<br>
中原大學 生物醫學工程所 (Dept. of Biomedical Engineering, CYCU) | T&T 803 Lab
