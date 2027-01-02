// 東京地鐵圖：自己畫的，用 canvas 才能在放大縮小時保持清楚
import { LINES, STATIONS } from './metro-data.js';
import { gestures } from './gestures.js';

export const numberOf = (line, name) => LINES[line].stops.indexOf(name) + (LINES[line].first || 1);
export const codeOf = (line, name) => line + String(numberOf(line, name)).padStart(2, '0');
export const linesAt = name => Object.keys(LINES).filter(id => LINES[id].stops.includes(name));

// 從上車站到下車站經過的每一站。環狀線走比較短的那邊
export function path({ line, from, to }) {
  const { stops, loop } = LINES[line];
  const a = stops.indexOf(from), b = stops.indexOf(to), n = stops.length;
  const walk = (step, count) => Array.from({ length: count + 1 }, (_, i) => stops[(a + step * i + n * count) % n]);
  const ways = loop ? [walk(1, (b - a + n) % n), walk(-1, (a - b + n) % n)] : [walk(Math.sign(b - a) || 1, Math.abs(b - a))];
  return ways.sort((x, y) => x.length - y.length)[0];
}

// 經緯度換成平面座標，1 單位是 1 公里
const KX = 111.32 * Math.cos((35.69 * Math.PI) / 180), KY = 110.95;
const POS = Object.fromEntries(Object.entries(STATIONS).map(([n, [lon, lat]]) => [n, { x: (lon - 139.6) * KX, y: (35.85 - lat) * KY }]));
const ALL = Object.keys(POS);

// 兩條線走同一段路時錯開，不然只看得到一條
const edges = id => { const { stops, loop } = LINES[id]; return stops.slice(1).map((b, i) => [stops[i], b]).concat(loop ? [[stops.at(-1), stops[0]]] : []); };
const key = (a, b) => (a < b ? a + b : b + a);
const share = {};
for (const id in LINES) for (const [a, b] of edges(id)) (share[key(a, b)] ||= []).push(id);
const SHAPE = Object.fromEntries(Object.keys(LINES).map(id => {
  const { stops, loop } = LINES[id];
  const pts = (loop ? [...stops, stops[0]] : stops).map(name => ({ name, ...POS[name], ox: 0, oy: 0, n: 0 }));
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i], ids = share[key(p.name, q.name)];
    const slot = ids.indexOf(id) - (ids.length - 1) / 2;
    const flip = p.name < q.name ? 1 : -1, len = Math.hypot(q.x - p.x, q.y - p.y);
    for (const r of [p, q]) { r.ox += (-(q.y - p.y) / len) * slot * flip; r.oy += ((q.x - p.x) / len) * slot * flip; r.n++; }
  }
  for (const r of pts) { r.ox /= r.n; r.oy /= r.n; }
  return [id, pts];
}));

const INK = '#14234D', PAPER = '#F7F6F1';
const FONT = '-apple-system, "PingFang TC", "Hiragino Sans", "Noto Sans TC", "Noto Sans CJK JP", sans-serif';

