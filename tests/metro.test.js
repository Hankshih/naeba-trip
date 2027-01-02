import test from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, RAILS, RAIL_LINKS, STAYS, PLACES } from '../js/data.js';
import { LINES, STATIONS } from '../js/metro-data.js';
import { codeOf, path } from '../js/metro.js';

test('13 條地鐵的站數正確，每一站都有位置', () => {
  const want = { G: 19, M: 25, H: 22, T: 23, C: 20, Y: 24, Z: 14, N: 19, F: 16, A: 20, I: 27, S: 21, E: 38, JY: 30 };
  for (const [id, n] of Object.entries(want)) assert.equal(LINES[id].stops.length, n, id);
  for (const [id, l] of Object.entries(LINES)) for (const s of l.stops) assert.ok(STATIONS[s], `${id} ${s}`);
});

test('車站編號和經過的站正確', () => {
  assert.equal(codeOf('H', '小伝馬町'), 'H15');
  assert.equal(codeOf('E', '新御徒町'), 'E10');
  assert.equal(codeOf('JB', '御茶ノ水'), 'JB18');
  assert.deepEqual(path({ line: 'H', from: '上野', to: '小伝馬町' }), ['上野', '仲御徒町', '秋葉原', '小伝馬町']);
  assert.deepEqual(path({ line: 'JY', from: '上野', to: '秋葉原' }), ['上野', '御徒町', '秋葉原']);
  assert.deepEqual(path({ line: 'JY', from: '東京', to: '有楽町' }), ['東京', '有楽町']);
});

test('會搭的路線：車站在線上，轉車接得起來', () => {
  for (const r of RAILS) {
    assert.ok(DAYS.some(d => d.date === r.date) && r.fare && r.after, r.id);
    if (r.see) assert.ok(STATIONS[r.see], r.see);
    r.legs.forEach((l, i) => {
      for (const s of [l.from, l.to]) assert.ok(LINES[l.line].stops.includes(s), `${r.id} ${s}`);
      if (i) assert.equal(l.from, r.legs[i - 1].to, r.id);
    });
  }
  assert.ok(RAIL_LINKS.every(l => l.url.startsWith('https://')));
});

test('換了東京的飯店，要重寫到飯店的路線', () => {
  for (const s of STAYS.filter(x => PLACES[x.place].map === 'tokyo')) assert.ok(RAILS.some(r => r.stay === s.place), `${s.place} 還沒寫怎麼搭`);
});
