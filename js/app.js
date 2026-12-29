import { TRIP } from './data.js';
import { jpToday, jpTime, pickDay } from './logic.js';
import { loadWeather } from './weather.js';
import * as store from './store.js';
import { SKY } from './ui.js';
import * as trip from './views/trip.js';
import * as snow from './views/snow.js';
import * as map from './views/map.js';
import * as move from './views/move.js';
import * as list from './views/list.js';
import * as papers from './views/papers.js';
import * as cards from './views/cards.js';

const VIEWS = {
  trip: ['行程', trip],
  snow: ['雪場', snow],
  map: ['地圖', map],
  move: ['交通住宿', move],
  list: ['清單記帳', list],
  papers: ['票券', papers, 'move'], // 第三個值：屬於哪個分頁，底部不另外列
  cards: ['日文卡', cards, 'move'],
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
  const main = VIEWS[tab][2] || tab;
  $('#tabs').innerHTML = Object.entries(VIEWS).filter(([, v]) => !v[2])
    .map(([id, [name]]) => `<a href="#${id}"${id === main ? ' aria-current="page"' : ''}>${name}</a>`).join('');
  const root = $('#main');
  root.onclick = root.onchange = root.onsubmit = null;
  document.querySelector('meta[name=theme-color]').content = SKY[main];
  VIEWS[tab][1].render(root, ctx);
}
addEventListener('hashchange', () => { show(); scrollTo(0, 0); });

// 日文卡和票券的按鈕散在各分頁，統一在這裡開
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-place], [data-phrase], [data-paper]');
  if (!b) return;
  if (b.dataset.place) cards.openPlace(b.dataset.place);
  if (b.dataset.phrase) cards.openPhrase(b.dataset.phrase);
  if (b.dataset.paper && !(await papers.open(b.dataset.paper))) ctx.go('papers');
});

const net = () => { $('#offline').hidden = navigator.onLine; };
addEventListener('online', net);
addEventListener('offline', net);

async function refreshWeather() {
  ctx.weather = await loadWeather(store);
  if (['trip', 'snow'].includes(current())) show();
}

// 跨日就跳到新的一天
function tick() {
  if (document.hidden) return;
  const today = jpToday(now());
  if (today !== ctx.today) ctx.day = pickDay(today, TRIP.start, TRIP.end);
  ctx.today = today;
  ctx.time = jpTime(now());
  if (current() === 'trip') show();
}
document.addEventListener('visibilitychange', tick); // 從背景回到 App
setInterval(tick, 60e3); // 一直開著時，「還有幾分」也會跟著走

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