// mine：行程會搭到的每一段。onPick：點了車站
export function createMetro(box, mine, see, onPick) {
  const canvas = document.createElement('canvas');
  box.replaceChildren(canvas);
  const g = canvas.getContext('2d');
  const myStops = new Set(mine.flatMap(path)), myLines = new Set(mine.map(l => l.line));
  const ends = new Set(mine.flatMap(l => [l.from, l.to]));
  let s = 1, tx = 0, ty = 0, legs = [], also = see, picked = null, queued = false;
  const size = () => [box.clientWidth, box.clientHeight];
  const X = p => tx + p.x * s, Y = p => ty + p.y * s;

  function bounds(names) {
    const xs = names.map(n => POS[n].x), ys = names.map(n => POS[n].y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  }
  const [L, T, R, B] = bounds(ALL);
  const least = () => Math.min((box.clientWidth - 30) / (R - L), (box.clientHeight - 30) / (B - T));
  const MAX = 260;
  const clampS = v => Math.min(MAX, Math.max(least(), v));
  function apply() {
    const [vw, vh] = size();
    // 路線不會整張被拖到畫面外
    tx = Math.min(vw / 2 - L * s, Math.max(vw / 2 - R * s, tx));
    ty = Math.min(vh / 2 - T * s, Math.max(vh / 2 - B * s, ty));
    if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
  }
  function fit(names, pad, most = MAX) {
    const [vw, vh] = size(), [l, t, r, b] = bounds(names);
    s = clampS(Math.min((vw - pad * 2) / (r - l || 0.01), (vh - pad * 2) / (b - t || 0.01), most));
    tx = vw / 2 - ((l + r) / 2) * s;
    ty = vh / 2 - ((t + b) / 2) * s;
    apply();
  }
  function zoomAt(f, x, y) {
    const before = s;
    s = clampS(s * f);
    tx = x - ((x - tx) * s) / before;
    ty = y - ((y - ty) * s) / before;
    apply();
  }

  function stroke(pts, w, color, gap) {
    g.beginPath();
    pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p) + p.ox * gap, Y(p) + p.oy * gap));
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke();
  }
  // 這一段路在整條線上的點，錯開的量才會跟底下那條線一致
  const points = leg => path(leg).map(n => SHAPE[leg.line].find(p => p.name === n));

  function draw() {
    const [vw, vh] = size();
    if (!vw || !canvas.isConnected) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) { canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = PAPER;
    g.fillRect(0, 0, vw, vh);
    g.lineJoin = g.lineCap = 'round';
    const thin = s < 30 ? 2.5 : s < 90 ? 3.5 : 5, thick = thin + 4, gap = thin + 1;
    for (const id in LINES) stroke(SHAPE[id], thin, LINES[id].color, gap);
    // 會搭的那幾段：深藍外框加粗。選了某一趟，就只強調那一趟
    const strong = legs.length ? legs : mine;
    for (const l of strong) stroke(points(l), thick + 5, INK, gap);
    for (const l of strong) stroke(points(l), thick, LINES[l.line].color, gap);

    const on = (x, y, m = 0) => x > -m && y > -m && x < vw + m && y < vh + m;
    const hot = new Set(strong.flatMap(path)), hotEnds = new Set([...strong.flatMap(l => [l.from, l.to]), ...also]);
    const boxes = [];
    const hit = (l, t, r, b) => boxes.some(o => l < o[2] && r > o[0] && t < o[3] && b > o[1]);
    const shown = ALL.map(n => ({ n, x: X(POS[n]), y: Y(POS[n]), k: linesAt(n).length })).filter(p => on(p.x, p.y, 20));
    for (const p of shown) {
      const big = p.n === picked || hotEnds.has(p.n);
      if (!big && !hot.has(p.n) && s < 22 && p.k < 2) continue;
      const r = big ? (s < 30 ? 4 : 7) : hot.has(p.n) ? 5 : p.k > 1 ? Math.min(4.5, 2 + s / 20) : Math.min(3.5, 1.5 + s / 25);
      g.beginPath();
      g.arc(p.x, p.y, r, 0, 7);
      g.fillStyle = p.n === picked ? '#C92F1C' : '#fff';
      g.fill();
      g.lineWidth = big && s >= 30 ? 3 : 1.5;
      g.strokeStyle = INK;
      g.stroke();
      if (hot.has(p.n) || big) boxes.push([p.x - r, p.y - r, p.x + r, p.y + r]);
    }

    // 站名：先放會用到的，再放轉乘站，會蓋到別人就先不寫，放大後自然會出現
    const rank = p => (p.n === picked ? 0 : hotEnds.has(p.n) ? 1 : hot.has(p.n) ? 2 : ends.has(p.n) ? 3 : 9 - Math.min(p.k, 5));
    g.textBaseline = 'middle';
    for (const p of shown.sort((a, b) => rank(a) - rank(b))) {
      const q = rank(p);
      if (q > 3 && ((s < 16 && p.k < 4) || (s < 34 && p.k < 3) || (s < 48 && p.k < 2))) continue;
      const main = q < 3, px = q < 2 ? 15 : 13;
      g.font = `${main ? 700 : 500} ${px}px ${FONT}`;
      const w = g.measureText(p.n).width, d = q < 2 ? 12 : 9, h = px / 2 + 2;
      const spots = [[d, 0], [-d - w, 0], [-w / 2, -d - h + 2], [-w / 2, d + h - 2], [d - 3, -h - 2], [d - 3, h + 2], [-d - w + 3, -h - 2], [-d - w + 3, h + 2]];
      const at = spots.map(([a, b]) => [p.x + a, p.y + b]).find(([x, y]) => x > 2 && x + w < vw - 2 && y - h > 2 && y + h < vh - 2 && !hit(x - 2, y - h, x + w + 2, y + h));
      if (!at) continue;
      boxes.push([at[0] - 2, at[1] - h, at[0] + w + 2, at[1] + h]);
      g.lineWidth = 4;
      g.strokeStyle = main ? '#fff' : PAPER;
      g.strokeText(p.n, ...at);
      g.fillStyle = INK;
      g.fillText(p.n, ...at);
    }
    // 線上的代號：會搭的線先放
    const r = 9;
    g.textAlign = 'center';
    g.font = `700 10px ${FONT}`;
    for (const id of Object.keys(LINES).sort((a, b) => myLines.has(b) - myLines.has(a))) {
      const pts = SHAPE[id], drawn = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const x = (X(a) + X(b)) / 2 + ((a.ox + b.ox) / 2) * gap, y = (Y(a) + Y(b)) / 2 + ((a.oy + b.oy) / 2) * gap;
        if (!on(x, y, -r) || hit(x - r, y - r, x + r, y + r) || drawn.some(o => Math.hypot(o[0] - x, o[1] - y) < 150)) continue;
        drawn.push([x, y]);
        boxes.push([x - r, y - r, x + r, y + r]);
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fillStyle = '#fff';
        g.fill();
        g.lineWidth = 3;
        g.strokeStyle = LINES[id].color;
        g.stroke();
        g.fillStyle = INK;
        g.fillText(id, x, y + 0.5);
      }
    }
    g.textAlign = 'left';
  }

  gestures(box, {
    at: () => ({ tx, ty }),
    to(x, y) { tx = x; ty = y; apply(); },
    zoomAt,
    onTap(x, y) {
      const near = ALL.map(n => [Math.hypot(X(POS[n]) - x, Y(POS[n]) - y), n]).sort((a, b) => a[0] - b[0])[0];
      if (near[0] > 26) return;
      picked = near[1];
      apply();
      onPick(picked);
    },
  });
  const home = () => fit([...myStops, ...see], 46);
  new ResizeObserver(() => apply()).observe(box);
  home();
  return {
    home() { legs = []; also = see; picked = null; home(); },
    all() { s = 0; fit(ALL, 15); },
    zoom: f => zoomAt(f, box.clientWidth / 2, box.clientHeight / 2),
    show(list, more) { legs = list; also = more; picked = null; fit([...list.flatMap(path), ...more], 70, 150); },
  };
}
