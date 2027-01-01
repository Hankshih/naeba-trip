import { SKI, CONTACTS, PLACES, DAYS } from '../data.js';
import { weatherLine, topLine } from '../weather.js';
import { tag, nav, tel, md, week, stamp, hero, head, btns, paperBtns } from '../ui.js';

const info = x => `<div class="row"><div class="what"><b>${x.what}</b>${tag(x.status)}<p>${x.note}</p>${btns(paperBtns(x.papers))}</div></div>`;
// 「單板加雪靴一天 ¥3,500」拆成左邊名稱、右邊價格；沒有價格的是提醒
const PRICE = /^(.*) (¥[\d,]+)$/;

const nb = (line, first = t => `<span class="nb">${t}</span>`) => line.split('　').map((t, i) => (i ? `<span class="nb">${t}</span>` : first(t))).join('<wbr>');

function weather(w) {
  if (!w) return `<div class="row"><div class="what"><b>${weatherLine(w, '')}</b></div></div>`;
  // 預報涵蓋旅程就只列旅程那幾天，否則列最近 7 天
  const trip = new Set(DAYS.map(d => d.date));
  const mine = w.days.filter(d => trip.has(d.date));
  const list = mine.length ? mine : w.days.slice(0, 7);
  return `<div class="card">${list.map(d => `<div class="row"><div class="when sm">${md(d.date)}<small>星期${week(d.date)}</small></div><div class="what">${nb(weatherLine(w, d.date), t => `<b>${t}</b><br>`)}${topLine(d) && `<p>${nb(topLine(d))}</p>`}</div></div>`).join('')}</div>
    <p class="fine">${mine.length ? '' : '出發前 16 天才有旅行那幾天的預報，先列最近 7 天。'}${w.live ? '' : '現在抓不到新的，這是上次的資料。'}更新時間 ${stamp(w.at)}。每天第一行是山腳，山頂氣溫是依高度推算的。都是預報估計，不是雪場公告的雪況或停駛消息。資料：Open-Meteo</p>`;
}

export function render(root, ctx) {
  const shop = PLACES[SKI.rental.place];
  const lesson = SKI.lesson.date ? { ...SKI.lesson, what: `${SKI.lesson.what}（${md(SKI.lesson.date)}）` } : SKI.lesson;
  const lines = SKI.rental.lines.map(l => l.match(PRICE) || l);
  const sos = CONTACTS.filter(c => c.tel && c.tel.length <= 3);
  const open = CONTACTS.filter(c => !c.tel);
  root.innerHTML = `
    ${hero('snow', '雪場')}
    <nav class="btns links" aria-label="官方網站">${SKI.links.map(l => `<a class="btn" href="${l.url}" target="_blank" rel="noopener">${l.name}</a>`).join('')}</nav>
    ${head('天氣')}${weather(ctx.weather)}
    ${head('滑雪')}<div class="card">${[SKI.ticket, lesson, SKI.night, SKI.gondola].map(info).join('')}</div>
    ${head('租雪具', nav(shop))}
    <div class="row"><div class="what"><b>${SKI.rental.what}</b><br><a class="btn" href="#cards">租雪具日文</a></div>${tel(shop.tel)}</div>
    ${lines.filter(Array.isArray).map(m => `<div class="price"><span>${m[1]}</span><b>${m[2]}</b></div>`).join('')}
    ${lines.filter(l => !Array.isArray(l)).map(l => `<p class="band">${l}</p>`).join('')}
    ${head('緊急聯絡')}
    <div class="sos">${sos.map(c => `<a href="tel:${c.tel}">${c.name}<b>${c.tel}</b></a>`).join('')}</div>
    <div class="row"><div class="what"><b>求助的日文</b><p>放大給對方看</p></div><a class="btn" href="#cards">打開</a></div>
    ${CONTACTS.filter(c => c.tel && !sos.includes(c)).map(c => `<div class="row"><div class="what"><b>${c.name}</b>${tag(c.status)}${c.note ? `<p>${c.note}</p>` : ''}</div>${tel(c.tel)}</div>`).join('')}
    ${open.length ? `<div class="row"><div class="what"><b>${open.map(c => c.name).join('、')}</b>${tag('todo')}</div></div>` : ''}`;
}
