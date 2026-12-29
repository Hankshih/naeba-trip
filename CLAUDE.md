# 苗場滑雪 App

2027/2/19–2/25 苗場滑雪行程，兩個人用，加入 iPhone 主畫面、離線能看。用繁體中文溝通，解釋時用白話文。

## 先讀

- 設計：`docs/superpowers/specs/2026-12-28-naeba-trip-design.md`
- 進度：這份檔案最下面。做完一件事就更新，換電腦才接得上

## 規則

- 改行程只動 `js/data.js`，畫面程式不寫死行程。
- 改完任何檔案：`npm run stamp && npm test`。沒跑 stamp，手機不會收到新版。
- 不安裝套件，不加編譯步驟。
- repo 是公開的：不放姓名、email、護照號碼、訂位代號、訂單編號。
- 每次換電腦或開新的雲端 session，先執行 `git config core.hooksPath .githooks`，上傳前才會自動檢查。
- `tests/public.test.js` 擋下東西時，先問使用者，不要自己放寬名單，也不要用 `--no-verify` 跳過。
- 班次、價格、電話要查到來源才寫，查不到就用 `status: 'todo'`，不要猜。
- 手機裡存的名稱都以 `naeba-` 開頭。
- 上傳到 GitHub 就等於發布。推送前先給使用者看過。

## 預覽

`npm run preview` 後打開 http://127.0.0.1:5190/
`?now=2027-02-20T12:30` 假裝是那個時間（日本時間），`?sw` 測離線。

## 進度

- [x] 五個分頁、離線、主畫面
- [x] 上線：https://hankshih.github.io/naeba-trip/ （推到 `main` 就會更新）
- [x] 線上開發：授權 GitHub App（要使用者先同意，只選這個 repo）
- [x] 換成老海報風格（地圖除外，地圖用原本的顏色，要看得清楚）
- [x] 今天卡片、票券、日文卡（設計文件 3.6）
- [ ] 在真的 iPhone 上測：加入主畫面、飛航模式、加票券圖片
- [ ] 補資料：設計文件 4.2 的「還缺的資料」
