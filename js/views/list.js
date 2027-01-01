import { CHECKLIST, DAYS, PAYS, PAY_TIP, TRIP } from '../data.js';
import { load, save, isBroken } from '../store.js';
import { parseAmount, parseRate, toTwd, sumLedger, payName } from '../logic.js';
import { esc, md, week, stamp, hero, head } from '../ui.js';

let part = 'check';
let failed = false;
const RATE_URL = 'https://open.er-api.com/v6/latest/JPY';
const KINDS = ['吃飯', '交通', '雪場', '購物', '其他'];
const money = n => Math.round(n).toLocaleString('en-US');
const keep = (key, value) => { failed = !save(key, value); };

function checkHtml() {
  const done = load('checks', {}), extra = load('extra', {});
  return CHECKLIST.map(g => {
    const mine = extra[g.id] || [];
    const all = [...g.items, ...mine];
    const n = all.filter(t => done[`${g.id}:${t}`]).length;
    return `${head(g.name, `<span class="n"><em>${n}</em> / ${all.length}</span>`)}<div class="card">
      ${all.map((t, i) => {
        const own = i >= g.items.length;
        return `<div class="check"><input type="checkbox" id="${g.id}${i}" data-k="${esc(`${g.id}:${t}`)}"${done[`${g.id}:${t}`] ? ' checked' : ''}><label for="${g.id}${i}">${esc(t)}</label>${own ? `<button class="x" type="button" data-g="${g.id}" data-i="${i - g.items.length}" aria-label="刪除 ${esc(t)}">刪除</button>` : ''}</div>`;
      }).join('')}
      <form class="add" data-add="${g.id}"><input name="t" maxlength="40" autocomplete="off" aria-label="新增一項" placeholder="新增一項"><button class="btn ink" type="submit">加入</button></form>
    </div>`;
  }).join('');
}

const twdText = (amount, cur, rate) => {
  const n = cur === 'TWD' ? null : parseAmount(amount ?? '');
  return n ? `約 NT$ ${money(toTwd({ amount: n, cur: 'JPY' }, rate))}` : '';
};

