import test from 'node:test';
import assert from 'node:assert/strict';
import { loadWeather, weatherLine, topLine, skyText } from '../js/weather.js';

const json = [{
  daily: {
    time: ['2027-02-20', '2027-02-21'], weather_code: [73, 0],
    temperature_2m_max: [-1.4, 2.1], temperature_2m_min: [-8.6, -6], snowfall_sum: [12.3, 0], wind_speed_10m_max: [18.2, 9], wind_gusts_10m_max: [97.6, 30],
  },
}, {
  daily: { temperature_2m_max: [-6.5, -2.2], temperature_2m_min: [-15.1, -11], wind_gusts_10m_max: [1, 1] },
}];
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

test('山頂另外一行，陣風用山腳那份；舊資料照常顯示', async () => {
  const s = memory();
  const w = await loadWeather(s, ok, 1);
  assert.equal(topLine(w.days[0]), '山頂 1,789 m　-15 到 -6°C　這一帶陣風 98 km/h');
  s.save('weather', { at: 1, days: [{ date: '2027-02-20', code: 73, max: -1.4, min: -8.6, snow: 12.3, wind: 18.2 }] });
  const old = await loadWeather(s, fail, 2);
  assert.equal(weatherLine(old, '2027-02-20'), '雪　-9 到 -1°C　降雪 12 cm　風 18 km/h');
  assert.equal(topLine(old.days[0]), '');
});

test('網址要兩個高度、有陣風', async () => {
  let url;
  await loadWeather(memory(), async u => { url = u; return ok(); }, 1);
  assert.match(url, /latitude=36\.795,36\.795&longitude=138\.786,138\.786&elevation=900,1789&/);
  assert.match(url, /wind_gusts_10m_max/);
});
