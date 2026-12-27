import { DAYS, STAYS, BUSES, BUS_PDF, PLACES } from '../data.js';
import { tag, nav, tel, md } from '../ui.js';

const RIDES = ['flight', 'train', 'bus'];
const TABLE = { holiday: '假日班表', weekday: '平日班表' };

export function render(root) {
  const rides = DAYS.flatMap(d => d.items.filter(i => RIDES.includes(i.kind)).map(i => ({ ...i, date: d.date })));
  root.innerHTML = `
    <h1>交通住宿</h1>
    <h2>住哪裡</h2>
    <div class="card">${STAYS.map(s => {
      const p = PLACES[s.place];
      return `<div class="row"><div class="when">${md(s.from)}<small>到 ${md(s.to)}</small></div><div class="what"><b>${p.name}</b>${tag(s.status)}<p>${s.note || p.note}</p>${p.tel ? `<div class="btns">${tel(p.tel)}</div>` : ''}</div>${nav(p)}</div>`;
    }).join('')}</div>
    <h2>搭車搭飛機</h2>
    <div class="card">${rides.map(r => `<div class="row"><div class="when">${md(r.date)}<small>${r.time || r.when}</small>${r.end ? `<small>到 ${r.end}</small>` : ''}</div><div class="what"><b>${r.what}</b>${tag(r.status)}${r.note ? `<p>${r.note}</p>` : ''}</div></div>`).join('')}</div>
    <h2>巴士班次</h2>
    ${Object.values(BUSES).map(b => `<div class="card"><div class="row"><div class="what"><b>${b.from} → ${b.to}</b><p>${TABLE[b.table]}，¥${b.fare}</p>${b.runs.map(r => `<p>${r.dep} → ${r.arr}　${r.type}</p>`).join('')}</div></div></div>`).join('')}
    <div class="btns"><a class="btn" href="${BUS_PDF}" target="_blank" rel="noopener">官方完整時刻表</a></div>
    <p class="fine">只列會搭的和後備的班次。大雪時可能誤點或停駛，當天以現場公告為準。</p>`;
}
