import { BUYS, DAYS, PACK, PLACES, STAYS, BUSES, SKI, TRIP } from '../data.js';
import { laterRuns, packFor, stayOn, nextIndex, upcoming, untilText, daysBetween } from '../logic.js';
import { load, save, isBroken } from '../store.js';
import { weatherLine } from '../weather.js';
import { tag, nav, week, md, hero, head, split, cnRange, esc, btns, jaCard, paperBtns, linkBtn } from '../ui.js';

let failed = false;
const opened = {}; // 出門前檢查：哪一天被手動展開或收起
const keyOf = (date, it) => `${date}:${it.what}`;

const row = ({ when, what, note, later, place, status, next, papers, ja, link, tick }) => {
  const [name, route] = split(what);
  return `
  <div class="row${next ? ' next' : ''}${tick?.on ? ' done' : ''}">
    <div class="when${/^\d/.test(when) ? '' : ' txt'}">${when}${tick ? `<label class="tick"><input type="checkbox" data-k="${esc(tick.key)}"${tick.on ? ' checked' : ''} aria-label="做完了：${esc(what)}"></label>` : ''}</div>
    <div class="what"><b>${name}</b>${tag(status)}${route ? `<p class="route">${route}</p>` : ''}${note ? `<p>${note}</p>` : ''}${btns(paperBtns(papers), link && linkBtn(link), ja && jaCard(ja))}</div>
    ${place ? nav(place) : ''}${later?.length ? `<div class="later"><span>沒趕上</span>${later.map(r => `<span>${r.dep} ${r.type}</span>`).join('')}</div>` : ''}
  </div>`;
};

function itemRow(it, next, tick) {
  return row({
    when: it.time || it.when, what: it.what, next, status: it.status, papers: it.papers, link: it.link, tick,
    note: [it.end && `${it.end} 到`, it.note].filter(Boolean).join('。'),
    later: it.bus && laterRuns(BUSES[it.bus].runs, it.time),
    place: it.place && PLACES[it.place],
  });
}

// 旅行當天最上面的卡片：接下來做什麼、今晚住哪
function todayCard(day, ctx, isDone, stay) {
  const soon = upcoming(day.items, ctx.time, isDone);
  const rows = soon.map(it => {
    const t = it.at || it.time;
    return row({ when: it.time || it.when, what: it.what, note: t ? untilText(ctx.time, t) : '', papers: it.papers, link: it.link, place: PLACES[it.place] });
  });
  if (!soon.length) rows.push('<div class="row"><div class="what"><b>今天沒有下一個行程了</b></div></div>');
  if (stay) rows.push(row({ when: '今晚', what: PLACES[stay.place].name, place: PLACES[stay.place], ja: PLACES[stay.place].addr && stay.place }));
  return `<section class="now" aria-label="今天">${head('接下來', `<span class="n">${ctx.time}</span>`)}<div class="card">${rows.join('')}</div>
    <div class="row"><a class="btn" href="#papers">票券</a><a class="btn" href="#cards">日文卡</a></div></section>`;
}

// 出發前要買的東西，剩 7 天內還沒買就標黃底
function buyCard(ctx, done) {
  const rows = BUYS.map(b => {
    const key = `buy:${b.what}`, on = !!done[key];
    return row({ ...b, when: `${md(b.by)}前`, next: !on && daysBetween(ctx.today, b.by) <= 7, tick: { key, on } });
  });
  return `${head('出發前要買')}<div class="card">${rows.join('')}</div>`;
}

// 出門前檢查。當天還沒勾完就展開；出發前只列文字
function packCard(day, ctx, done, started) {
  const items = packFor(day, STAYS, PACK);
  if (!items.length) return '';
  const keys = items.map(t => `${day.date}:check:${t}`);
  const n = keys.filter(k => done[k]).length;
  const open = opened[day.date] ?? (day.date === ctx.today && n < items.length);
  const body = started
    ? items.map((t, i) => `<div class="check"><input type="checkbox" id="pack${i}" data-k="${esc(keys[i])}"${done[keys[i]] ? ' checked' : ''}><label for="pack${i}">${esc(t)}</label></div>`).join('')
    : `<div class="row"><div class="what"><p>${items.map(esc).join('、')}</p></div></div>`;
  return `<details class="pack"${open ? ' open' : ''}><summary>出門前檢查${started ? `<span>${n} / ${items.length}</span>` : ''}</summary>${body}</details>`;
}

