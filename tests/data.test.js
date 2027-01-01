import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BACKUP, BUYS, PACK, TRIP, HOLIDAYS, PLACES, STAYS, BUSES, DAYS, SKI, CONTACTS, CHECKLIST, MAPS, CATS, PAPERS, PHRASES } from '../js/data.js';
import { ICONS, iconOf } from '../js/icons.js';
import { tableFor, packFor, daysBetween, project } from '../js/logic.js';

const STATUS = [undefined, 'confirmed', 'tentative', 'todo'];
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

test('每一天都有，沒有跳號', () => {
  assert.equal(DAYS.length, daysBetween(TRIP.start, TRIP.end) + 1);
  DAYS.forEach((d, i) => assert.equal(daysBetween(TRIP.start, d.date), i));
});

test('每一項都有內容，時間格式正確且照順序', () => {
  for (const d of DAYS) {
    let last = '';
    for (const it of d.items) {
      assert.ok(it.what && it.kind, `${d.date} 缺 what 或 kind`);
      assert.ok(it.time || it.when, `${d.date} ${it.what} 缺時間`);
      assert.ok(STATUS.includes(it.status), `${it.what} 狀態寫錯`);
      for (const k of ['time', 'end', 'at']) if (it[k]) assert.match(it[k], HHMM);
      if (it.place) assert.ok(PLACES[it.place], `找不到地點 ${it.place}`);
      if (it.time) { assert.ok(it.time >= last, `${d.date} ${it.what} 順序不對`); last = it.time; }
    }
  }
});

test('每晚都有住的地方，前後接得上', () => {
  assert.equal(STAYS[0].from, TRIP.start);
  assert.equal(STAYS.at(-1).to, TRIP.end);
  STAYS.forEach((s, i) => {
    assert.equal(PLACES[s.place]?.cat, 'stay', `${s.place} 不是住宿`);
    if (i) assert.equal(s.from, STAYS[i - 1].to);
  });
});

test('巴士用對平日或假日班表，要搭的那班真的存在', () => {
  let n = 0;
  for (const d of DAYS) for (const it of d.items.filter(i => i.bus)) {
    n++;
    const b = BUSES[it.bus];
    assert.equal(b.table, tableFor(d.date, HOLIDAYS), `${d.date} 班表類型不對`);
    const run = b.runs.find(r => r.dep === it.time);
    assert.equal(run?.arr, it.end, `${d.date} ${it.time} 這班對不上`);
  }
  assert.equal(n, 2);
  for (const b of Object.values(BUSES)) b.runs.forEach((r, i) => {
    assert.ok(r.dep < r.arr);
    if (i) assert.ok(r.dep > b.runs[i - 1].dep);
  });
});

test('停駛備案：三個滑雪日都有班表，時間照順序', () => {
  const ski = DAYS.filter(d => d.ski).map(d => tableFor(d.date, HOLIDAYS));
  assert.deepEqual(ski, ['holiday', 'weekday', 'holiday']);
  for (const k of ski) assert.ok(BACKUP.tables[k].go.length && BACKUP.tables[k].back.length);
  for (const t of Object.values(BACKUP.tables)) {
    assert.ok(t.pdf.startsWith('https://'));
    for (const runs of [t.go, t.back]) runs.forEach((r, i) => {
      assert.match(r.dep, HHMM);
      assert.match(r.arr, HHMM);
      assert.ok(r.dep < r.arr, r.dep);
      if (i) assert.ok(r.dep > runs[i - 1].dep, r.dep);
    });
    assert.equal(t.back.at(-1).dep, '18:58');
  }
});

test('地點都在地圖範圍內，分類存在', () => {
  for (const [id, p] of Object.entries(PLACES)) {
    const { x, y } = project(MAPS[p.map].bounds, p.lat, p.lon);
    assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `${id} 超出地圖`);
    assert.ok(CATS[p.cat], `${id} 分類不存在`);
  }
  for (const m of Object.values(MAPS)) for (const id of [...m.hubs, ...m.always]) assert.ok(PLACES[id], id);
});

test('聯絡方式有電話，沒有的要標待確認', () => {
  for (const c of CONTACTS) assert.ok(c.tel || c.status === 'todo', c.name);
  assert.ok(SKI.links.every(l => l.url.startsWith('https://')));
  assert.ok(CHECKLIST.every(g => g.items.length && new Set(g.items).size === g.items.length));
});

test('要買的東西都在出發前，連結是 https', () => {
  for (const b of BUYS) assert.ok(b.what && b.by < TRIP.start, b.what);
  for (const x of [...BUYS, ...DAYS.flatMap(d => d.items)]) if (x.link) assert.ok(x.link.name && x.link.url.startsWith('https://'), x.what);
});

test('出門前檢查：滑雪日和退房日才有，日期跟著行程和住宿走', () => {
  for (const list of Object.values(PACK)) assert.equal(new Set(list).size, list.length);
  const of = (date, stays = STAYS) => packFor(DAYS.find(d => d.date === date), stays, PACK);
  assert.deepEqual(DAYS.filter(d => of(d.date).length).map(d => d.date.slice(8)), ['20', '21', '22', '23', '24', '25']);
  assert.deepEqual(of('2027-02-22'), PACK.ski);
  assert.deepEqual(of('2027-02-24'), PACK.leave);
  // 滑雪日換飯店：兩份都要，重複的只列一次
  const both = of('2027-02-22', [{ from: '2027-02-20', to: '2027-02-22' }]);
  assert.ok(both.includes('雪票') && both.includes('護照'));
  assert.equal(both.filter(t => t === '手套').length, 1);
});

test('沒有 email，也沒有像訂位代號的文字', () => {
  const src = readFileSync(new URL('../js/data.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /[\w.+-]+@[\w-]+\.\w+/);
  const codes = (src.match(/\b[A-Z0-9]{6}\b/g) || []).filter(s => /[A-Z]/.test(s) && /\d/.test(s));
  assert.deepEqual(codes, []);
});

test('行程連到的票券都有格子，代號不重複', () => {
  const ids = PAPERS.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of [...DAYS.flatMap(d => d.items), SKI.ticket]) for (const id of x.papers || []) assert.ok(ids.includes(id), id);
});

test('要住的地方和租雪具的店都有日文名稱和地址，日文句都有中文', () => {
  for (const id of [...STAYS.map(s => s.place), SKI.rental.place]) assert.ok(PLACES[id].ja && PLACES[id].addr, `${id} 缺日文名稱或地址`);
  for (const g of PHRASES) for (const x of g.items) assert.ok(x.ja && x.zh, g.id);
});

test('每個地點都有圖示', () => {
  for (const [id, p] of Object.entries(PLACES)) assert.ok(ICONS.includes(iconOf(p)), id);
});
