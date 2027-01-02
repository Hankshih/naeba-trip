import { MAPS, PLACES, CATS, STAYS, DAYS, SKI } from '../data.js';
import { metres } from '../logic.js';
import { createMap } from '../map.js';
import { icon, iconOf } from '../icons.js';
import { nav, tel, tag } from '../ui.js';
import * as metro from './metro.js';

let which = 'naeba';
const far = m => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m');
const mark = p => `<span class="mark c-${p.cat}">${icon(iconOf(p))}</span>`;
const status = p => tag(STAYS.find(s => s.place === p.id)?.status);

function details(p, cfg) {
  const hubs = cfg.hubs.filter(id => id !== p.id).map(id => {
    const m = metres(p, PLACES[id]);
    // 走路時間：直線乘 1.3，每分鐘 75 公尺
    return `<div>到${PLACES[id].short}${m < 2500 ? `<b>走路約 ${Math.max(1, Math.round((m * 1.3) / 75))} 分</b>` : '<br>'}直線 ${far(m)}</div>`;
  });
  return `<div class="row">${mark(p)}<div class="what"><b>${p.name}</b>${status(p)}<p>${p.note}</p>${p.tel ? tel(p.tel) : ''}</div>${nav(p)}</div><div class="dist">${hubs.join('')}</div>`;
}
const line = p => `<div class="row" data-row="${p.id}"><button class="go" type="button" data-go="${p.id}">${mark(p)}<span class="what"><b>${p.name}</b>${status(p)}<p>${p.note}</p></span></button>${nav(p)}</div>`;

const seg = () => `<div class="seg">${[...Object.entries(MAPS).map(([id, m]) => [id, m.title]), ['metro', '東京地鐵']].map(([id, name]) => `<button type="button" data-m="${id}" aria-pressed="${id === which}">${name}</button>`).join('')}</div>`;

export function render(root, ctx) {
  const change = m => { which = m; render(root, ctx); };
  if (which === 'metro') return metro.render(root, ctx, seg(), change);
  const cfg = MAPS[which];
  const chosen = new Set(STAYS.map(s => s.place)); // 住宿只標已選的
  const pins = Object.entries(PLACES).map(([id, p]) => ({ id, ...p }))
    .filter(p => p.map === which && (p.cat !== 'stay' || chosen.has(p.id)));
  // 行程會用到的地點，擠在一起時優先顯示
  const planned = new Set([...chosen, SKI.rental.place, ...DAYS.flatMap(d => d.items.map(i => i.place))]);
  for (const p of pins) p.planned = planned.has(p.id);
  // 餐廳收在一起，次要的排後面
  const main = pins.filter(p => p.cat !== 'eat').sort((a, b) => !!a.minor - !!b.minor);
  const eat = pins.filter(p => p.cat === 'eat');
  const cats = Object.keys(CATS).filter(c => pins.some(p => p.cat === c));
  root.innerHTML = `
    <h1 class="sr">地圖</h1>
    <div class="mapwrap"><div class="mapbox"></div></div>
    <div class="tools"><button type="button" data-a="home">${which === 'naeba' ? '小街' : '上野'}</button><button type="button" data-a="all">看全部</button><button type="button" data-z="0.625" aria-label="縮小">−</button><button type="button" data-z="1.6" aria-label="放大">＋</button></div>
    <div class="chips" aria-label="圖示說明，點一下可以隱藏或顯示">${cats.map(c => `<button type="button" data-c="${c}" aria-pressed="true"><span class="marks">${[...new Set(pins.filter(p => p.cat === c).map(iconOf))].map(i => mark({ cat: c, icon: i })).join('')}</span>${CATS[c]}</button>`).join('')}</div>
    ${seg()}
    <section class="pick" aria-live="polite"></section>
    ${main.map(line).join('')}
    ${eat.length ? `<details><summary>${mark({ cat: 'eat' })}${CATS.eat} ${eat.length} 間</summary>${eat.map(line).join('')}</details>` : ''}
    <p class="fine">點地圖下面的圖示，可以隱藏或顯示那一種。底圖：© OpenStreetMap contributors，各頁插圖的山形：Mapzen Terrain Tiles（AWS）。距離是直線，雪地走路會更久。餐廳有沒有營業，出發前再確認。</p>`;
  const map = createMap(root.querySelector('.mapbox'), cfg, pins, p => {
    root.querySelector('.pick').innerHTML = details(p, cfg);
    for (const el of root.querySelectorAll('[data-row]')) el.hidden = el.dataset.row === p.id;
  });
  map.pick((main.find(p => p.cat === 'stay') || main[0]).id);

  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { z, a, m, c, go } = b.dataset;
    if (z) map.zoom(+z);
    if (a) map[a]();
    if (m) change(m);
    if (c) b.setAttribute('aria-pressed', String(map.toggle(c)));
    if (go) { map.pick(go, true); scrollTo({ top: 0, behavior: 'smooth' }); }
  };
}
