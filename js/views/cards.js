import { PHRASES, PLACES, SKI, STAYS, TALK } from '../data.js';
import { esc, head, hero, showBig, subTabs } from '../ui.js';

const places = () => [...new Set([...STAYS.map(s => s.place), SKI.rental.place])].filter(id => PLACES[id].addr);

export function openPlace(id) {
  const p = PLACES[id];
  showBig(`<div class="say" lang="ja"><p>ここに行きたいです。</p><strong>${esc(p.ja)}</strong><p>${esc(p.addr)}</p>${p.tel ? `<p>電話　${esc(p.tel)}</p>` : ''}</div><p>我想去這裡：${esc(p.name)}</p>`);
}

export function openPhrase(key) {
  const [group, i] = key.split('.');
  const x = PHRASES.find(g => g.id === group).items[i];
  showBig(`<div class="say" lang="ja"><strong>${esc(x.ja)}</strong></div><p>${esc(x.zh)}</p>`);
}

const card = (attr, zh, ja) => `<button class="phrase" type="button" ${attr}><b>${esc(zh)}</b><span lang="ja">${esc(ja)}</span></button>`;

export function render(root) {
  const [help, ...rest] = PHRASES;
  const group = g => `${head(g.name)}<div class="card">${g.items.map((x, i) => card(`data-phrase="${g.id}.${i}"`, x.zh, x.ja)).join('')}</div>`;
  root.innerHTML = `
    ${hero('move', '日文卡')}
    ${subTabs('cards')}
    <p>點一下放大，直接拿給對方看。沒網路也能用。</p>
    ${group(help)}
    ${head('要來回對話')}
    <p class="fine">會離開這裡、打開 Claude，送出那句話再按開始。要有網路和付費方案。重要的事請再確認一次，翻譯可能出錯。</p>
    <a class="btn solid talk" href="${TALK}" target="_blank" rel="noopener">用 Claude 即時翻譯</a>
    ${head('我要去這裡')}
    <div class="card">${places().map(id => card(`data-place="${id}"`, PLACES[id].name, PLACES[id].addr)).join('')}</div>
    ${rest.map(group).join('')}
    <p class="fine">緊急時直接撥 119（救護車）。電話都在「雪場」分頁最下面。</p>`;
}