function ledgerHtml(ctx, error, draft = {}) {
  const list = load('ledger', []), rate = load('rate', TRIP.rate), rateAt = load('rateAt', null);
  const { total, byDay } = sumLedger(list, rate);
  const pay = draft.pay ?? list.at(-1)?.pay ?? ''; // 預設跟上一筆一樣
  const v = k => esc(draft[k] ?? '');
  return `
    <div class="sum">總計<b>NT$ ${money(total)}</b></div>
    <form id="add">
      <label>日期<select name="date">${DAYS.map(d => `<option value="${d.date}"${d.date === (draft.date || ctx.day) ? ' selected' : ''}>${md(d.date)}（${week(d.date)}）</option>`).join('')}</select></label>
      <label>分類<select name="cat">${KINDS.map(k => `<option${k === draft.cat ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="wide">項目<input name="what" maxlength="40" autocomplete="off" value="${v('what')}"></label>
      <label>金額<input name="amount" inputmode="decimal" autocomplete="off" value="${v('amount')}"></label>
      <label>幣別<select name="cur"><option value="JPY">日圓</option><option value="TWD"${draft.cur === 'TWD' ? ' selected' : ''}>台幣</option></select></label>
      <p class="wide twd" id="twd" aria-live="polite">${twdText(draft.amount, draft.cur, rate)}</p>
      <label class="wide">付款<select name="pay"><option value="">沒記</option>${PAYS.map(p => `<option value="${p.id}"${p.id === pay ? ' selected' : ''}>${p.name}</option>`).join('')}</select></label>
      <p class="wide">${PAY_TIP}</p>
      ${error ? `<p class="err" role="alert">${error}</p>` : ''}
      <button class="btn solid wide" type="submit">記一筆</button>
    </form>
    ${Object.keys(byDay).sort().map(d => `${head(`${md(d)}（${week(d)}）`, `<span class="n">NT$ ${money(byDay[d])}</span>`)}<div class="card">${list.filter(x => x.date === d).map(x => `
      <div class="row"><div class="what"><b>${esc(x.what)}</b><p>${esc(x.cat)}，付款：${payName(x.pay, PAYS)}${x.cur === 'JPY' ? `，約 NT$\u00a0${money(toTwd(x, rate))}` : ''}</p></div>
      <div class="amt">${x.cur === 'JPY' ? '¥' : 'NT$ '}${money(x.amount)}</div><button class="x" type="button" data-del="${x.id}" aria-label="刪除 ${esc(x.what)}">刪除</button></div>`).join('')}</div>`).join('')}
    ${head('匯率')}<form id="rate" class="add"><label>1 日圓等於多少台幣<input name="r" inputmode="decimal" value="${rate}"></label><button class="btn ink" type="submit">更新</button></form>
    <div class="btns"><button class="btn" type="button" data-rate>用今天匯率</button></div>
    <p class="fine"><span id="rate-note" role="status">${rateAt ? `匯率日期 ${stamp(rateAt)}。` : ''}</span>這是參考匯率，和刷卡、換現金的匯率會有差。<a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">Rates By Exchange Rate API</a></p>`;
}

// 按了才抓。等的時候可能已經換到別的分頁，或又記了一筆，所以回來時重新看畫面
async function todayRate(root, button, again) {
  button.disabled = true;
  button.textContent = '抓取中…';
  let rate = null, at = null;
  try {
    const r = await fetch(RATE_URL, { signal: AbortSignal.timeout(8000) });
    const json = await r.json();
    rate = parseRate(json);
    at = json.time_last_update_unix * 1000 || null;
  } catch { /* 沒網路或逾時，下面會說明 */ }
  if (rate) {
    keep('rate', rate);
    if (!failed) keep('rateAt', at);
  }
  const form = root.querySelector('#add');
  if (!form) return;
  if (rate) return again(undefined, Object.fromEntries(new FormData(form)));
  root.querySelector('#rate-note').textContent = '現在抓不到，先用上次的。';
  const b = root.querySelector('[data-rate]');
  b.disabled = false;
  b.textContent = '用今天匯率';
}

export function render(root, ctx, error, draft) {
  const again = (e, d) => render(root, ctx, e, d);
  root.innerHTML = `
    ${hero('list', '清單記帳')}
    <div class="seg"><button type="button" data-p="check" aria-pressed="${part === 'check'}">清單</button><button type="button" data-p="ledger" aria-pressed="${part === 'ledger'}">記帳</button></div>
    ${part === 'check' ? checkHtml() : ledgerHtml(ctx, error, draft)}
    ${failed || isBroken() ? '<p class="err" role="alert">這支手機的儲存空間讀寫不了，剛才的內容可能沒有存到。行程照常能看。</p>' : ''}
    <p class="fine">只存在這支手機，不會同步給旅伴。刪掉主畫面的 App，資料可能會一起消失。</p>`;

  // 只改換算那一行，不重畫，游標才不會跳掉
  const add = root.querySelector('#add');
  if (add) add.oninput = () => { root.querySelector('#twd').textContent = twdText(add.elements.amount.value, add.elements.cur.value, load('rate', TRIP.rate)); };

  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.p) { part = b.dataset.p; again(); }
    if ('rate' in b.dataset) todayRate(root, b, again);
    if (b.dataset.g) {
      const extra = load('extra', {}), done = load('checks', {});
      const [text] = extra[b.dataset.g].splice(+b.dataset.i, 1);
      delete done[`${b.dataset.g}:${text}`];
      keep('extra', extra);
      keep('checks', done);
      again();
    }
    if (b.dataset.del && confirm('要刪除這筆嗎？')) {
      keep('ledger', load('ledger', []).filter(x => x.id !== b.dataset.del));
      again();
    }
  };
  root.onchange = e => {
    if (!e.target.dataset.k) return;
    const done = load('checks', {});
    if (e.target.checked) done[e.target.dataset.k] = true;
    else delete done[e.target.dataset.k];
    keep('checks', done);
    again();
  };
  root.onsubmit = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (e.target.dataset.add) {
      const id = e.target.dataset.add, text = f.t.trim();
      const extra = load('extra', {});
      const all = [...CHECKLIST.find(g => g.id === id).items, ...(extra[id] || [])];
      if (!text || all.includes(text)) return;
      (extra[id] ||= []).push(text);
      keep('extra', extra);
      again();
    } else if (e.target.id === 'rate') {
      const r = parseAmount(f.r);
      if (!r) return again('匯率要填大於 0 的數字。');
      keep('rate', r);
      if (!failed) keep('rateAt', null); // 自己填的就沒有匯率日期
      again(undefined, Object.fromEntries(new FormData(root.querySelector('#add'))));
    } else {
      const amount = parseAmount(f.amount);
      if (!f.what.trim()) return again('請填項目。', f);
      if (!amount) return again('金額要填大於 0 的數字。', f);
      keep('ledger', [...load('ledger', []), { id: Date.now().toString(36), date: f.date, what: f.what.trim(), amount, cur: f.cur, cat: f.cat, ...(f.pay && { pay: f.pay }) }]);
      again(undefined, { date: f.date, cat: f.cat, cur: f.cur, pay: f.pay });
    }
  };
}
