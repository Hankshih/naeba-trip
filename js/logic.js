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

// 當天出門前要檢查的東西。滑雪日剛好也退房時，兩份合在一起、不重複
export const packFor = (day, stays, pack) => [...new Set([
  ...(day.ski ? pack.ski : []),
  ...(stays.some(s => s.to === day.date) ? pack.leave : []),
])];

// at 是日本時間，只有在 time 不是日本時間時才需要寫
const clock = i => i.at || i.time;
const over = (i, time, isDone) => isDone(i) || clock(i) < time;
export const nextIndex = (items, time, isDone = () => false) => items.findIndex(i => clock(i) && !over(i, time, isDone));

// 接下來要做的：下一個有時間的項目，加上排在它前面、還沒做的「下午」「滑完」這類項目
export function upcoming(items, time, isDone = () => false) {
  const next = nextIndex(items, time, isDone);
  const past = items.findLastIndex((i, n) => clock(i) && (next < 0 || n < next) && over(i, time, isDone));
  return items.filter((i, n) => n > past && (next < 0 || n <= next) && !isDone(i));
}

export function untilText(from, to) {
  const min = t => +t.slice(0, 2) * 60 + +t.slice(3);
  const m = min(to) - min(from);
  if (m <= 0) return '就是現在';
  return '還有 ' + [m >= 60 && `${Math.floor(m / 60)} 小時`, m % 60 && `${m % 60} 分`].filter(Boolean).join(' ');
}

export function parseAmount(text) {
  const n = Number(String(text).replace(/[,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}
// 匯率網站回傳的內容，抓不到台幣就回 null
export function parseRate(json) {
  const r = json?.result === 'success' ? json.rates?.TWD : null;
  return Number.isFinite(r) && r > 0 ? Math.round(r * 1e4) / 1e4 : null;
}
export const toTwd = (x, rate) => (x.cur === 'JPY' ? x.amount * rate : x.amount);
// 舊紀錄沒有 pay，也算沒記
export const payName = (id, pays) => pays.find(p => p.id === id)?.name || '沒記';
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
