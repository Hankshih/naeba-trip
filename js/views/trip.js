import { DAYS, PLACES, STAYS, BUSES, SKI, TRIP } from '../data.js';
import { laterRuns, stayOn, nextIndex, daysBetween } from '../logic.js';
import { weatherLine } from '../weather.js';
import { tag, nav, week, md, hero, head, split, cnRange } from '../ui.js';

const row = ({ when, what, note, later, place, status, next }) => {
  const [name, route] = split(what);
  return `
  <div class="row${next ? ' next' : ''}">
    <div class="when${/^\d/.test(when) ? '' : ' txt'}">${when}</div>
    <div class="what"><b>${name}</b>${tag(status)}${route ? `<p class="route">${route}</p>` : ''}${note ? `<p>${note}</p>` : ''}</div>
    ${place ? nav(place) : ''}${later?.length ? `<div class="later"><span>沒趕上</span>${later.map(r => `<span>${r.dep} ${r.type}</span>`).join('')}</div>` : ''}
  </div>`;
};

function itemRow(it, next) {
  return row({
    when: it.time || it.when, what: it.what, next, status: it.status,
    note: [it.end && `${it.end} 到`, it.note].filter(Boolean).join('。'),
    later: it.bus && laterRuns(BUSES[it.bus].runs, it.time),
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
    rows.push(`<div class="row"><div class="when txt">附近</div><div class="what"><b>餐廳 ${count('eat')} 間、溫泉 ${count('spa')} 處</b></div><a class="btn" href="#map">看地圖</a></div>`);
  }
  if (stay) rows.push(row({ when: '住', what: PLACES[stay.place].name, note: stay.note || PLACES[stay.place].note, place: PLACES[stay.place], status: stay.status }));

  // 出發前放整張海報；旅行中縮短，打開就看得到今天的行程
  root.innerHTML = `
    ${hero('trip', TRIP.title, `<p class="dates">${cnRange(TRIP.start, TRIP.end)}</p>`, left > 0)}
    <div class="days">${DAYS.map(d => `<button type="button" data-d="${d.date}" aria-pressed="${d === day}" aria-label="${md(d.date)} 星期${week(d.date)}"${d.date === ctx.today ? ' class="today"' : ''}><span>${+d.date.slice(8)}</span><small>${week(d.date)}</small></button>`).join('')}</div>
    ${head(day.title, left > 0 ? `<span class="n">還有 <em>${left}</em> 天</span>` : '')}
    ${day.note || day.area === 'naeba' ? `<p class="about">${[day.note, day.area === 'naeba' && `苗場天氣：${weatherLine(ctx.weather, day.date) || '沒有這天的資料'}`].filter(Boolean).join('<br>')}</p>` : ''}
    <div class="card">${rows.join('')}</div>`;
  root.querySelector('.days').onclick = e => {
    const b = e.target.closest('button');
    if (b) ctx.setDay(b.dataset.d);
  };
}
