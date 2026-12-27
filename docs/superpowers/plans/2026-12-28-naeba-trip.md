# 苗場滑雪 App 實作計畫

> **給執行的 Claude：** 用 executing-plans 逐項執行（使用者要求分派時才用 subagent-driven-development）。步驟用 `- [ ]` 打勾追蹤。
> 標了 `file=路徑` 的程式碼區塊，就是那個檔案的完整內容。

**Goal:** 做一個可以加入 iPhone 主畫面、離線能用的苗場滑雪行程 App。

**Architecture:** 純靜態網頁，用瀏覽器原生的 ES modules，不編譯。行程內容全部在 `js/data.js`，計算在 `js/logic.js`（瀏覽器和 node 測試共用），五個分頁各一個檔案。Service Worker 把全部檔案存進手機，有新版時由使用者按下才更新。

**Tech Stack:** HTML、CSS、JavaScript、Service Worker、localStorage、Open-Meteo、`node --test`。沒有任何要安裝的套件。

**Spec:** `docs/superpowers/specs/2026-12-28-naeba-trip-design.md`

## Global Constraints

- 不安裝套件：`package.json` 不能有 dependencies 或 devDependencies。
- 介面文字一律繁體中文；中文和英文、數字之間加半形空格。
- 旅程日期 2027-02-19 到 2027-02-25，「今天」以日本時間判斷。
- 手機裡存的所有名稱都以 `naeba-` 開頭，清舊檔只清自己的。
- 專案裡不能出現姓名、email、護照號碼、訂位代號、訂單編號。
- 地圖要顯示「© OpenStreetMap contributors」。
- 巴士時刻表只放會搭的和後備的班次，附官方連結。
- 建立 GitHub repo、第一次上傳、授權 GitHub App，三件事各自要 使用者明確同意。
- 專案在 `Han-agent/tools/naeba-trip`，有自己的 git。所有 git 指令都在這個資料夾裡執行，不要在 Han-agent 執行。

## 檔案分工

| 檔案 | 負責什麼 |
|---|---|
| `js/data.js` | 行程內容，改行程只動這裡 |
| `js/logic.js` | 純計算 |
| `js/store.js` | 讀寫手機裡的資料 |
| `js/weather.js` | 抓天氣、存上次結果 |
| `js/ui.js` | 各分頁共用的小零件 |
| `js/map.js` | 地圖拖曳和縮放 |
| `js/app.js` | 分頁切換、離線與更新 |
| `js/views/trip.js`、`snow.js`、`map.js`、`move.js`、`list.js` | 行程、雪場、地圖、交通住宿、清單記帳 |
| `sw.js`、`scripts/stamp.mjs` | 離線存檔；依內容自動算版本號 |
| `tests/*.test.js` | 測試 |

---

### Task 1: 專案骨架和計算

**Files:**
- Create: `package.json`、`.gitattributes`、`.gitignore`、`js/logic.js`
- Test: `tests/logic.test.js`

**Interfaces:**
- Produces:
  - `jpToday(now?: Date): 'YYYY-MM-DD'`、`jpTime(now?: Date): 'HH:MM'`
  - `pickDay(today, start, end): string`、`daysBetween(a, b): number`
  - `tableFor(date, holidays): 'weekday' | 'holiday'`
  - `laterRuns(runs, dep): Run[]`，`Run = { dep, arr, type }`
  - `stayOn(date, stays): Stay | null`
  - `nextIndex(items, time): number`，沒有就是 -1
  - `parseAmount(text): number | null`、`toTwd(entry, rate): number`、`sumLedger(list, rate): { total, byDay }`
  - `project(bounds, lat, lon): { x, y }`（0 到 1）、`aspect(bounds): number`、`metres(a, b): number`

- [ ] **Step 1: 建立設定檔**

```json file=package.json
{
  "name": "naeba-trip",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "stamp": "node scripts/stamp.mjs",
    "preview": "python3 -m http.server 5190"
  }
}
```

```text file=.gitattributes
* text=auto eol=lf
*.jpg binary
*.png binary
```

```text file=.gitignore
.DS_Store
node_modules/
.playwright-mcp/
```

- [ ] **Step 2: 寫會失敗的測試**

```js file=tests/logic.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

test('今天以日本時間判斷，台灣晚上 11 點已經是隔天', () => {
  assert.equal(L.jpToday(new Date('2027-02-19T23:30:00+08:00')), '2027-02-20');
  assert.equal(L.jpToday(new Date('2027-02-19T22:30:00+08:00')), '2027-02-19');
  assert.equal(L.jpTime(new Date('2027-02-20T10:02:00+08:00')), '11:02');
});

test('出發前停在第一天，結束後停在最後一天', () => {
  const pick = d => L.pickDay(d, '2027-02-19', '2027-02-25');
  assert.equal(pick('2026-12-28'), '2027-02-19');
  assert.equal(pick('2027-02-22'), '2027-02-22');
  assert.equal(pick('2027-03-01'), '2027-02-25');
  assert.equal(L.daysBetween('2026-12-28', '2027-02-19'), 53);
});

test('週末和國定假日走假日班表', () => {
  const h = ['2027-02-23'];
  assert.equal(L.tableFor('2027-02-20', h), 'holiday');
  assert.equal(L.tableFor('2027-02-23', h), 'holiday');
  assert.equal(L.tableFor('2027-02-24', h), 'weekday');
});

test('沒趕上時只列後面的班次', () => {
  const runs = [{ dep: '13:10' }, { dep: '13:35' }, { dep: '14:15' }];
  assert.deepEqual(L.laterRuns(runs, '13:10').map(r => r.dep), ['13:35', '14:15']);
  assert.deepEqual(L.laterRuns(runs, '14:15'), []);
});

test('住宿以入住日到退房前一晚計算', () => {
  const stays = [{ from: '2027-02-19', to: '2027-02-20', place: 'a' }, { from: '2027-02-20', to: '2027-02-24', place: 'b' }];
  assert.equal(L.stayOn('2027-02-19', stays).place, 'a');
  assert.equal(L.stayOn('2027-02-23', stays).place, 'b');
  assert.equal(L.stayOn('2027-02-24', stays), null);
});

test('下一件事跳過沒有時間的項目，at 優先於 time', () => {
  const items = [{ when: '上午' }, { time: '14:25', at: '15:25' }, { time: '18:00' }];
  assert.equal(L.nextIndex(items, '15:00'), 1);
  assert.equal(L.nextIndex(items, '15:30'), 2);
  assert.equal(L.nextIndex(items, '19:00'), -1);
});

test('金額只收大於 0 的數字', () => {
  assert.equal(L.parseAmount('1,500'), 1500);
  for (const bad of ['', '0', '-5', 'abc', ' ']) assert.equal(L.parseAmount(bad), null);
});

test('記帳換成台幣後加總', () => {
  const list = [
    { date: '2027-02-20', amount: 1000, cur: 'JPY' },
    { date: '2027-02-20', amount: 90, cur: 'TWD' },
    { date: '2027-02-21', amount: 500, cur: 'JPY' },
  ];
  assert.deepEqual(L.sumLedger(list, 0.21), { total: 405, byDay: { '2027-02-20': 300, '2027-02-21': 105 } });
});

test('地圖座標和距離', () => {
  const b = { w: 138.745, e: 138.835, s: 36.775, n: 36.965 };
  assert.deepEqual(L.project(b, b.n, b.w), { x: 0, y: 0 });
  assert.deepEqual(L.project(b, b.s, b.e), { x: 1, y: 1 });
  assert.ok(Math.abs(L.aspect(b) - 5534 / 2097) < 0.01, '比例要和底圖一致');
  const d = L.metres({ lat: 36.9359839, lon: 138.8096335 }, { lat: 36.7919947, lon: 138.784672 });
  assert.ok(d > 16000 && d < 16300, `越後湯澤到苗場直線約 16 km，算出 ${d}`);
});
```

- [ ] **Step 3: 確認測試失敗**

Run: `npm test`
Expected: FAIL，`Cannot find module .../js/logic.js`

- [ ] **Step 4: 寫計算**

```js file=js/logic.js
// 純計算：不碰畫面、不碰網路。瀏覽器和 node 測試共用。

const JST = 9 * 3600e3; // 日本沒有夏令時間
const shifted = now => new Date(now.getTime() + JST).toISOString();
export const jpToday = (now = new Date()) => shifted(now).slice(0, 10);
export const jpTime = (now = new Date()) => shifted(now).slice(11, 16);

export const pickDay = (today, start, end) => (today < start ? start : today > end ? end : today);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

export function tableFor(date, holidays = []) {
  const d = new Date(date + 'T00:00:00Z').getUTCDay();
  return d === 0 || d === 6 || holidays.includes(date) ? 'holiday' : 'weekday';
}

export const laterRuns = (runs, dep) => runs.filter(r => r.dep > dep);
export const stayOn = (date, stays) => stays.find(s => s.from <= date && date < s.to) || null;

// at 是日本時間，只有在 time 不是日本時間時才需要寫
export const nextIndex = (items, time) => items.findIndex(i => (i.at || i.time) && (i.at || i.time) >= time);

export function parseAmount(text) {
  const n = Number(String(text).replace(/[,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}
export const toTwd = (x, rate) => (x.cur === 'JPY' ? x.amount * rate : x.amount);
export function sumLedger(list, rate) {
  const byDay = {};
  let total = 0;
  for (const x of list) {
    const t = toTwd(x, rate);
    total += t;
    byDay[x.date] = (byDay[x.date] || 0) + t;
  }
  for (const d in byDay) byDay[d] = Math.round(byDay[d]);
  return { total: Math.round(total), byDay };
}

const rad = Math.PI / 180;
const merc = lat => Math.log(Math.tan(Math.PI / 4 + (lat * rad) / 2));
export const project = (b, lat, lon) => ({
  x: (lon - b.w) / (b.e - b.w),
  y: (merc(b.n) - merc(lat)) / (merc(b.n) - merc(b.s)),
});
export const aspect = b => (merc(b.n) - merc(b.s)) / ((b.e - b.w) * rad);
export function metres(a, b) {
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
```

- [ ] **Step 5: 確認測試通過**

