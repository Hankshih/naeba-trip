import { DAYS, STAYS, BUSES, BUS_PDF, PLACES } from '../data.js';
import { daysBetween } from '../logic.js';
import { tag, nav, tel, md, hero, head, split, jaCard, btns, paperBtns, subTabs } from '../ui.js';

const RIDES = ['flight', 'train', 'bus'];
const TABLE = { holiday: '假日班表', weekday: '平日班表' };

// 有時間就排成「上野 11:02 → 越後湯澤 12:08」
function ride(r, i) {
  const [name, route] = split(r.what);
  const ends = route.split(' → ');
  const line = r.time && ends.length === 2 ? `${ends[0]} ${r.time} → ${ends[1]} ${r.end || ''}` : `${route}　${r.when || r.time}`;
  return `<div class="row ${i ? 'sub' : 'ride'}"><div class="when sm">${i ? '' : md(r.date)}</div><div class="what"><b>${name}</b>${tag(r.status)}<p class="route">${line}</p>${r.note ? `<p>${r.note}</p>` : ''}${btns(paperBtns(r.papers))}</div></div>`;
}

function bus(id, b) {
  const day = DAYS.find(d => d.items.some(i => i.bus === id));
  const mine = day?.items.find(i => i.bus === id).time;
  return `${head(`巴士往${b.to.replace(/站$/, '')}`)}
    <p>${day ? md(day.date) + ' ' : ''}${TABLE[b.table]}，¥${b.fare}。${b.from}上車</p>
    <div class="runs">${b.runs.map(r => `<div${r.dep === mine ? ' class="on"' : ''}><b>${r.dep}</b>${r.arr} 到<strong>${r.type}</strong></div>`).join('')}</div>`;
}

export function render(root) {
  const days = DAYS.map(d => d.items.filter(i => RIDES.includes(i.kind)).map(i => ({ ...i, date: d.date })));
  root.innerHTML = `
    ${hero('move', '交通住宿')}
    ${subTabs('move')}
    ${head('住哪裡')}
    <div class="card">${STAYS.map(s => {
      const p = PLACES[s.place];
      return `<div class="row"><div class="when sm">${md(s.from)}</div><div class="what"><b>${p.name}</b>${tag(s.status)}<p>住 ${daysBetween(s.from, s.to)} 晚。${s.note || p.note}</p>${btns(p.tel && tel(p.tel), p.addr && jaCard(s.place))}</div>${nav(p)}</div>`;
    }).join('')}</div>
    ${head('搭車搭飛機')}
    <div class="card">${days.flatMap(list => list.map(ride)).join('')}</div>
    ${Object.entries(BUSES).map(([id, b]) => bus(id, b)).join('')}
    <div class="btns"><a class="btn" href="${BUS_PDF}" target="_blank" rel="noopener">官方完整時刻表</a></div>
    <p class="fine">黃色是預計搭的，其他是後備。大雪時可能誤點或停駛，當天以現場公告為準。</p>`;
}
