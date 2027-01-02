// 地圖分頁裡的「東京地鐵」
import { RAILS, RAIL_LINKS, STAYS } from '../data.js';
import { LINES } from '../metro-data.js';
import { createMetro, codeOf, linesAt, path } from '../metro.js';
import { head, linkBtn, md, week } from '../ui.js';

const badge = id => `<span class="ln${/^J/.test(id) ? ' jr' : ''}" style="--l:${LINES[id].color}">${id}</span>`;
const leg = l => `<span class="leg">${badge(l.line)}${LINES[l.line].name}　往 ${l.toward}<br><strong>${l.from}</strong> ${codeOf(l.line, l.from)} → <strong>${l.to}</strong> ${codeOf(l.line, l.to)}，${path(l).length - 1} 站</span>`;
const more = r => (r.see ? [r.see] : []);
const row = r => `<button class="rail" type="button" data-rail="${r.id}" aria-pressed="false"><span class="top"><b>${r.what}</b><span class="fare">¥${r.fare}</span></span>
  <small>${md(r.date)}（${week(r.date)}）${r.when}${r.before ? `。${r.before}` : ''}</small>${r.legs.map(leg).join('')}<small>${r.after}</small></button>`;

// 換飯店後，跟舊飯店有關的路線不顯示
export const ridesNow = () => RAILS.filter(r => !r.stay || STAYS.some(s => s.place === r.stay));

export function render(root, ctx, seg, change) {
  const rides = ridesNow();
  root.innerHTML = `
    <h1 class="sr">東京地鐵圖</h1>
    <div class="mapwrap"><div class="mapbox" role="img" aria-label="東京地鐵路線圖，會搭的路段用深藍外框加粗"></div></div>
    <div class="tools"><button type="button" data-a="home">我的路線</button><button type="button" data-a="all">看全部</button><button type="button" data-z="0.625" aria-label="縮小">−</button><button type="button" data-z="1.6" aria-label="放大">＋</button></div>
    ${seg}
    <section class="pick" aria-live="polite"><p class="stn">粗線是你們會搭的。點車站看有哪些線，點下面的行程看那一段怎麼搭。</p></section>
    ${head('會搭的路線')}
    ${rides.map(row).join('')}
    <p class="fine">票價是一個人刷交通卡的單程價，買車票會貴 ¥2 到 ¥5。</p>
    ${head('線的代號')}
    <div class="lines">${Object.entries(LINES).map(([id, l]) => `<div>${badge(id)}${l.name}</div>`).join('')}</div>
    <div class="btns">${RAIL_LINKS.map(linkBtn).join('')}</div>
    <p class="fine">這張是自己畫的簡圖，照真實位置排，沒網路也能看。有全部 13 條地鐵，JR 和京成只畫市區會用到的。車站位置：© OpenStreetMap contributors。官方路線圖有著作權，所以放連結。</p>`;
  const map = createMetro(root.querySelector('.mapbox'), rides.flatMap(r => r.legs), [...new Set(rides.flatMap(more))], name => {
    root.querySelector('.pick').innerHTML = `<div class="stn"><b>${name}</b><br>${linesAt(name).map(id => `<span>${badge(id)}${LINES[id].name} ${codeOf(id, name)}</span>`).join('')}</div>`;
  });
  const press = id => { for (const b of root.querySelectorAll('[data-rail]')) b.setAttribute('aria-pressed', String(b.dataset.rail === id)); };
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { z, a, m, rail } = b.dataset;
    if (z) map.zoom(+z);
    if (a) { map[a](); if (a === 'home') press(); }
    if (m) change(m);
    if (rail) { press(rail); const r = rides.find(x => x.id === rail); map.show(r.legs, more(r)); root.querySelector('.pick').innerHTML = `<div class="stn"><b>${r.what}</b>${r.before ? `<br>${r.before}` : ''}${r.legs.map(leg).join('')}${r.after}</div>`; scrollTo({ top: 0, behavior: 'smooth' }); }
  };
}