Run: `npm test`
Expected: PASS，9 個測試

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "骨架與計算：日期、班次、記帳、地圖座標"
```

---

### Task 2: 行程資料

**Files:**
- Create: `js/data.js`
- Test: `tests/data.test.js`

**Interfaces:**
- Consumes: `tableFor`、`daysBetween`、`project`
- Produces:
  - `TRIP { title, start, end, rate, checked }`、`HOLIDAYS: string[]`
  - `PLACES: { [id]: { map, cat, name, short?, lat, lon, note?, tel?, minor? } }`
  - `STAYS: { from, to, place, status, note? }[]`
  - `BUSES: { up, down }`，各有 `{ table, from, to, fare, runs }`
  - `DAYS: { date, title, area: 'tokyo' | 'naeba', ski?, note?, items }[]`
  - `Item: { time?, when?, end?, at?, kind, what, note?, place?, bus?, status? }`
  - `SKI`、`CONTACTS`、`CHECKLIST`、`MAPS`、`CATS`

- [ ] **Step 1: 寫會失敗的測試**

```js file=tests/data.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TRIP, HOLIDAYS, PLACES, STAYS, BUSES, DAYS, SKI, CONTACTS, CHECKLIST, MAPS, CATS } from '../js/data.js';
import { tableFor, daysBetween, project } from '../js/logic.js';

const STATUS = [undefined, 'confirmed', 'tentative', 'todo'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

test('每一天都有，沒有跳號', () => {
  assert.equal(DAYS.length, daysBetween(TRIP.start, TRIP.end) + 1);
  DAYS.forEach((d, i) => assert.equal(daysBetween(TRIP.start, d.date), i));
});

test('每一項都有內容，時間格式正確且照順序', () => {
  for (const d of DAYS) {
    let last = '';
    for (const it of d.items) {
      assert.ok(it.what && it.kind, `${d.date} 缺 what 或 kind`);
      assert.ok(it.time || it.when, `${d.date} ${it.what} 缺時間`);
      assert.ok(STATUS.includes(it.status), `${it.what} 狀態寫錯`);
      for (const k of ['time', 'end', 'at']) if (it[k]) assert.match(it[k], HHMM);
      if (it.place) assert.ok(PLACES[it.place], `找不到地點 ${it.place}`);
      if (it.time) { assert.ok(it.time >= last, `${d.date} ${it.what} 順序不對`); last = it.time; }
    }
  }
});

test('每晚都有住的地方，前後接得上', () => {
  assert.equal(STAYS[0].from, TRIP.start);
  assert.equal(STAYS.at(-1).to, TRIP.end);
  STAYS.forEach((s, i) => {
    assert.equal(PLACES[s.place]?.cat, 'stay', `${s.place} 不是住宿`);
    if (i) assert.equal(s.from, STAYS[i - 1].to);
  });
});

test('巴士用對平日或假日班表，要搭的那班真的存在', () => {
  let n = 0;
  for (const d of DAYS) for (const it of d.items.filter(i => i.bus)) {
    n++;
    const b = BUSES[it.bus];
    assert.equal(b.table, tableFor(d.date, HOLIDAYS), `${d.date} 班表類型不對`);
    const run = b.runs.find(r => r.dep === it.time);
    assert.equal(run?.arr, it.end, `${d.date} ${it.time} 這班對不上`);
  }
  assert.equal(n, 2);
  for (const b of Object.values(BUSES)) b.runs.forEach((r, i) => {
    assert.ok(r.dep < r.arr);
    if (i) assert.ok(r.dep > b.runs[i - 1].dep);
  });
});

test('地點都在地圖範圍內，分類存在', () => {
  for (const [id, p] of Object.entries(PLACES)) {
    const { x, y } = project(MAPS[p.map].bounds, p.lat, p.lon);
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `${id} 超出地圖`);
    assert.ok(CATS[p.cat], `${id} 分類不存在`);
  }
  for (const m of Object.values(MAPS)) for (const id of [...m.hubs, ...m.always]) assert.ok(PLACES[id], id);
});

test('聯絡方式有電話，沒有的要標待確認', () => {
  for (const c of CONTACTS) assert.ok(c.tel || c.status === 'todo', c.name);
  assert.ok(SKI.links.every(l => l.url.startsWith('https://')));
  assert.ok(CHECKLIST.every(g => g.items.length && new Set(g.items).size === g.items.length));
});

