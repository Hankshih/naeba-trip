// 苗場的預報（Open-Meteo，不用金鑰）。抓不到就用上次存的
// 同一個座標抓兩個高度：第 0 個是山腳 900 m，第 1 個是山頂。高度只會修正氣溫，不會修正風
export const TOP = 1789;
const ENDPOINT = 'https://api.open-meteo.com/v1/forecast?latitude=36.795,36.795&longitude=138.786,138.786'
  + `&elevation=900,${TOP}`
  + '&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max,wind_gusts_10m_max'
  + '&timezone=Asia%2FTokyo&forecast_days=16';

const toDays = ([{ daily: d }, { daily: top }]) => d.time.map((date, i) => ({
  date, code: d.weather_code[i], max: d.temperature_2m_max[i], min: d.temperature_2m_min[i],
  snow: d.snowfall_sum[i], wind: d.wind_speed_10m_max[i],
  gust: d.wind_gusts_10m_max[i], topMax: top.temperature_2m_max[i], topMin: top.temperature_2m_min[i],
}));

export async function loadWeather(store, fetcher = fetch, now = Date.now()) {
  try {
    const r = await fetcher(ENDPOINT, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const fresh = { at: now, days: toDays(await r.json()) };
    store.save('weather', fresh);
    return { ...fresh, live: true };
  } catch {
    const old = store.load('weather', null);
    return old && { ...old, live: false };
  }
}

export function skyText(c) {
  if (c === 0) return '晴';
  if (c <= 2) return '晴時多雲';
  if (c === 3) return '陰';
  if (c <= 48) return '霧';
  if (c <= 67) return '雨';
  if (c <= 77 || c === 85 || c === 86) return '雪';
  if (c <= 82) return '陣雨';
  return '雷雨';
}

const n = x => Math.round(x) + 0; // 避免出現 -0

export function weatherLine(w, date) {
  if (w === undefined) return '讀取中';
  if (!w) return '目前沒有資料';
  const d = w.days.find(x => x.date === date);
  if (!d) return date > w.days.at(-1).date ? '出發前 16 天才有預報' : '';
  return [skyText(d.code), `${n(d.min)} 到 ${n(d.max)}°C`, d.snow >= 0.5 && `降雪 ${n(d.snow)} cm`, `風 ${n(d.wind)} km/h`]
    .filter(Boolean).join('　');
}

// 山頂那一行。舊版存在手機裡的資料沒有這些欄位，就不顯示
export function topLine(d) {
  return [
    d.topMin != null && d.topMax != null && `山頂 ${TOP.toLocaleString('en-US')} m　${n(d.topMin)} 到 ${n(d.topMax)}°C`,
    d.gust != null && `這一帶陣風 ${n(d.gust)} km/h`,
  ].filter(Boolean).join('　');
}
