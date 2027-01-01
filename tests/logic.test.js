import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

test('今天以日本時間判斷，台灣晚上 11 點已經是隔天', () => {
  assert.equal(L.jpToday(new Date('2027-02-19T23:30:00+08:00')), '2027-02-20');
  assert.equal(L.jpToday(new Date('2027-02-19T22:30:00+08:00')), '2027-02-19');
  assert.equal(L.jpTime(new Date('2027-02-20T10:02:00+08:00')), '11:02');
});

test('出發前停在第一天，結束後停在最後一天', () => {
  const pick = d => L.pickDay(d, '2027-02-19', '2027-02-25');
  assert.equal(pick('2026-12-28'), '2027-02-19');
  assert.equal(pick('2027-02-22'), '2027-02-22');
  assert.equal(pick('2027-03-01'), '2027-02-25');
  assert.equal(L.daysBetween('2026-12-28', '2027-02-19'), 53);
});

test('週末和國定假日走假日班表', () => {
  const h = ['2027-02-23'];
  assert.equal(L.tableFor('2027-02-20', h), 'holiday');
  assert.equal(L.tableFor('2027-02-23', h), 'holiday');
  assert.equal(L.tableFor('2027-02-24', h), 'weekday');
});

test('沒趕上時只列後面的班次', () => {
  const runs = [{ dep: '13:10' }, { dep: '13:35' }, { dep: '14:15' }];
  assert.deepEqual(L.laterRuns(runs, '13:10').map(r => r.dep), ['13:35', '14:15']);
  assert.deepEqual(L.laterRuns(runs, '14:15'), []);
});

test('住宿以入住日到退房前一晚計算', () => {
  const stays = [{ from: '2027-02-19', to: '2027-02-20', place: 'a' }, { from: '2027-02-20', to: '2027-02-24', place: 'b' }];
  assert.equal(L.stayOn('2027-02-19', stays).place, 'a');
  assert.equal(L.stayOn('2027-02-23', stays).place, 'b');
  assert.equal(L.stayOn('2027-02-24', stays), null);
});

test('下一件事跳過沒有時間的項目，at 優先於 time', () => {
  const items = [{ when: '上午' }, { time: '14:25', at: '15:25' }, { time: '18:00' }];
  assert.equal(L.nextIndex(items, '15:00'), 1);
  assert.equal(L.nextIndex(items, '15:30'), 2);
  assert.equal(L.nextIndex(items, '19:00'), -1);
});

test('金額只收大於 0 的數字', () => {
  assert.equal(L.parseAmount('1,500'), 1500);
  for (const bad of ['', '0', '-5', 'abc', ' ']) assert.equal(L.parseAmount(bad), null);
});

test('匯率網站的內容看得懂才用，取到小數 4 位', () => {
  assert.equal(L.parseRate({ result: 'success', rates: { TWD: 0.203594 } }), 0.2036);
  for (const bad of [null, {}, { result: 'error', rates: { TWD: 0.2 } }, { result: 'success' }, { result: 'success', rates: { TWD: 0 } }, { result: 'success', rates: { TWD: '0.2' } }]) assert.equal(L.parseRate(bad), null);
});

test('記帳換成台幣後加總', () => {
  const list = [
    { date: '2027-02-20', amount: 1000, cur: 'JPY' },
    { date: '2027-02-20', amount: 90, cur: 'TWD' },
    { date: '2027-02-21', amount: 500, cur: 'JPY' },
  ];
  assert.deepEqual(L.sumLedger(list, 0.21), { total: 405, byDay: { '2027-02-20': 300, '2027-02-21': 105 } });
});

test('付款方式：舊紀錄沒有 pay，顯示沒記', () => {
  const pays = [{ id: 'cash', name: '現金' }];
  assert.equal(L.payName('cash', pays), '現金');
  assert.equal(L.payName(undefined, pays), '沒記');
  assert.equal(L.payName('', pays), '沒記');
});

test('地圖座標和距離', () => {
  const b = { w: 138.745, e: 138.835, s: 36.775, n: 36.965 };
  assert.deepEqual(L.project(b, b.n, b.w), { x: 0, y: 0 });
  assert.deepEqual(L.project(b, b.s, b.e), { x: 1, y: 1 });
  assert.ok(Math.abs(L.aspect(b) - 5534 / 2097) < 0.01, '比例要和底圖一致');
  const d = L.metres({ lat: 36.9359839, lon: 138.8096335 }, { lat: 36.7919947, lon: 138.784672 });
  assert.ok(d > 16000 && d < 16300, `越後湯澤到苗場直線約 16 km，算出 ${d}`);
});

test('接下來：包含「下午」這類沒有時間的項目，做完的不算', () => {
  const items = [{ what: 'a', time: '11:02' }, { what: 'b', time: '13:10' }, { what: 'c', when: '下午' }];
  const names = (time, done = []) => L.upcoming(items, time, i => done.includes(i.what)).map(i => i.what);
  assert.deepEqual(names('10:00'), ['a']);
  assert.deepEqual(names('12:00'), ['b']);
  assert.deepEqual(names('10:00', ['a']), ['b']);
  assert.deepEqual(names('13:30'), ['c']);
  assert.deepEqual(names('13:30', ['c']), []);
  const back = [{ what: 'ski', when: '上午' }, { what: 'bus', time: '14:15' }];
  assert.deepEqual(L.upcoming(back, '14:00').map(i => i.what), ['ski', 'bus']);
  assert.deepEqual(L.upcoming(back, '15:00').map(i => i.what), []);
});

test('還有多久', () => {
  assert.equal(L.untilText('12:30', '13:10'), '還有 40 分');
  assert.equal(L.untilText('10:00', '13:10'), '還有 3 小時 10 分');
  assert.equal(L.untilText('10:00', '12:00'), '還有 2 小時');
  assert.equal(L.untilText('13:10', '13:10'), '就是現在');
});
