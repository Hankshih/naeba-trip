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