test('沒有 email，也沒有像訂位代號的文字', () => {
  const src = readFileSync(new URL('../js/data.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /[\w.+-]+@[\w-]+\.\w+/);
  const codes = (src.match(/\b[A-Z0-9]{6}\b/g) || []).filter(s => /[A-Z]/.test(s) && /\d/.test(s));
  assert.deepEqual(codes, []);
});
```

- [ ] **Step 2: 確認測試失敗**

Run: `npm test`
Expected: FAIL，`Cannot find module .../js/data.js`

- [ ] **Step 3: 寫資料**

```js file=js/data.js
// 所有行程內容都在這裡。改行程只動這個檔案，改完執行 npm test。
// status：不寫＝已買、已訂或查過正本；tentative＝暫定；todo＝待確認

export const TRIP = { title: '苗場滑雪', start: '2027-02-19', end: '2027-02-25', rate: 0.21, checked: '2026-12-28' };
export const HOLIDAYS = ['2027-02-23']; // 平日遇到的日本國定假日，巴士走假日班表

export const CATS = { ski: '雪場', stay: '住宿', rent: '租雪具', eat: '吃飯', spa: '溫泉', bus: '車站、巴士' };

export const PLACES = {
  slope: { map: 'naeba', cat: 'ski', name: '苗場滑雪場（雪道底）', short: '雪場', lat: 36.7953474, lon: 138.786228, note: '纜車、雪道出發的地方' },
  dorf: { map: 'naeba', cat: 'ski', minor: true, name: 'ドルフ（官方租借、商店）', short: '官方租借', lat: 36.795102, lon: 138.7850776, note: '官方租借一天 ¥7,500，只收網路預約' },
  busPrince: { map: 'naeba', cat: 'bus', name: '苗場王子飯店前（巴士站）', short: '王子飯店前', lat: 36.7919947, lon: 138.784672, note: '2/20 在這裡下車，2/24 從這裡上車' },
  busAsagai: { map: 'naeba', cat: 'bus', name: '浅貝下（巴士站）', short: '浅貝下', lat: 36.7892333, lon: 138.7935072, note: '只有普通車會停' },
  yuzawa: { map: 'naeba', cat: 'bus', name: '越後湯澤站', short: '越後湯澤站', lat: 36.9359839, lon: 138.8096335, note: '新幹線在這裡下車，站前轉巴士' },
  kinroku: { map: 'naeba', cat: 'rent', name: '金六イレブン PART.1（本店）', short: '金六', lat: 36.788859, lon: 138.793418, note: '只收現金，要帶證件', tel: '080-4322-3726' },
  tomiyaRental: { map: 'naeba', cat: 'rent', minor: true, name: 'TOMIYA RENTAL', lat: 36.7953131, lon: 138.7870327, note: '在 Tomiya 旁邊，價格沒查到' },
  hiuchi: { map: 'naeba', cat: 'spa', minor: true, name: '火打の湯（日帰りセンター）', short: '火打の湯', lat: 36.7956719, lon: 138.7848437, note: '付費泡湯，雪場旁邊' },
  yukisasa: { map: 'naeba', cat: 'spa', name: '雪ささの湯', short: '雪ささの湯', lat: 36.7887425, lon: 138.795375, note: '日歸溫泉。金六有優惠券' },
  musashi: { map: 'naeba', cat: 'stay', name: '苗場武藏賓館', short: '武藏', lat: 36.7909285, lon: 138.790294, note: '共用衛浴，不含餐' },
  yamanoyu: { map: 'naeba', cat: 'stay', name: '苗場 山乃湯', short: '山乃湯', lat: 36.789829, lon: 138.7906465, note: '共用衛浴' },
  petit: { map: 'naeba', cat: 'stay', name: 'Petit Hotel 雪ッ子荘', short: 'Petit', lat: 36.7906698, lon: 138.7894683, note: '共用衛浴，到店付款' },
  tomiya: { map: 'naeba', cat: 'stay', name: 'View Resort Inn Tomiya', short: 'Tomiya', lat: 36.7955434, lon: 138.7871115, note: '離雪場最近' },
  torinojin: { map: 'naeba', cat: 'eat', name: '拉麺酒房 鶏の陣', lat: 36.7942002, lon: 138.7852038, note: '拉麵、居酒屋，近雪場' },
  mscafe: { map: 'naeba', cat: 'eat', name: 'M’s Cafe', lat: 36.7953896, lon: 138.7861087, note: '咖啡廳，雪場邊' },
  prince: { map: 'naeba', cat: 'eat', name: '苗場王子飯店內餐廳', lat: 36.7917645, lon: 138.7847504, note: '價格偏高' },
  kenji: { map: 'naeba', cat: 'eat', name: '焼肉けんじ', lat: 36.7896299, lon: 138.7890971, note: '燒肉' },
  wasabiya: { map: 'naeba', cat: 'eat', name: 'わさびや', lat: 36.7894069, lon: 138.7896227, note: '餐廳' },
  kinsen: { map: 'naeba', cat: 'eat', name: '居酒屋きんせん食事処', lat: 36.7900391, lon: 138.7911801, note: '居酒屋，離武藏近' },
  kotaruko: { map: 'naeba', cat: 'eat', name: '小樽子', lat: 36.7891675, lon: 138.7914905, note: '餐廳' },
  shirakaba: { map: 'naeba', cat: 'eat', name: '旨味処 しらかば', lat: 36.7884566, lon: 138.7947979, note: '餐廳' },
  takenoko: { map: 'naeba', cat: 'eat', name: '釜めし 筍', lat: 36.7882028, lon: 138.7952577, note: '居酒屋、釜飯' },
  toukichi: { map: 'naeba', cat: 'eat', name: '焼肉とうきち', lat: 36.7885261, lon: 138.7939635, note: '燒肉' },
  wakaki: { map: 'naeba', cat: 'eat', name: '若木食堂', lat: 36.7873602, lon: 138.796231, note: '拉麵、食堂' },

  kazusaya: { map: 'tokyo', cat: 'stay', name: 'Hotel Kazusaya（日本橋）', short: 'Kazusaya', lat: 35.68972, lon: 139.7746, note: '雙床、私人衛浴。離小傳馬町站近' },
  tosei: { map: 'tokyo', cat: 'stay', name: 'Tosei Hotel Cocone 上野御徒町', short: 'Tosei Cocone', lat: 35.70645, lon: 139.77315, note: '雙床、私人衛浴' },
  villa: { map: 'tokyo', cat: 'stay', name: 'Villa Fontaine 東京上野御徒町', short: 'Villa Fontaine', lat: 35.7054, lon: 139.7818, note: '雙床、私人衛浴' },
  lio: { map: 'tokyo', cat: 'stay', name: 'LIO HOTEL 東京日暮里', short: 'LIO', lat: 35.73147, lon: 139.7685, note: '雙床、附陽台' },
  ueno: { map: 'tokyo', cat: 'bus', name: '上野站', short: '上野', lat: 35.71378, lon: 139.77732, note: '新幹線到越後湯澤從這裡搭' },
  keisei: { map: 'tokyo', cat: 'bus', name: '京成上野站', short: '京成上野', lat: 35.7109, lon: 139.7735, note: 'Skyliner 終點站' },
  okachimachi: { map: 'tokyo', cat: 'bus', name: '御徒町站', short: '御徒町', lat: 35.70746, lon: 139.7745, note: 'JR 山手線、京濱東北線' },
  nippori: { map: 'tokyo', cat: 'bus', name: '日暮里站', short: '日暮里', lat: 35.72806, lon: 139.7708, note: 'Skyliner 停靠' },
  akihabara: { map: 'tokyo', cat: 'bus', name: '秋葉原站', short: '秋葉原', lat: 35.69834, lon: 139.77312, note: 'JR、日比谷線' },
  tokyo: { map: 'tokyo', cat: 'bus', name: '東京站', short: '東京', lat: 35.68124, lon: 139.76712, note: '新幹線、JR 各線' },
  kodenma: { map: 'tokyo', cat: 'bus', name: '小傳馬町站', short: '小傳馬町', lat: 35.69011, lon: 139.77795, note: '日比谷線，離 Kazusaya 最近' },
};

// 換飯店：把 place 改成上面的代號就好，行程、地圖、交通住宿會一起變
export const STAYS = [
  { from: '2027-02-19', to: '2027-02-20', place: 'kazusaya', status: 'tentative' },
  { from: '2027-02-20', to: '2027-02-24', place: 'musashi', status: 'tentative' },
  { from: '2027-02-24', to: '2027-02-25', place: 'villa', status: 'tentative' },
];

// 南越後交通 2026/12/11 改正。只放會搭的和後備的班次
export const BUSES = {
  up: {
    table: 'holiday', from: '越後湯澤站', to: '苗場王子飯店前', fare: 700,
    runs: [
      { dep: '13:10', arr: '13:48', type: '普通' },
      { dep: '13:35', arr: '14:20', type: '急行' },
      { dep: '14:15', arr: '15:00', type: '急行' },
      { dep: '14:25', arr: '15:03', type: '普通' },
    ],
  },
  down: {
    table: 'weekday', from: '苗場王子飯店前', to: '越後湯澤站', fare: 700,
    runs: [
      { dep: '14:15', arr: '14:58', type: '普通' },
      { dep: '16:10', arr: '16:55', type: '急行' },
      { dep: '16:35', arr: '17:20', type: '急行' },
      { dep: '16:50', arr: '17:33', type: '普通' },
    ],
  },
};
export const BUS_PDF = 'https://www.minamiechigo.co.jp/pdf/news/skibus-jikokuhyo.pdf';

export const DAYS = [
  {
    date: '2027-02-19', title: '飛東京', area: 'tokyo',
    items: [
      { time: '14:25', at: '15:25', end: '18:30', kind: 'flight', what: '酷航 TR874　桃園 → 成田', note: '起飛是台灣時間，抵達是日本時間。照近期班表，要跟訂位紀錄核對', status: 'todo' },
      { when: '入境後', kind: 'train', what: 'Skyliner　成田 → 京成上野', note: '來回票已買，約 45 分', place: 'keisei' },
    ],
  },
  {
    date: '2027-02-20', title: '上野到苗場', area: 'naeba',
    items: [
      { time: '11:02', end: '12:08', kind: 'train', what: '新幹線 たにがわ 85　上野 → 越後湯澤', note: '自由席 ¥6,160', place: 'ueno' },
      { time: '12:08', kind: 'food', what: '站前午餐、買零食', place: 'yuzawa' },
      { time: '13:10', end: '13:48', kind: 'bus', bus: 'up', what: '巴士　越後湯澤 → 苗場', note: '¥700，可以刷卡。車上不能換開大鈔', place: 'yuzawa' },
      { when: '下午', kind: 'do', what: '金六租雪具', note: '只收現金，要帶證件', place: 'kinroku' },
    ],
  },
  {
    date: '2027-02-21', title: '滑雪第一天', area: 'naeba', ski: true, note: '週日，人比平日多',
    items: [{ when: '全天', kind: 'ski', what: '滑雪', place: 'slope' }],
  },
  {
    date: '2027-02-22', title: '滑雪第二天', area: 'naeba', ski: true, note: '平日，三天裡人應該最少',
    items: [{ when: '全天', kind: 'ski', what: '滑雪', place: 'slope' }],
  },
  {
    date: '2027-02-23', title: '滑雪第三天', area: 'naeba', ski: true, note: '日本國定假日，人比較多',
    items: [
      { when: '全天', kind: 'ski', what: '滑雪', place: 'slope' },
      { when: '滑完', kind: 'do', what: '還雪具、收行李', note: '還的時間要跟金六確認', place: 'kinroku', status: 'todo' },
    ],
  },
  {
    date: '2027-02-24', title: '苗場回上野', area: 'naeba',
    items: [
      { when: '上午', kind: 'ski', what: '想滑的話可以再滑半天', note: '雪票和雪具都要另外加', place: 'slope' },
      { time: '14:15', end: '14:58', kind: 'bus', bus: 'down', what: '巴士　苗場 → 越後湯澤', note: '¥700，可以刷卡', place: 'busPrince' },
      { time: '15:12', end: '16:22', kind: 'train', what: '新幹線　越後湯澤 → 上野', place: 'yuzawa' },
    ],
  },
  {
    date: '2027-02-25', title: '回高雄', area: 'tokyo',
    items: [
      { when: '早上', kind: 'train', what: 'Skyliner　京成上野 → 成田', note: '來回票已買。國際線建議提早 2 小時到機場', place: 'keisei' },
      { time: '13:00', end: '16:40', kind: 'flight', what: '虎航 IT281　成田 → 高雄', note: '起飛是日本時間，抵達是台灣時間。照近期週四班表，要跟訂位紀錄核對', status: 'todo' },
    ],
  },
];

export const SKI = {
  ticket: { what: 'Mt.Naeba 1 日券 3 張', note: '一天一張，苗場和神樂都能滑。完美行買的，兌換方式出發前確認', status: 'todo' },
  night: { what: '夜滑', note: '預計開到 2027/3/21，每天幾點到幾點還沒查到', status: 'todo' },
  gondola: { what: 'ドラゴンドラ（往神樂）', note: '預計開到 2027/3/22。雪票含不含，出發前確認', status: 'todo' },
  lesson: { date: null, what: '教練課一天', note: '哪一天、找誰還沒決定', status: 'todo' },
  rental: { place: 'kinroku', what: '金六イレブン', lines: ['單板加雪靴一天 ¥3,500', '安全帽一天 ¥1,500', '雪靴 29 cm 以上一天加 ¥500', '只收現金，要帶證件'] },
  links: [
    { name: '雪況、雪道圖', url: 'https://www.princehotels.co.jp/ski/naeba/winter/coursemap/' },
    { name: '苗場官網', url: 'https://www.princehotels.co.jp/ski/naeba/' },
    { name: '神樂官網', url: 'https://www.princehotels.co.jp/ski/kagura/' },
    { name: '金六價目表', url: 'https://kin611.com/rental/price/' },
  ],
};

export const CONTACTS = [
  { name: '救護車、火災', tel: '119' },
  { name: '警察', tel: '110' },
  { name: '苗場滑雪場', tel: '025-789-4117', note: '8:00–17:00，夜滑期間到 20:30' },
  { name: '苗場王子大飯店', tel: '025-789-2211' },
  { name: '金六イレブン（中文）', tel: '080-4322-3726' },
  { name: '南越後交通 湯澤營業所', tel: '025-784-3321' },
  { name: '離雪場最近的診所', status: 'todo' },
  { name: '旅遊保險', status: 'todo' },
  { name: '駐日代表處急難救助', status: 'todo' },
];

export const CHECKLIST = [
  { id: 'own', name: '自己帶', items: ['護照', '雪衣、雪褲', '手套', '護目鏡', '保暖內層、雪襪', '日圓現金（金六只收現金）', '信用卡', '上網卡或漫遊', '充電器、行動電源', '防曬、護唇膏', '常備藥'] },
  { id: 'rent', name: '現場租', items: ['雪板', '雪靴', '安全帽'] },
  { id: 'buy', name: '要買', items: ['暖暖包', '零食（越後湯澤站前）'] },
];

export const MAPS = {
  naeba: {
    title: '苗場', img: 'assets/base_osm.jpg', bounds: { w: 138.745, e: 138.835, s: 36.775, n: 36.965 },
    detail: { img: 'assets/village_osm.jpg', bounds: { w: 138.7795, e: 138.8015, s: 36.7835, n: 36.7995 } },
    home: { lat: 36.7922, lon: 138.7903, zoom: 2.5 }, near: 2, eatFrom: 5, max: 16,
    hubs: ['slope', 'busPrince', 'busAsagai'], always: ['slope', 'busPrince', 'yuzawa'],
  },
  tokyo: {
    title: '東京上野', img: 'assets/tokyo_osm.jpg', bounds: { w: 139.748, e: 139.798, s: 35.672, n: 35.74 },
    home: { lat: 35.7018, lon: 139.778, zoom: 0.74 }, near: 0, eatFrom: 0, max: 6,
    hubs: ['ueno', 'keisei', 'nippori'], always: [],
  },
};
```

- [ ] **Step 4: 確認測試通過**

Run: `npm test`
Expected: PASS，16 個測試

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "行程資料：七天行程、班次、住宿、地點、清單"
```

---

### Task 3: 手機儲存和天氣

**Files:**
- Create: `js/store.js`、`js/weather.js`
- Test: `tests/store.test.js`、`tests/weather.test.js`

**Interfaces:**
- Produces:
  - `load(key, fallback)`、`save(key, value): boolean`、`isBroken(): boolean`
  - `loadWeather(store, fetcher?, now?): Promise<Weather | null>`，`Weather = { at, days, live }`，`days: { date, code, max, min, snow, wind }[]`
  - `weatherLine(weather, date): string`；`weather` 是 `undefined` 代表讀取中，`null` 代表沒有資料
  - `skyText(code): string`

- [ ] **Step 1: 寫會失敗的測試**

```js file=tests/store.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, isBroken } from '../js/store.js';

test('名稱都加上 naeba-，讀得回來；壞掉時用預設值並記下來', () => {
  const box = new Map();
  globalThis.localStorage = { getItem: k => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, v) };
  assert.deepEqual(load('checks', {}), {});
  assert.equal(save('checks', { a: 1 }), true);
  assert.deepEqual([...box.keys()], ['naeba-checks']);
  assert.deepEqual(load('checks', {}), { a: 1 });
  assert.equal(isBroken(), false);

  box.set('naeba-checks', '{壞掉');
  assert.deepEqual(load('checks', {}), {});
  assert.equal(isBroken(), true);

  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('滿了'); } };
  assert.equal(save('checks', {}), false);
});
```

```js file=tests/weather.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWeather, weatherLine, skyText } from '../js/weather.js';

const json = {
  daily: {
    time: ['2027-02-20', '2027-02-21'], weather_code: [73, 0],
    temperature_2m_max: [-1.4, 2.1], temperature_2m_min: [-8.6, -6], snowfall_sum: [12.3, 0], wind_speed_10m_max: [18.2, 9],
  },
};
const memory = () => { const m = {}; return { load: (k, f) => m[k] ?? f, save: (k, v) => { m[k] = v; return true; } }; };
const ok = async () => ({ ok: true, json: async () => json });
const fail = async () => { throw new Error('沒網路'); };

test('抓到就存起來，之後失敗會用上次的', async () => {
  const s = memory();
  assert.equal(await loadWeather(s, fail, 1), null);
  const a = await loadWeather(s, ok, 100);
  assert.equal(a.live, true);
  assert.equal(a.days[0].snow, 12.3);
  const b = await loadWeather(s, fail, 200);
  assert.equal(b.live, false);
  assert.equal(b.at, 100);
  const c = await loadWeather(s, async () => ({ ok: false, status: 500 }), 300);
  assert.equal(c.at, 100);
});

test('天氣文字', async () => {
  const w = await loadWeather(memory(), ok, 1);
  assert.equal(weatherLine(w, '2027-02-20'), '雪　-9 到 -1°C　降雪 12 cm　風 18 km/h');
  assert.equal(weatherLine(w, '2027-02-21'), '晴　-6 到 2°C　風 9 km/h');
  assert.equal(weatherLine(w, '2027-03-20'), '出發前 16 天才有預報');
  assert.equal(weatherLine(w, '2027-01-01'), '');
  assert.equal(weatherLine(null, '2027-02-20'), '目前沒有資料');
  assert.equal(weatherLine(undefined, '2027-02-20'), '讀取中');
  assert.equal(skyText(86), '雪');
});
```

- [ ] **Step 2: 確認測試失敗**

Run: `npm test`
Expected: FAIL，找不到 `store.js` 和 `weather.js`

- [ ] **Step 3: 寫程式**

```js file=js/store.js
// 手機裡的資料。同一個 GitHub 帳號的網頁共用儲存空間，所以名稱都加上 naeba-
const PREFIX = 'naeba-';
let broken = false;
export const isBroken = () => broken;

export function load(key, fallback) {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    broken = true;
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    broken = true;
    return false;
  }
}
```

```js file=js/weather.js
// 苗場山腳的預報（Open-Meteo，不用金鑰）。抓不到就用上次存的
const ENDPOINT = 'https://api.open-meteo.com/v1/forecast?latitude=36.795&longitude=138.786'
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max'
  + '&timezone=Asia%2FTokyo&forecast_days=16';

const toDays = ({ daily: d }) => d.time.map((date, i) => ({
  date, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
  snow: d.snowfall_sum[i], wind: d.wind_speed_10m_max[i],
}));

export async function loadWeather(store, fetcher = fetch, now = Date.now()) {
  try {
    const r = await fetcher(ENDPOINT, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const fresh = { at: now, days: toDays(await r.json()) };
    store.save('weather', fresh);
    return { ...fresh, live: true };
  } catch {
    const old = store.load('weather', null);
    return old && { ...old, live: false };
  }
}

export function skyText(c) {
  if (c === 0) return '晴';
  if (c <= 2) return '晴時多雲';
  if (c === 3) return '陰';
  if (c <= 48) return '霧';
  if (c <= 67) return '雨';
  if (c <= 77 || c === 85 || c === 86) return '雪';
  if (c <= 82) return '陣雨';
  return '雷雨';
}

export function weatherLine(w, date) {
  if (w === undefined) return '讀取中';
  if (!w) return '目前沒有資料';
  const d = w.days.find(x => x.date === date);
  if (!d) return date > w.days.at(-1).date ? '出發前 16 天才有預報' : '';
  const n = x => Math.round(x) + 0; // 避免出現 -0
  return [skyText(d.code), `${n(d.min)} 到 ${n(d.max)}°C`, d.snow >= 0.5 && `降雪 ${n(d.snow)} cm`, `風 ${n(d.wind)} km/h`]
    .filter(Boolean).join('　');
}
```

- [ ] **Step 4: 確認測試通過**

Run: `npm test`
Expected: PASS，19 個測試

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "手機儲存和天氣：抓不到時用上次的資料"
```

---

### Task 4: 外殼和行程分頁

**Files:**
- Create: `index.html`、`css/style.css`、`js/ui.js`、`js/app.js`、`js/views/trip.js`

**Interfaces:**
- Consumes: Task 1 到 3 的全部
- Produces:
  - 每個分頁 `export function render(root: HTMLElement, ctx: Ctx): void`
  - `Ctx = { today, time, day, setDay(date), weather, go(tab) }`
  - `app.js` 的 `VIEWS`：之後每做好一個分頁，就加一行 import 和一個項目
  - `ui.js`：`esc(s)`、`tag(status)`、`nav(place)`、`tel(number)`、`md(date)`、`week(date)`、`stamp(ms)`
  - 網址加 `?now=2027-02-20T09:00` 可以假裝是那個時間（日本時間），測試用

- [ ] **Step 1: 寫外殼**

```html file=index.html
<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>苗場滑雪 2027</title>
<meta name="robots" content="noindex">
<meta name="description" content="2027/2/19–2/25 苗場滑雪行程">
<meta name="theme-color" content="#F6F8F9">
<meta name="apple-mobile-web-app-title" content="苗場滑雪">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icon-180.png" type="image/png">
<link rel="apple-touch-icon" href="assets/icon-180.png">
<link rel="stylesheet" href="css/style.css">
<script type="module" src="js/app.js"></script>
</head>
<body>
<button id="update" type="button" hidden>有新版本，點一下更新</button>
<p id="offline" hidden>離線中，行程照常能看</p>
<main id="main"></main>
<nav id="tabs" aria-label="分頁"></nav>
<noscript>這個網頁需要開啟 JavaScript。</noscript>
</body>
</html>
```

- [ ] **Step 2: 寫樣式**

```css file=css/style.css
:root {
  color-scheme: light;
  --snow: #F6F8F9; --paper: #FFF; --ink: #1E2B37; --mute: #5E6B78; --line: #DCE3E8;
  --ice: #E4EEF4; --pine: #2F4A5A; --sun: #C9382E;
  --serif: "Hiragino Mincho ProN", "Songti TC", "Noto Serif TC", serif;
}
* { box-sizing: border-box; margin: 0; }
[hidden] { display: none !important; }
body { background: var(--snow); color: var(--ink); font: 16px/1.6 -apple-system, "PingFang TC", "Noto Sans TC", system-ui, sans-serif; -webkit-text-size-adjust: 100%; }
main { max-width: 640px; margin: 0 auto; padding: calc(env(safe-area-inset-top) + 16px) 16px calc(env(safe-area-inset-bottom) + 88px); }
h1, h2 { font-family: var(--serif); line-height: 1.3; }
h1 { font-size: 1.6rem; }
h2 { font-size: 1.15rem; margin: 26px 0 8px; }
p { color: var(--mute); font-size: .92rem; }
a { color: var(--pine); }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 3px solid #6FA3BF; outline-offset: 2px; }

#tabs { position: fixed; inset: auto 0 0; z-index: 10; display: flex; background: var(--paper); border-top: 1px solid var(--line); padding-bottom: env(safe-area-inset-bottom); }
#tabs a { flex: 1; padding: 15px 2px; text-align: center; text-decoration: none; color: var(--mute); font-size: .84rem; white-space: nowrap; }
#tabs a[aria-current] { color: var(--sun); font-weight: 700; box-shadow: inset 0 3px 0 var(--sun); }
#update { position: sticky; top: 0; z-index: 20; display: block; width: 100%; border: 0; background: var(--sun); color: #fff; padding: calc(env(safe-area-inset-top) + 12px) 12px 12px; }
#offline { text-align: center; background: var(--ice); color: var(--pine); padding: calc(env(safe-area-inset-top) + 4px) 8px 4px; font-size: .84rem; }

.days { display: flex; gap: 6px; margin: 14px 0; }
.days button { flex: 1; min-width: 0; padding: 7px 0; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); font-size: .86rem; line-height: 1.25; }
.days small { display: block; color: var(--mute); font-size: .72rem; }
.days button.ski { border-color: #E7B9B4; }
.days button[aria-pressed=true] { background: var(--pine); border-color: var(--pine); color: #fff; }
.days button[aria-pressed=true] small { color: #fff; }
.days button.today { box-shadow: inset 0 -3px 0 var(--sun); }

.card { background: var(--paper); border: 1px solid var(--line); border-radius: 14px; padding: 0 14px; }
.card + .card { margin-top: 10px; }
.row { display: flex; gap: 12px; align-items: flex-start; padding: 12px 0; border-top: 1px solid var(--line); }
.row:first-child { border-top: 0; }
.row .when { flex: none; width: 3.6em; font-weight: 700; color: var(--pine); font-variant-numeric: tabular-nums; }
.row .when small { display: block; font-weight: 400; font-size: .78rem; color: var(--mute); }
.row .what { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.row .what b { font-weight: 600; word-break: keep-all; }
.row.tight { padding: 8px 0; font-size: .88rem; }
.row.tight .when { width: 4.6em; }
.nb { white-space: nowrap; margin-right: .8em; }
.row .later { color: var(--sun); }
.row.next { margin: 0 -14px; padding: 12px 14px; background: #FFF4F2; box-shadow: inset 4px 0 0 var(--sun); }
.row.next + .row { border-top-color: transparent; }
.btn { flex: none; display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--pine); border-radius: 10px; background: var(--paper); color: var(--pine); text-decoration: none; font-size: .88rem; white-space: nowrap; }
.btn.solid { background: var(--pine); color: #fff; }
.btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.tag { display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 6px; font-style: normal; font-size: .74rem; vertical-align: 1px; background: var(--ice); color: var(--pine); }
.tag.q { background: #FBE9E7; color: #A32A21; }
.count { color: var(--sun); font-weight: 700; }
.fine { margin-top: 10px; font-size: .8rem; }

.seg { display: flex; gap: 8px; margin: 12px 0; }
.seg button { flex: 1; min-height: 42px; border: 1px solid var(--pine); border-radius: 10px; background: var(--paper); }
.seg button[aria-pressed=true] { background: var(--pine); color: #fff; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.chips button { min-height: 34px; padding: 0 12px; border: 1px solid var(--line); border-radius: 99px; background: var(--paper); font-size: .84rem; }
.chips button[aria-pressed=false] { opacity: .45; }
.chips i, .pin i { display: inline-block; border-radius: 50%; background: var(--c); }
.chips i { width: 10px; height: 10px; margin-right: 6px; }
.c-ski { --c: #3E8FB0; } .c-stay { --c: #C9382E; } .c-rent { --c: #2F4A5A; } .c-eat { --c: #B96F14; } .c-spa { --c: #7A6AA8; } .c-bus { --c: #1E2B37; }
.mapbox { position: relative; height: min(58vh, 520px); overflow: hidden; border: 1px solid var(--line); border-radius: 14px; background: #EEF2F4; touch-action: none; }
.mapin { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.mapin img { position: absolute; user-select: none; -webkit-user-drag: none; }
.pin { position: absolute; width: 32px; height: 32px; padding: 0; border: 0; background: none; transform: translate(-50%, -50%) scale(var(--k, 1)); }
.pin i { width: 20px; height: 20px; border: 2px solid #fff; box-shadow: 0 1px 4px rgba(0, 0, 0, .5); vertical-align: middle; }
.pin span { position: absolute; left: 28px; top: 7px; padding: 0 5px; border-radius: 5px; background: rgba(255, 255, 255, .92); font-size: 12px; line-height: 18px; white-space: nowrap; pointer-events: none; }
.pin[aria-pressed=true] { z-index: 3; }
.pin[aria-pressed=true] i { width: 28px; height: 28px; }

.check { display: flex; align-items: center; gap: 12px; min-height: 46px; border-top: 1px solid var(--line); }
.check:first-child { border-top: 0; }
.check input { width: 22px; height: 22px; accent-color: var(--pine); flex: none; }
.check label { flex: 1; padding: 8px 0; }
.check input:checked + label { color: var(--mute); text-decoration: line-through; }
.x { border: 0; background: none; min-width: 44px; min-height: 44px; color: var(--mute); }
form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 14px 0; }
form .wide { grid-column: 1 / -1; }
form label { font-size: .82rem; color: var(--mute); }
form input, form select { display: block; width: 100%; min-height: 44px; padding: 0 10px; border: 1px solid #B9C5CE; border-radius: 10px; background: var(--paper); font-size: 16px; color: var(--ink); }
.err { grid-column: 1 / -1; color: #A32A21; }
.sum { color: var(--ink); font-family: var(--serif); font-size: 1.9rem; font-weight: 700; }
.amt { flex: none; font-variant-numeric: tabular-nums; }
```

- [ ] **Step 3: 寫共用零件和分頁切換**

```js file=js/ui.js
// 各分頁共用的小零件
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ENT[c]);
export const tag = s => (s === 'tentative' ? '<em class="tag">暫定</em>' : s === 'todo' ? '<em class="tag q">待確認</em>' : '');
export const nav = p => `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" aria-label="導航到 ${esc(p.name)}">導航</a>`;
export const tel = n => `<a class="btn" href="tel:${n.replace(/-/g, '')}">${n}</a>`;
export const md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
export const week = d => '日一二三四五六'[new Date(d + 'T00:00:00Z').getUTCDay()];
export const stamp = ms => new Date(ms).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
```

```js file=js/app.js
import { TRIP } from './data.js';
import { jpToday, jpTime, pickDay } from './logic.js';
import { loadWeather } from './weather.js';
import * as store from './store.js';
import * as trip from './views/trip.js';

const VIEWS = {
  trip: ['行程', trip],
};

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const now = () => (params.get('now') ? new Date(params.get('now') + ':00+09:00') : new Date());

const ctx = {
  today: jpToday(now()), time: jpTime(now()), day: null, weather: undefined,
  setDay(d) { ctx.day = d; show(); },
  go(tab) { location.hash = tab; },
};
ctx.day = pickDay(ctx.today, TRIP.start, TRIP.end);

const current = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'trip');
function show() {
  const tab = current();
  $('#tabs').innerHTML = Object.entries(VIEWS)
    .map(([id, [name]]) => `<a href="#${id}"${id === tab ? ' aria-current="page"' : ''}>${name}</a>`).join('');
  VIEWS[tab][1].render($('#main'), ctx);
}
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });

const net = () => { $('#offline').hidden = navigator.onLine; };
addEventListener('online', net);
addEventListener('offline', net);

async function refreshWeather() {
  ctx.weather = await loadWeather(store);
  if (['trip', 'snow'].includes(current())) show();
}

// 從背景回到 App：跨日就跳到新的一天
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const today = jpToday(now());
  if (today !== ctx.today) ctx.day = pickDay(today, TRIP.start, TRIP.end);
  ctx.today = today;
  ctx.time = jpTime(now());
  if (current() === 'trip') show();
});

async function setupOffline() {
  if (!('serviceWorker' in navigator)) return;
  // 本機開發時不存檔，免得看到舊畫面；要測離線就加 ?sw
  if (['localhost', '127.0.0.1'].includes(location.hostname) && !params.has('sw')) return;
  const sw = navigator.serviceWorker;
  let had = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  const reg = await sw.register('sw.js');
  const offer = () => { if (reg.waiting && sw.controller) $('#update').hidden = false; };
  $('#update').onclick = () => reg.waiting?.postMessage('update');
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', offer));
  offer();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
}

show();
net();
refreshWeather();
setupOffline().catch(() => {});
```

- [ ] **Step 4: 寫行程分頁**

```js file=js/views/trip.js
import { DAYS, PLACES, STAYS, BUSES, SKI, TRIP } from '../data.js';
import { laterRuns, stayOn, nextIndex, daysBetween } from '../logic.js';
import { weatherLine } from '../weather.js';
import { tag, nav, md, week } from '../ui.js';

const row = ({ when, what, note, later, place, status, next }) => `
  <div class="row${next ? ' next' : ''}">
    <div class="when">${when}</div>
    <div class="what"><b>${what}</b>${tag(status)}${note ? `<p>${note}</p>` : ''}${later ? `<p class="later">${later}</p>` : ''}</div>
    ${place ? nav(place) : ''}
  </div>`;

function itemRow(it, next) {
  const later = it.bus ? laterRuns(BUSES[it.bus].runs, it.time) : [];
  return row({
    when: (it.time || it.when) + (it.end ? `<small>到 ${it.end}</small>` : ''), what: it.what, note: it.note, next, status: it.status,
    later: later.length ? '沒趕上：' + later.map(r => `${r.dep} ${r.type}`).join('、') : '',
    place: it.place && PLACES[it.place],
  });
}

export function render(root, ctx) {
  const day = DAYS.find(d => d.date === ctx.day);
  const next = day.date === ctx.today ? nextIndex(day.items, ctx.time) : -1;
  const left = daysBetween(ctx.today, TRIP.start);
  const stay = stayOn(day.date, STAYS);
  const rows = day.items.map((it, i) => itemRow(it, i === next));

  if (day.ski) {
    const count = cat => Object.values(PLACES).filter(p => p.map === 'naeba' && p.cat === cat).length;
    if (SKI.lesson.date === day.date) rows.push(row({ when: '教練', ...SKI.lesson }));
    rows.push(row({ when: '雪票', ...SKI.ticket }), row({ when: '晚上', ...SKI.night }));
    rows.push(`<div class="row"><div class="when">附近</div><div class="what"><b>餐廳 ${count('eat')} 間、溫泉 ${count('spa')} 處</b></div><a class="btn" href="#map">看地圖</a></div>`);
  }
  if (stay) rows.push(row({ when: '住', what: PLACES[stay.place].name, note: stay.note || PLACES[stay.place].note, place: PLACES[stay.place], status: stay.status }));

  root.innerHTML = `
    <h1>${TRIP.title}</h1>
    ${left > 0 ? `<p>還有 <span class="count">${left}</span> 天出發</p>` : ''}
    <div class="days">${DAYS.map(d => `<button type="button" data-d="${d.date}" aria-pressed="${d === day}" class="${d.ski ? 'ski ' : ''}${d.date === ctx.today ? 'today' : ''}">${md(d.date)}<small>${week(d.date)}</small></button>`).join('')}</div>
    <h2>${md(day.date)}（${week(day.date)}）${day.title}</h2>
    ${day.note ? `<p>${day.note}</p>` : ''}
    ${day.area === 'naeba' ? `<p>苗場天氣：${weatherLine(ctx.weather, day.date) || '沒有這天的資料'}</p>` : ''}
    <div class="card" style="margin-top:10px">${rows.join('')}</div>`;
  root.querySelector('.days').onclick = e => {
    const b = e.target.closest('button');
    if (b) ctx.setDay(b.dataset.d);
  };
}
```

- [ ] **Step 5: 用瀏覽器檢查**

Run: `npm run preview`，用 iPhone 大小（390×844）打開下面的網址。
- `http://127.0.0.1:5190/`：停在 2/19，顯示倒數天數
- `http://127.0.0.1:5190/?now=2027-02-20T12:30`：停在 2/20，13:10 那班巴士被標出來，下面有「沒趕上：13:35 急行、14:15 急行、14:25 普通」
- `http://127.0.0.1:5190/?now=2027-02-22T09:00`：滑雪日，有雪票、夜滑、餐廳
- `http://127.0.0.1:5190/?now=2027-03-10T09:00`：停在 2/25

Expected: 沒有橫向捲動，console 沒有錯誤（`manifest.webmanifest` 和圖示的 404 到 Task 8 才會消失）

- [ ] **Step 6: Commit**

```bash
npm test && git add -A && git commit -m "行程分頁：打開直接到當天，標出下一件事"
```

---

### Task 5: 雪場和交通住宿分頁

**Files:**
- Create: `js/views/snow.js`、`js/views/move.js`
- Modify: `js/app.js`（import 和 `VIEWS`）

**Interfaces:**
- Consumes: `SKI`、`CONTACTS`、`BUSES`、`BUS_PDF`、`STAYS`、`DAYS`、`weatherLine`、`ui.js`
- Produces: `snow.render`、`move.render`

- [ ] **Step 1: 寫雪場分頁**

```js file=js/views/snow.js
import { SKI, CONTACTS, PLACES, DAYS } from '../data.js';
import { weatherLine } from '../weather.js';
import { tag, nav, tel, md, week, stamp } from '../ui.js';

const info = x => `<div class="row"><div class="what"><b>${x.what}</b>${tag(x.status)}<p>${x.note}</p></div></div>`;

function weather(w) {
  if (!w) return `<p>${weatherLine(w, '')}</p>`;
  // 預報涵蓋旅程就只列旅程那幾天，否則列最近 7 天
  const trip = new Set(DAYS.map(d => d.date));
  const mine = w.days.filter(d => trip.has(d.date));
  const list = mine.length ? mine : w.days.slice(0, 7);
  return `<div class="card">${list.map(d => `<div class="row tight"><div class="when">${md(d.date)} ${week(d.date)}</div><div class="what">${weatherLine(w, d.date).split('　').map(t => `<span class="nb">${t}</span>`).join('<wbr>')}</div></div>`).join('')}</div>
    <p class="fine">${w.live ? '' : '現在抓不到新的，這是上次的資料。'}更新時間 ${stamp(w.at)}。這是山腳的預報估計，不是雪場公告的雪況。資料：Open-Meteo</p>`;
}

export function render(root, ctx) {
  const shop = PLACES[SKI.rental.place];
  const lesson = SKI.lesson.date ? { ...SKI.lesson, what: `${SKI.lesson.what}（${md(SKI.lesson.date)}）` } : SKI.lesson;
  root.innerHTML = `
    <h1>雪場</h1>
    <div class="btns">${SKI.links.map(l => `<a class="btn" href="${l.url}" target="_blank" rel="noopener">${l.name}</a>`).join('')}</div>
    <h2>天氣</h2>${weather(ctx.weather)}
    <h2>滑雪</h2><div class="card">${[SKI.ticket, lesson, SKI.night, SKI.gondola].map(info).join('')}</div>
    <h2>租雪具</h2>
    <div class="card"><div class="row"><div class="what"><b>${SKI.rental.what}</b>${SKI.rental.lines.map(l => `<p>${l}</p>`).join('')}<div class="btns">${tel(shop.tel)}${nav(shop)}</div></div></div></div>
    <h2>緊急聯絡</h2>
    <div class="card">${CONTACTS.map(c => `<div class="row"><div class="what"><b>${c.name}</b>${tag(c.status)}${c.note ? `<p>${c.note}</p>` : ''}</div>${c.tel ? tel(c.tel) : ''}</div>`).join('')}</div>`;
}
```

- [ ] **Step 2: 寫交通住宿分頁**

```js file=js/views/move.js
import { DAYS, STAYS, BUSES, BUS_PDF, PLACES } from '../data.js';
import { tag, nav, tel, md } from '../ui.js';

const RIDES = ['flight', 'train', 'bus'];
const TABLE = { holiday: '假日班表', weekday: '平日班表' };

export function render(root) {
  const rides = DAYS.flatMap(d => d.items.filter(i => RIDES.includes(i.kind)).map(i => ({ ...i, date: d.date })));
  root.innerHTML = `
    <h1>交通住宿</h1>
    <h2>住哪裡</h2>
    <div class="card">${STAYS.map(s => {
      const p = PLACES[s.place];
      return `<div class="row"><div class="when">${md(s.from)}<small>到 ${md(s.to)}</small></div><div class="what"><b>${p.name}</b>${tag(s.status)}<p>${s.note || p.note}</p>${p.tel ? `<div class="btns">${tel(p.tel)}</div>` : ''}</div>${nav(p)}</div>`;
    }).join('')}</div>
    <h2>搭車搭飛機</h2>
    <div class="card">${rides.map(r => `<div class="row"><div class="when">${md(r.date)}<small>${r.time || r.when}</small>${r.end ? `<small>到 ${r.end}</small>` : ''}</div><div class="what"><b>${r.what}</b>${tag(r.status)}${r.note ? `<p>${r.note}</p>` : ''}</div></div>`).join('')}</div>
    <h2>巴士班次</h2>
    ${Object.values(BUSES).map(b => `<div class="card"><div class="row"><div class="what"><b>${b.from} → ${b.to}</b><p>${TABLE[b.table]}，¥${b.fare}</p>${b.runs.map(r => `<p>${r.dep} → ${r.arr}　${r.type}</p>`).join('')}</div></div></div>`).join('')}
    <div class="btns"><a class="btn" href="${BUS_PDF}" target="_blank" rel="noopener">官方完整時刻表</a></div>
    <p class="fine">只列會搭的和後備的班次。大雪時可能誤點或停駛，當天以現場公告為準。</p>`;
}
```

- [ ] **Step 3: 加進分頁**

`js/app.js`，把 `import * as trip from './views/trip.js';` 那行和 `VIEWS` 改成：

```js
import * as trip from './views/trip.js';
import * as snow from './views/snow.js';
import * as move from './views/move.js';

const VIEWS = {
  trip: ['行程', trip],
  snow: ['雪場', snow],
  move: ['交通住宿', move],
};
```

- [ ] **Step 4: 用瀏覽器檢查**

打開 `#snow` 和 `#move`。Expected: 天氣有 7 天資料和更新時間；待確認的項目有紅色標籤；電話按鈕的連結是 `tel:` 開頭；三段住宿都標「暫定」。

- [ ] **Step 5: Commit**

```bash
npm test && git add -A && git commit -m "雪場和交通住宿分頁"
```

---

### Task 6: 地圖分頁

**Files:**
- Create: `js/map.js`、`js/views/map.js`
- Modify: `js/app.js`（import 和 `VIEWS`）
- 已經有：`assets/base_osm.jpg`、`assets/village_osm.jpg`、`assets/tokyo_osm.jpg`

**Interfaces:**
- Consumes: `project`、`aspect`、`metres`、`MAPS`、`PLACES`、`CATS`、`STAYS`
- Produces: `createMap(box, cfg, pins, onPick): { zoom(f), all(), home(), toggle(cat): boolean }`，`pins` 是加了 `id` 的 `PLACES` 項目

- [ ] **Step 1: 寫地圖引擎**

```js file=js/map.js
import { project, aspect } from './logic.js';

const W = 1000;

export function createMap(box, cfg, pins, onPick) {
  const H = W * aspect(cfg.bounds);
  const inner = document.createElement('div');
  inner.className = 'mapin';
  inner.style.width = W + 'px';
  inner.style.height = H + 'px';

  const addImage = (src, b) => {
    const a = project(cfg.bounds, b.n, b.w), c = project(cfg.bounds, b.s, b.e);
    const img = new Image();
    img.src = src;
    img.alt = '';
    img.draggable = false;
    img.style.cssText = `left:${a.x * 100}%;top:${a.y * 100}%;width:${(c.x - a.x) * 100}%;height:${(c.y - a.y) * 100}%`;
    inner.append(img);
  };
  addImage(cfg.img, cfg.bounds);
  if (cfg.detail) addImage(cfg.detail.img, cfg.detail.bounds);

  let s = 1, tx = 0, ty = 0, moved = false, picked = null;
  const off = new Set();
  const marks = pins.map(p => {
    const at = project(cfg.bounds, p.lat, p.lon);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pin c-' + p.cat;
    b.style.left = at.x * 100 + '%';
    b.style.top = at.y * 100 + '%';
    b.setAttribute('aria-label', p.name);
    b.setAttribute('aria-pressed', 'false');
    b.append(document.createElement('i'));
    if (p.short) {
      const t = document.createElement('span');
      t.textContent = p.short;
      b.append(t);
    }
    b.onclick = () => {
      if (moved) return;
      picked = p.id;
      apply();
      onPick(p);
    };
    inner.append(b);
    return { p, b };
  });
  box.replaceChildren(inner);

  // 縮得很小時只留主要地點，餐廳和次要地點（minor）放大一點才出現
  const visible = p => !off.has(p.cat) && (p.id === picked || cfg.always.includes(p.id) || (s >= cfg.near && ((p.cat !== 'eat' && !p.minor) || s >= cfg.eatFrom)));
  const clamp = (t, size, view) => (size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, t)));

  function apply() {
    const vw = box.clientWidth, vh = box.clientHeight;
    s = Math.min(cfg.max, Math.max(Math.min(vw / W, vh / H), s));
    tx = clamp(tx, W * s, vw);
    ty = clamp(ty, H * s, vh);
    inner.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    inner.style.setProperty('--k', 1 / s);
    for (const { p, b } of marks) {
      b.hidden = !visible(p);
      b.setAttribute('aria-pressed', String(p.id === picked));
    }
  }
  function zoomAt(f, x, y) {
    const before = s;
    s *= f;
    s = Math.min(cfg.max, Math.max(Math.min(box.clientWidth / W, box.clientHeight / H), s));
    tx = x - ((x - tx) * s) / before;
    ty = y - ((y - ty) * s) / before;
    apply();
  }
  function home() {
    const at = project(cfg.bounds, cfg.home.lat, cfg.home.lon);
    s = cfg.home.zoom;
    tx = box.clientWidth / 2 - at.x * W * s;
    ty = box.clientHeight / 2 - at.y * H * s;
    apply();
  }

  const fingers = new Map();
  let start = null, pinch = null;
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const begin = () => {
    const f = [...fingers.values()];
    start = f.length === 1 ? { at: f[0], tx, ty } : null;
    pinch = f.length === 2 ? gap(f) : null;
  };
  box.addEventListener('pointerdown', e => {
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, local(e));
    begin();
  });
  box.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, local(e));
    const f = [...fingers.values()];
    if (pinch) {
      moved = true;
      const d = gap(f);
      zoomAt(d / pinch, (f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2);
      pinch = d;
    } else if (start) {
      const dx = f[0][0] - start.at[0], dy = f[0][1] - start.at[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) box.setPointerCapture(e.pointerId); // 開始拖才接管，不然點不到圖示
      moved = true;
      tx = start.tx + dx;
      ty = start.ty + dy;
      apply();
    }
  });
  const end = e => { fingers.delete(e.pointerId); begin(); };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(t, end);
  box.addEventListener('wheel', e => {
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0015), ...local(e));
  }, { passive: false });

  home();
  return {
    home,
    zoom: f => zoomAt(f, box.clientWidth / 2, box.clientHeight / 2),
    all() { s = 0; apply(); },
    toggle(cat) { off.has(cat) ? off.delete(cat) : off.add(cat); apply(); return !off.has(cat); },
  };
}
```

- [ ] **Step 2: 寫地圖分頁**

```js file=js/views/map.js
import { MAPS, PLACES, CATS, STAYS } from '../data.js';
import { metres } from '../logic.js';
import { createMap } from '../map.js';
import { nav, tel } from '../ui.js';

let which = 'naeba';
const HINT = '<p>點地圖上的圓點，會顯示距離和導航。</p>';
const far = m => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m');

function details(p, cfg) {
  const lines = cfg.hubs.filter(id => id !== p.id).map(id => {
    const m = metres(p, PLACES[id]);
    // 走路時間：直線乘 1.3，每分鐘 75 公尺
    return `<p>到${PLACES[id].short}　直線 ${far(m)}${m < 2500 ? `，走路約 ${Math.max(1, Math.round((m * 1.3) / 75))} 分` : ''}</p>`;
  });
  return `<div class="card"><div class="row"><div class="what"><b>${p.name}</b><p>${p.note}</p>${lines.join('')}<div class="btns">${nav(p)}${p.tel ? tel(p.tel) : ''}</div></div></div></div>`;
}

export function render(root, ctx) {
  const cfg = MAPS[which];
  const chosen = new Set(STAYS.map(s => s.place)); // 住宿只標已選的
  const pins = Object.entries(PLACES).map(([id, p]) => ({ id, ...p }))
    .filter(p => p.map === which && (p.cat !== 'stay' || chosen.has(p.id)));
  const cats = Object.keys(CATS).filter(c => pins.some(p => p.cat === c));
  root.innerHTML = `
    <h1>地圖</h1>
    <div class="seg">${Object.entries(MAPS).map(([id, m]) => `<button type="button" data-m="${id}" aria-pressed="${id === which}">${m.title}</button>`).join('')}</div>
    <div class="chips">${cats.map(c => `<button type="button" class="c-${c}" data-c="${c}" aria-pressed="true"><i></i>${CATS[c]}</button>`).join('')}</div>
    <div class="mapbox"></div>
    <div class="btns">
      <button class="btn" type="button" data-z="1.6" aria-label="放大">＋</button>
      <button class="btn" type="button" data-z="0.625" aria-label="縮小">－</button>
      <button class="btn" type="button" data-a="home">${which === 'naeba' ? '苗場小街' : '上野一帶'}</button>
      <button class="btn" type="button" data-a="all">看全部</button>
    </div>
    <div id="place" style="margin-top:12px">${HINT}</div>
    <p class="fine">底圖：© OpenStreetMap contributors。距離是直線，雪地走路會更久。餐廳有沒有營業，出發前再確認。</p>`;
  const map = createMap(root.querySelector('.mapbox'), cfg, pins, p => { root.querySelector('#place').innerHTML = details(p, cfg); });
  root.querySelector('.seg').onclick = e => {
    const b = e.target.closest('button');
    if (b) { which = b.dataset.m; render(root, ctx); }
  };
  root.querySelector('.chips').onclick = e => {
    const b = e.target.closest('button');
    if (b) b.setAttribute('aria-pressed', String(map.toggle(b.dataset.c)));
  };
  root.querySelector('.btns').onclick = e => {
    const { z, a } = e.target.dataset;
    if (z) map.zoom(+z);
    if (a) map[a]();
  };
}
```

- [ ] **Step 3: 加進分頁**

`js/app.js`，import 加一行，`VIEWS` 改成：

```js
import * as trip from './views/trip.js';
import * as snow from './views/snow.js';
import * as map from './views/map.js';
import * as move from './views/move.js';

const VIEWS = {
  trip: ['行程', trip],
  snow: ['雪場', snow],
  map: ['地圖', map],
  move: ['交通住宿', move],
};
```

- [ ] **Step 4: 用瀏覽器檢查**

打開 `#map`。Expected:
- 苗場圖停在小街，圓點落在底圖對應的建築上；「看全部」看得到越後湯澤站
- 點「武藏」顯示到雪場、王子飯店前、浅貝下的距離
- 放大之後餐廳出現；關掉「吃飯」就消失
- 拖曳後放開，不會誤點到圖示
- 切到東京上野，Kazusaya 和 Villa Fontaine 都在，沒選的飯店不在

- [ ] **Step 5: Commit**

```bash
npm test && git add -A && git commit -m "地圖分頁：拖曳、縮放、分類篩選、距離"
```

---

### Task 7: 清單記帳分頁

**Files:**
- Create: `js/views/list.js`
- Modify: `js/app.js`（import 和 `VIEWS`）

**Interfaces:**
- Consumes: `CHECKLIST`、`DAYS`、`TRIP`、`load`、`save`、`isBroken`、`parseAmount`、`toTwd`、`sumLedger`、`esc`
- Produces: `list.render`。手機裡存三份：`checks: { [group:text]: true }`、`extra: { [group]: string[] }`、`ledger: { id, date, what, amount, cur, cat }[]`，以及 `rate: number`

- [ ] **Step 1: 寫分頁**

```js file=js/views/list.js
import { CHECKLIST, DAYS, TRIP } from '../data.js';
import { load, save, isBroken } from '../store.js';
import { parseAmount, toTwd, sumLedger } from '../logic.js';
import { esc, md, week } from '../ui.js';

let part = 'check';
let failed = false;
const KINDS = ['吃飯', '交通', '雪場', '購物', '其他'];
const money = n => Math.round(n).toLocaleString('en-US');
const keep = (key, value) => { failed = !save(key, value); };

function checkHtml() {
  const done = load('checks', {}), extra = load('extra', {});
  return CHECKLIST.map(g => {
    const mine = extra[g.id] || [];
    const all = [...g.items, ...mine];
    const n = all.filter(t => done[`${g.id}:${t}`]).length;
    return `<h2>${g.name}（${n}/${all.length}）</h2><div class="card">
      ${all.map((t, i) => {
        const own = i >= g.items.length;
        return `<div class="check"><input type="checkbox" id="${g.id}${i}" data-k="${esc(`${g.id}:${t}`)}"${done[`${g.id}:${t}`] ? ' checked' : ''}><label for="${g.id}${i}">${esc(t)}</label>${own ? `<button class="x" type="button" data-g="${g.id}" data-i="${i - g.items.length}" aria-label="刪除 ${esc(t)}">刪除</button>` : ''}</div>`;
      }).join('')}
      <form data-add="${g.id}"><label class="wide">新增一項<input name="t" maxlength="40" autocomplete="off"></label><button class="btn wide" type="submit">加入</button></form>
    </div>`;
  }).join('');
}

function ledgerHtml(ctx, error, draft = {}) {
  const list = load('ledger', []), rate = load('rate', TRIP.rate);
  const { total, byDay } = sumLedger(list, rate);
  const v = k => esc(draft[k] ?? '');
  return `
    <h2>總計</h2><p class="sum">NT$ ${money(total)}</p>
    <div class="card"><form id="add">
      <label>日期<select name="date">${DAYS.map(d => `<option value="${d.date}"${d.date === (draft.date || ctx.day) ? ' selected' : ''}>${md(d.date)}（${week(d.date)}）</option>`).join('')}</select></label>
      <label>分類<select name="cat">${KINDS.map(k => `<option${k === draft.cat ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="wide">項目<input name="what" maxlength="40" autocomplete="off" value="${v('what')}"></label>
      <label>金額<input name="amount" inputmode="decimal" autocomplete="off" value="${v('amount')}"></label>
      <label>幣別<select name="cur"><option value="JPY">日圓</option><option value="TWD"${draft.cur === 'TWD' ? ' selected' : ''}>台幣</option></select></label>
      ${error ? `<p class="err" role="alert">${error}</p>` : ''}
      <button class="btn solid wide" type="submit">記一筆</button>
    </form></div>
    ${Object.keys(byDay).sort().map(d => `<h2>${md(d)}（${week(d)}）NT$ ${money(byDay[d])}</h2><div class="card">${list.filter(x => x.date === d).map(x => `
      <div class="row"><div class="what"><b>${esc(x.what)}</b><p>${esc(x.cat)}${x.cur === 'JPY' ? `，約 NT$ ${money(toTwd(x, rate))}` : ''}</p></div>
      <div class="amt">${x.cur === 'JPY' ? '¥' : 'NT$ '}${money(x.amount)}</div><button class="x" type="button" data-del="${x.id}" aria-label="刪除 ${esc(x.what)}">刪除</button></div>`).join('')}</div>`).join('')}
    <h2>匯率</h2><div class="card"><form id="rate"><label class="wide">1 日圓等於多少台幣<input name="r" inputmode="decimal" value="${rate}"></label><button class="btn wide" type="submit">更新匯率</button></form></div>`;
}

export function render(root, ctx, error, draft) {
  const again = (e, d) => render(root, ctx, e, d);
  root.innerHTML = `
    <h1>清單記帳</h1>
    <div class="seg"><button type="button" data-p="check" aria-pressed="${part === 'check'}">清單</button><button type="button" data-p="ledger" aria-pressed="${part === 'ledger'}">記帳</button></div>
    ${part === 'check' ? checkHtml() : ledgerHtml(ctx, error, draft)}
    ${failed || isBroken() ? '<p class="err" role="alert">這支手機的儲存空間讀寫不了，剛才的內容可能沒有存到。行程照常能看。</p>' : ''}
    <p class="fine">只存在這支手機，不會同步給旅伴。刪掉主畫面的 App，資料可能會一起消失。</p>`;

  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.p) { part = b.dataset.p; again(); }
    if (b.dataset.g) {
      const extra = load('extra', {}), done = load('checks', {});
      const [text] = extra[b.dataset.g].splice(+b.dataset.i, 1);
      delete done[`${b.dataset.g}:${text}`];
      keep('extra', extra);
      keep('checks', done);
      again();
    }
    if (b.dataset.del && confirm('要刪除這筆嗎？')) {
      keep('ledger', load('ledger', []).filter(x => x.id !== b.dataset.del));
      again();
    }
  };
  root.onchange = e => {
    if (!e.target.dataset.k) return;
    const done = load('checks', {});
    if (e.target.checked) done[e.target.dataset.k] = true;
    else delete done[e.target.dataset.k];
    keep('checks', done);
    again();
  };
  root.onsubmit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (e.target.dataset.add) {
      const id = e.target.dataset.add, text = f.t.trim();
      const extra = load('extra', {});
      const all = [...CHECKLIST.find(g => g.id === id).items, ...(extra[id] || [])];
      if (!text || all.includes(text)) return;
      (extra[id] ||= []).push(text);
      keep('extra', extra);
      again();
    } else if (e.target.id === 'rate') {
      const r = parseAmount(f.r);
      if (!r) return again('匯率要填大於 0 的數字。');
      keep('rate', r);
      again();
    } else {
      const amount = parseAmount(f.amount);
      if (!f.what.trim()) return again('請填項目。', f);
      if (!amount) return again('金額要填大於 0 的數字。', f);
      keep('ledger', [...load('ledger', []), { id: Date.now().toString(36), date: f.date, what: f.what.trim(), amount, cur: f.cur, cat: f.cat }]);
      again(undefined, { date: f.date, cat: f.cat, cur: f.cur });
    }
  };
}
```

- [ ] **Step 2: 加進分頁，切換時清掉上一頁的事件**

`js/app.js`，import 和 `VIEWS` 改成：

```js
import * as trip from './views/trip.js';
import * as snow from './views/snow.js';
import * as map from './views/map.js';
import * as move from './views/move.js';
import * as list from './views/list.js';

const VIEWS = {
  trip: ['行程', trip],
  snow: ['雪場', snow],
  map: ['地圖', map],
  move: ['交通住宿', move],
  list: ['清單記帳', list],
};
```

`show()` 裡，把 `VIEWS[tab][1].render($('#main'), ctx);` 改成：

```js
  const root = $('#main');
  root.onclick = root.onchange = root.onsubmit = null;
  VIEWS[tab][1].render(root, ctx);
```

- [ ] **Step 3: 用瀏覽器檢查**

打開 `#list`。Expected:
- 勾「護照」、重新整理後還是勾著，數字變成 1/11
- 新增「行李秤」會出現；輸入 `<b>x</b>` 會原樣顯示，不會變粗體
- 記帳輸入 `abc` 出現「金額要填大於 0 的數字」，其他欄位不會被清掉
- 記 ¥1,000 和 NT$ 90，總計顯示 NT$ 300
- 切到行程再切回來，每個按鈕都還能用

- [ ] **Step 4: Commit**

```bash
npm test && git add -A && git commit -m "清單記帳分頁：只存在自己的手機"
```

---

### Task 8: 加入主畫面和離線

**Files:**
- Create: `manifest.webmanifest`、`sw.js`、`scripts/stamp.mjs`、`assets/icon-180.png`、`assets/icon-512.png`
- Test: `tests/offline.test.js`

**Interfaces:**
- Consumes: `app.js` 的 `setupOffline`（送出 `'update'` 訊息）
- Produces: `listed(swText): string[]`、`stampOf(swText): string`；`npm run stamp` 會改寫 `sw.js` 的 `VERSION`

- [ ] **Step 1: 寫會失敗的測試**

```js file=tests/offline.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { listed, stampOf } from '../scripts/stamp.mjs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const walk = dir => readdirSync(new URL(dir, root), { withFileTypes: true })
  .filter(e => !e.name.startsWith('.'))
  .flatMap(e => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [dir + e.name]));

test('離線清單和實際檔案一致', () => {
  const want = ['./', 'index.html', 'manifest.webmanifest', ...walk('css/'), ...walk('js/'), ...walk('assets/')];
  assert.deepEqual(listed(read('sw.js')).sort(), want.sort());
});

test('改了內容就要重算版本號（執行 npm run stamp）', () => {
  const sw = read('sw.js');
  assert.equal(sw.match(/const VERSION = '([^']*)'/)[1], stampOf(sw));
});

test('主畫面設定指到存在的圖示', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});
```

- [ ] **Step 2: 確認測試失敗**

Run: `npm test`
Expected: FAIL，找不到 `scripts/stamp.mjs`

- [ ] **Step 3: 寫離線存檔**

```json file=manifest.webmanifest
{
  "name": "苗場滑雪 2027",
  "short_name": "苗場滑雪",
  "start_url": "./index.html",
  "scope": "./",
  "display": "standalone",
  "background_color": "#F6F8F9",
  "theme_color": "#F6F8F9",
  "lang": "zh-Hant-TW",
  "icons": [
    { "src": "assets/icon-180.png", "sizes": "180x180", "type": "image/png" },
    { "src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

```js file=sw.js
// 離線存檔。VERSION 由 npm run stamp 依內容算出來，不要手動改
const VERSION = 'naeba-0';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/data.js',
  'js/logic.js',
  'js/map.js',
  'js/store.js',
  'js/ui.js',
  'js/weather.js',
  'js/views/list.js',
  'js/views/map.js',
  'js/views/move.js',
  'js/views/snow.js',
  'js/views/trip.js',
  'assets/base_osm.jpg',
  'assets/icon-180.png',
  'assets/icon-512.png',
  'assets/tokyo_osm.jpg',
  'assets/village_osm.jpg',
];

self.addEventListener('install', e => {
  // cache: 'reload' 直接跟伺服器要，避免存到瀏覽器裡的舊檔
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  // 同帳號的其他網頁共用快取空間，只清自己的舊版
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('naeba-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 使用者按下「更新」才換新版
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c =>
    (await c.match(request, { ignoreSearch: true }))
    || (request.mode === 'navigate' && (await c.match('index.html')))
    || fetch(request)));
});
```

```js file=scripts/stamp.mjs
// 依全部檔案的內容算出離線版本號，寫回 sw.js。改完任何東西都要跑：npm run stamp
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const LINE = /const VERSION = '[^']*'/;

export const listed = sw => [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

export function stampOf(sw) {
  const h = createHash('sha256').update(sw.replace(LINE, ''));
  for (const f of listed(sw)) if (f !== './') h.update(f).update(readFileSync(new URL(f, root)));
  return 'naeba-' + h.digest('hex').slice(0, 10);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('sw.js', root);
  const sw = readFileSync(file, 'utf8');
  const v = stampOf(sw);
  writeFileSync(file, sw.replace(LINE, `const VERSION = '${v}'`));
  console.log(v);
}
```

- [ ] **Step 4: 做圖示**

在暫存資料夾（不是專案裡）建立 `icon.html`，內容如下，再用 Chrome 截圖。

```html
<!doctype html><style>body{margin:0}</style>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#E4EEF4"/><circle cx="352" cy="150" r="52" fill="#C9382E"/>
<path d="M0 400 150 190 236 306 300 226 512 420V512H0Z" fill="#2F4A5A"/>
<path d="M150 190 104 254 134 246 156 268 182 246 194 249Z" fill="#fff"/>
<path d="M0 446Q130 392 262 440T512 430V512H0Z" fill="#F6F8F9"/></svg>
```

```bash
# TMP 換成這次 session 的暫存資料夾
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --hide-scrollbars --window-size=512,512 --screenshot="$TMP/icon-512.png" "file://$TMP/icon.html"
cp "$TMP/icon-512.png" assets/icon-512.png
sips -z 180 180 assets/icon-512.png --out assets/icon-180.png
```

- [ ] **Step 5: 算版本號，確認測試通過**

Run: `npm run stamp && npm test`
Expected: 印出 `naeba-` 開頭的版本號；PASS，22 個測試

- [ ] **Step 6: 用瀏覽器檢查離線和更新**

1. 打開 `http://127.0.0.1:5190/?sw`，等存檔完成，再重新整理一次。
2. 關掉預覽伺服器，重新整理。Expected: 五個分頁和兩張地圖都打得開。
3. 重開伺服器，在 `js/data.js` 改一個字，跑 `npm run stamp`，重新整理。Expected: 出現「有新版本，點一下更新」，按下後看到新的字。
4. 把那個字改回來，再跑一次 `npm run stamp`。

- [ ] **Step 7: Commit**

```bash
npm test && git add -A && git commit -m "加入主畫面和離線使用，版本號依內容自動計算"
```

---

### Task 9: 接手文件和總檢查

**Files:**
- Create: `CLAUDE.md`、`README.md`
- Modify: `Han-agent/vault/20_專案/個人/naeba-trip/README.md`（不在這個 git 裡）

- [ ] **Step 1: 寫給新 session 看的規則**

```markdown file=CLAUDE.md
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
- 班次、價格、電話要查到來源才寫，查不到就用 `status: 'todo'`，不要猜。
- 手機裡存的名稱都以 `naeba-` 開頭。
- 上傳到 GitHub 就等於發布。推送前先給使用者看過。

## 預覽

`npm run preview` 後打開 http://127.0.0.1:5190/
`?now=2027-02-20T12:30` 假裝是那個時間（日本時間），`?sw` 測離線。

## 進度

- [x] 五個分頁、離線、主畫面
- [ ] 上線：建立公開 repo、開 GitHub Pages、授權 GitHub App（各自要先同意）
- [ ] 在真的 iPhone 上測：加入主畫面、飛航模式
- [ ] 補資料：設計文件 4.2 的「還缺的資料」
```

```markdown file=README.md
# 苗場滑雪 2027

2027/2/19–2/25 的行程 App。純網頁，不用安裝任何套件。

## 加到 iPhone

用 Safari 打開網址 → 分享 → 加入主畫面。第一次要有網路，之後離線也能看。

## 改行程

1. 改 `js/data.js`。換飯店只要改 `STAYS` 裡的 `place`。
2. 執行 `npm run stamp && npm test`。
3. 上傳。手機下次連網打開時，會出現「有新版本」。

## 資料來源

- 巴士：[南越後交通](https://www.minamiechigo.co.jp/)
- 雪場：[苗場滑雪場](https://www.princehotels.co.jp/ski/naeba/)
- 天氣：[Open-Meteo](https://open-meteo.com/)
- 地圖：© OpenStreetMap contributors

班次和價格會變，出發前以官方公告為準。
```

- [ ] **Step 2: 總檢查**

Run: `npm run stamp && npm test && git status --short`
Expected: 22 個測試全過

用 390×844 和 360×640 兩種大小，把五個分頁各看一次：沒有橫向捲動、文字沒有被底部分頁蓋住、console 沒有錯誤。每個分頁截一張圖給 使用者看。

- [ ] **Step 3: 確認沒有個資**

Run: `git log --format='%an %ae' | sort -u && grep -rnE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' --include='*' . --exclude-dir=.git`
Expected: 只有 GitHub 匿名信箱和 Claude 的署名信箱

- [ ] **Step 4: Commit，並更新 Han-agent 的專案頁**

```bash
git add -A && git commit -m "接手文件"
cd ../.. && python3 scripts/vault/project_md.py set "naeba-trip" --狀態 等待中 --下一步 "看過截圖，決定要不要上線" --在等誰 "Han"
```

---

### Task 10: 上線（每一步都要 使用者先同意）

- [ ] **Step 1: 給 使用者看截圖，問要不要上線。** 沒有明確同意就停在這裡。

- [ ] **Step 2: 建立公開 repo 並上傳**

```bash
gh repo create naeba-trip --public --source=. --push
```

- [ ] **Step 3: 開啟 GitHub Pages**

```bash
gh api -X POST repos/{owner}/naeba-trip/pages -f 'source[branch]=main' -f 'source[path]=/'
```

等一兩分鐘後打開網址。Expected: 回應 200，五個分頁正常。

- [ ] **Step 4: 請 使用者在 iPhone 上測**：Safari 加入主畫面，開飛航模式，再打開一次。

- [ ] **Step 5: 雲端開發**：說明授權範圍，使用者同意後，由 使用者在 claude.ai/code 授權 GitHub App，只選 `naeba-trip`。用公司的 Windows 開一個 session，確認它讀得到 `CLAUDE.md`。
