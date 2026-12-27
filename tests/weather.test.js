import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWeather, weatherLine, skyText } from '../js/weather.js';

const json = {
  daily: {
    time: ['2027-02-20', '2027-02-21'], weather_code: [73, 0],
    temperature_2m_max: [-1.4, 2.1], temperature_2m_min: [-8.6, -6], snowfall_sum: [12.3, 0], wind_speed_10m_max: [18.2, 9],
  },
};
const memory = () => { const m = {}; return { load: (k, f) => m[k] ?? f, save: (k, v) => { m[k] = v; return true; } }; };
const ok = async () => ({ ok: true, json: async () => json });
const fail = async () => { throw new Error('沒網路'); };

test('抓到就存起來，之後失敗會用上次的', async () => {
  const s = memory();
  assert.equal(await loadWeather(s, fail, 1), null);
  const a = await loadWeather(s, ok, 100);
  assert.equal(a.live, true);
  assert.equal(a.days[0].snow, 12.3);
  const b = await loadWeather(s, fail, 200);
  assert.equal(b.live, false);
  assert.equal(b.at, 100);
  const c = await loadWeather(s, async () => ({ ok: false, status: 500 }), 300);
  assert.equal(c.at, 100);
});

test('天氣文字', async () => {
  const w = await loadWeather(memory(), ok, 1);
  assert.equal(weatherLine(w, '2027-02-20'), '雪　-9 到 -1°C　降雪 12 cm　風 18 km/h');
  assert.equal(weatherLine(w, '2027-02-21'), '晴　-6 到 2°C　風 9 km/h');
  assert.equal(weatherLine(w, '2027-03-20'), '出發前 16 天才有預報');
  assert.equal(weatherLine(w, '2027-01-01'), '');
  assert.equal(weatherLine(null, '2027-02-20'), '目前沒有資料');
  assert.equal(weatherLine(undefined, '2027-02-20'), '讀取中');
  assert.equal(skyText(86), '雪');
});
