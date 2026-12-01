# 記帳新站：交接說明與 390px 替身資料庫測試（2026-12-01）

## 目前部署狀態
- 正式站 https://bookkeeping-6d539.web.app ：repo plus-pro-max-ultra/bookkeeping，main = **cdf86dd**（已對線上檔案 sha256 驗證一致）。
- 部署：push 到 main 後 GitHub Actions 自動部署 Firebase Hosting（約 50 秒）。驗證方式：curl 線上 index.html / styles.css / js/app.js / js/ledger.js 的 sha256 與 public/ 對比。
- 控制中心：本次加入為 v2.2.457；上一個 App 版本條目為 v2.2.456。
- 試用站 bookkeeping-trial.web.app 維持舊版不動，等 MM 明確同意；mimi Firebase CLI 登入每次需 MM 當次授權，用完登出並確認 login:list 為空。

## 390px 替身資料庫測試（本目錄）
- `./build.sh <repo>/public out`：複製 public/，並把 app.js 的 Firebase CDN 匯入改寫指向 `stub/fb.js`；stub 用 `window.__fs` 模擬 Firestore（含 onSnapshot / writeBatch），onAuthStateChanged 自動以 u1 登入。
- 需求：Node 22+、puppeteer-core、系統 Chrome（各腳本用 /usr/bin/google-chrome、--no-sandbox、headless new）。
- 跑法：`node <測試>.mjs out [port]`。各腳本自架 http 伺服器、以 evaluateOnNewDocument 播種 window.__fs，viewport 390×844（isMobile、hasTouch）。
- 主要測試：
  - rn.mjs 分類改名（單改、整組改、重複阻擋、跨主分類移動）
  - seg.mjs 記一筆分頁預設與儲存
  - loan.mjs / loan2.mjs 應記款四方向、部分結清、報表口徑、舊紀錄編輯
  - catdel.mjs / catcancel.mjs / deltx.mjs 站內確認對話框（刪除類別、取消不刪、刪除交易）
  - catsort.mjs 分類排序（子分類與主分類群組移動、settings 文件持久化、記一筆選單跟隨）
  - title.mjs / titleday.mjs / title2.mjs 支出名稱非必填、空名稱資料層級、顯示遞補、標籤純「名稱」
  - zoom4.mjs 所有可聚焦欄位聚焦時字級 ≥16px（iOS 聚焦放大防線）
  - dead.mjs out port [screen]：全頁按鈕逐一點擊稽核（day/report/receivables/budget/records/schedule/settings）
  - repshot.mjs 分析頁兩種基準的配色與數字
- 注意：app 已全面改用站內 #confirmDialog，測試須點 #confirmOk/#confirmCancel，不能依賴 puppeteer 的原生 dialog 事件。

## 設計規則（累積，修改前先讀）
1. 禁用 window.confirm()：確認一律用站內 #confirmDialog（iOS Safari 會靜默吞掉原生 confirm，曾造成刪除鈕失靈）。
2. 選擇元件標準：.tiles 單列分段（僅名稱、選中上色、一般 frow 列版式），全站一致。
3. iOS 聚焦防放大：@media ≤650px 的 input/select/textarea :focus 補 16px !important（.bigamount 例外維持 hero）；viewport 不動以保留雙指縮放。
4. 分類順序：一律使用 settings.categories 陣列儲存順序，勿重新分組排序；排序控制在設定頁（箭頭移動，存入同一陣列）。
5. 名稱留白：支出名稱可空；顯示一律經 dispTitle()（空 → 子分類 → 主分類 → 未命名），資料層級保持空白；CSV 匯出用原始值。
6. 限制：不動試用站、不刪真實紀錄、4 筆試用紀錄不可動、未經 MM 另外確認不匯入試算表、維持免費 Spark 方案。

## 未解事項（2026-12-01 移交時）
1. **正式站真實資料讀回驗證**：Firestore 規則為 per-uid 隔離，需 MM 的正式站登入。已向 MM 發保險庫連結（條目「Bookkeeping production login」，網站 bookkeeping-6d539.web.app，附沙箱使用選項；連結 7 天有效至 2026-12-08，逾期或遺失重新 mint）。MM 存入後：雲端瀏覽器登入（唯讀）、以 server 來源（非本機快取）抓取，列出其 user 文件下各集合，統計 08:25 部署後寫入的 transactions/budgets/settings 數量與日期（不看內容），確認新 fetch 讀得回來；若尚無真實資料照實回報。
2. **MM 實機複測**：刪除按鈕（12:24 上線的站內確認對話框）與輸入欄聚焦放大（16:49 上線的聚焦 16px）。若刪除仍無反應，下一步是實機記錄。
3. **試用站部署決定**：等 MM 明確答覆。

## 部署／憑證（不含密碼）
- GitHub 推送：保險庫條目「GitHub PAT bookkeeping」（本 repo）與「GitHub PAT Shinnigammi-vocab」（控制中心），以 vault write-file 取出成檔、組 Basic x-access-token header 推送，用完立即刪檔。
- 控制中心更新：改 CONTROL.md（§10 頂部加條）＋ CHANGELOG.md（頂部加條）＋ `python3 tools/build.py vX.Y.Z`；git add 僅 CONTROL.md、CHANGELOG.md、index.html（勿 -A）；push 後約 80 秒驗證 Pages 雜湊。
