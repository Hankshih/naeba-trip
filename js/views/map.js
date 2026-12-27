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