export function render(root, ctx) {
  const day = DAYS.find(d => d.date === ctx.day);
  const done = load('done', {});
  const isDone = it => !!done[keyOf(day.date, it)];
  const started = ctx.today >= TRIP.start; // 出發後才需要打勾
  const next = day.date === ctx.today ? nextIndex(day.items, ctx.time, isDone) : -1;
  const left = daysBetween(ctx.today, TRIP.start);
  const stay = stayOn(day.date, STAYS);
  const rows = day.items.map((it, i) => itemRow(it, i === next, started && { key: keyOf(day.date, it), on: isDone(it) }));

  if (day.ski) {
    const count = cat => Object.values(PLACES).filter(p => p.map === 'naeba' && p.cat === cat).length;
    if (SKI.lesson.date === day.date) rows.push(row({ when: '教練', ...SKI.lesson }));
    rows.push(row({ when: '雪票', ...SKI.ticket }), row({ when: '晚上', ...SKI.night }));
    rows.push(`<div class="row"><div class="when txt">附近</div><div class="what"><b>餐廳 ${count('eat')} 間、溫泉 ${count('spa')} 處</b></div><a class="btn" href="#map">看地圖</a></div>`);
  }
  if (stay) rows.push(row({ when: '住', what: PLACES[stay.place].name, note: stay.note || PLACES[stay.place].note, place: PLACES[stay.place], status: stay.status, papers: ['stay'], ja: PLACES[stay.place].addr && stay.place }));

  // 出發前放整張海報；旅行中縮短，打開就看得到今天的行程
  root.innerHTML = `
    ${hero('trip', TRIP.title, `<p class="dates">${cnRange(TRIP.start, TRIP.end)}</p>`, left > 0)}
    <div class="days">${DAYS.map(d => `<button type="button" data-d="${d.date}" aria-pressed="${d === day}" aria-label="${md(d.date)} 星期${week(d.date)}"${d.date === ctx.today ? ' class="today"' : ''}><span>${+d.date.slice(8)}</span><small>${week(d.date)}</small></button>`).join('')}</div>
    ${day.date === ctx.today ? todayCard(day, ctx, isDone, stay) : ''}
    ${left > 0 ? buyCard(ctx, done) : ''}
    ${packCard(day, ctx, done, started)}
    ${head(day.title, left > 0 ? `<span class="n">還有 <em>${left}</em> 天</span>` : '')}
    ${day.note || day.area === 'naeba' ? `<p class="about">${[day.note, day.area === 'naeba' && `苗場天氣：${weatherLine(ctx.weather, day.date) || '沒有這天的資料'}`].filter(Boolean).join('<br>')}</p>` : ''}
    <div class="card">${rows.join('')}</div>
    ${failed || isBroken() ? '<p class="err" role="alert">這支手機的儲存空間讀寫不了，打勾可能沒有存到。行程照常能看。</p>' : ''}`;
  root.onchange = e => {
    const k = e.target.dataset.k;
    if (!k) return;
    const all = load('done', {});
    if (e.target.checked) all[k] = true;
    else delete all[k];
    failed = !save('done', all);
    // 勾完就自動收起，不管之前是不是手動展開的
    if (k.startsWith(`${day.date}:check:`) && packFor(day, STAYS, PACK).every(t => all[`${day.date}:check:${t}`])) delete opened[day.date];
    render(root, ctx);
  };
  // 不用 toggle 事件：每分鐘重畫時它也會觸發
  root.onclick = e => {
    const s = e.target.closest('.pack > summary');
    if (s) opened[day.date] = !s.parentElement.open;
  };
  root.querySelector('.days').onclick = e => {
    const b = e.target.closest('button');
    if (b) ctx.setDay(b.dataset.d);
  };
}
