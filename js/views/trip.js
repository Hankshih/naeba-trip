import { DAYS, PLACES, STAYS, BUSES, SKI, TRIP } from '../data.js';
import { laterRuns, stayOn, nextIndex, daysBetween } from '../logic.js';
import { weatherLine } from '../weather.js';
import { tag, nav, md, week } from '../ui.js';

const row = ({ when, what, note, later, place, status, next }) => `
  <div class="row${next ? ' next' : ''}">
    <div class="when">${when}</div>
    <div class="what"><b>${what}</b>${tag(status)}${note ? `<p>${note}</p>` : ''}${later ? `<p class="later">${later}</p>` : ''}</div>
    ${place ? nav(place) : ''}
  </div>`;

function itemRow(it, next) {
  const later = it.bus ? laterRuns(BUSES[it.bus].runs, it.time) : [];
  return row({
    when: (it.time || it.when) + (it.end ? `<small>到 ${it.end}</small>` : ''), what: it.what, note: it.note, next, status: it.status,
    later: later.length ? '沒趕上：' + later.map(r => `${r.dep} ${r.type}`).join('、') : '',
    place: it.place && PLACES[it.place],
  });
}

export function render(root, ctx) {
  const day = DAYS.find(d => d.date === ctx.day);
  const next = day.date === ctx.today ? nextIndex(day.items, ctx.time) : -1;
  const left = daysBetween(ctx.today, TRIP.start);
  const stay = stayOn(day.date, STAYS);
  const rows = day.items.map((it, i) => itemRow(it, i === next));

  if (day.ski) {
    const count = cat => Object.values(PLACES).filter(p => p.map === 'naeba' && p.cat === cat).length;
    if (SKI.lesson.date === day.date) rows.push(row({ when: '教練', ...SKI.lesson }));
    rows.push(row({ when: '雪票', ...SKI.ticket }), row({ when: '晚上', ...SKI.night }));
    rows.push(`<div class="row"><div class="when">附近</div><div class="what"><b>餐廳 ${count('eat')} 間、溫泉 ${count('spa')} 處</b></div><a class="btn" href="#map">看地圖</a></div>`);
  }
  if (stay) rows.push(row({ when: '住', what: PLACES[stay.place].name, note: stay.note || PLACES[stay.place].note, place: PLACES[stay.place], status: stay.status }));

  root.innerHTML = `
    <h1>${TRIP.title}</h1>
    ${left > 0 ? `<p>還有 <span class="count">${left}</span> 天出發</p>` : ''}
    <div class="days">${DAYS.map(d => `<button type="button" data-d="${d.date}" aria-pressed="${d === day}" class="${d.ski ? 'ski ' : ''}${d.date === ctx.today ? 'today' : ''}">${md(d.date)}<small>${week(d.date)}</small></button>`).join('')}</div>
    <h2>${md(day.date)}（${week(day.date)}）${day.title}</h2>
    ${day.note ? `<p>${day.note}</p>` : ''}
    ${day.area === 'naeba' ? `<p>苗場天氣：${weatherLine(ctx.weather, day.date) || '沒有這天的資料'}</p>` : ''}
    <div class="card" style="margin-top:10px">${rows.join('')}</div>`;
  root.querySelector('.days').onclick = e => {
    const b = e.target.closest('button');
    if (b) ctx.setDay(b.dataset.d);
  };
}
