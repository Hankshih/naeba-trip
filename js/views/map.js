import { MAPS, PLACES, CATS, STAYS } from '../data.js';
import { metres } from '../logic.js';
import { createMap } from '../map.js';
import { nav, tel, tag } from '../ui.js';

let which = 'naeba';
const far = m => (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : Math.round(m / 10) * 10 + ' m');
const mark = p => (p.no ? `<span class="no">${p.no}</span>` : '<span class="no dot"></span>');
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

export function render(root, ctx) {
  const cfg = MAPS[which];
  const chosen = new Set(STAYS.map(s => s.place)); // 住宿只標已選的
  const pins = Object.entries(PLACES).map(([id, p]) => ({ id, ...p }))
    .filter(p => p.map === which && (p.cat !== 'stay' || chosen.has(p.id)));
  // 餐廳只畫小圓點，其他編號；次要的排後面
  const main = pins.filter(p => p.cat !== 'eat').sort((a, b) => !!a.minor - !!b.minor);
  main.forEach((p, i) => { p.no = i + 1; });
  const eat = pins.filter(p => p.cat === 'eat');
  const cats = Object.keys(CATS).filter(c => pins.some(p => p.cat === c));
  root.innerHTML = `
    <div class="mapwrap${which === 'naeba' ? '' : ' moved'}"><div class="mapbox"></div><h1 class="sr">地圖</h1><img class="maptitle" src="assets/title-map.png" alt="">
      <div class="tools l"><button type="button" data-a="home">${which === 'naeba' ? '小街' : '上野'}</button><button type="button" data-a="all">看全部</button></div>
      <div class="tools r"><button type="button" data-z="0.625" aria-label="縮小">−</button><button type="button" data-z="1.6" aria-label="放大">＋</button></div></div>
    <div class="seg">${Object.entries(MAPS).map(([id, m]) => `<button type="button" data-m="${id}" aria-pressed="${id === which}">${m.title}</button>`).join('')}</div>
    <section class="pick" aria-live="polite"></section>
    ${main.map(line).join('')}
    ${eat.length ? `<details><summary><span class="no dot"></span>${CATS.eat} ${eat.length} 間</summary>${eat.map(line).join('')}</details>` : ''}
    <div class="chips" aria-label="地圖上要顯示的種類">${cats.map(c => `<button type="button" data-c="${c}" aria-pressed="true">${CATS[c]}</button>`).join('')}</div>
    <p class="fine">點上面的種類，可以在地圖上隱藏或顯示。底圖：© OpenStreetMap contributors，地形：Mapzen Terrain Tiles（AWS）。距離是直線，雪地走路會更久。餐廳有沒有營業，出發前再確認。</p>`;
  const wrap = root.querySelector('.mapwrap');
  const map = createMap(root.querySelector('.mapbox'), cfg, pins, p => {
    root.querySelector('.pick').innerHTML = details(p, cfg);
    for (const el of root.querySelectorAll('[data-row]')) el.hidden = el.dataset.row === p.id;
  });
  map.pick((main.find(p => p.cat === 'stay') || main[0]).id);
  // 一開始動地圖，就把「地圖」兩個大字收起來，免得蓋住。東京底圖字多，一開始就不放
  const touched = () => wrap.classList.add('moved');
  wrap.addEventListener('pointerdown', touched);
  wrap.addEventListener('wheel', touched);

  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { z, a, m, c, go } = b.dataset;
    if (z) map.zoom(+z);
    if (a) map[a]();
    if (m) { which = m; render(root, ctx); }
    if (c) b.setAttribute('aria-pressed', String(map.toggle(c)));
    if (go) { touched(); map.pick(go, true); scrollTo({ top: 0, behavior: 'smooth' }); }
  };
}
