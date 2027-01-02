import { project, aspect } from './logic.js';
import { icon, iconOf } from './icons.js';
import { gestures } from './gestures.js';

const W = 1000;

export function createMap(box, cfg, pins, onPick) {
  const H = W * aspect(cfg.bounds);
  const inner = document.createElement('div');
  inner.className = 'mapin';
  inner.style.width = W + 'px';
  inner.style.height = H + 'px';

  const addImage = (src, b) => {
    const a = project(cfg.bounds, b.n, b.w), c = project(cfg.bounds, b.s, b.e);
    const img = new Image();
    img.src = src;
    img.alt = '';
    img.draggable = false;
    img.style.cssText = `left:${a.x * 100}%;top:${a.y * 100}%;width:${(c.x - a.x) * 100}%;height:${(c.y - a.y) * 100}%`;
    inner.append(img);
  };
  addImage(cfg.img, cfg.bounds);
  if (cfg.detail) addImage(cfg.detail.img, cfg.detail.bounds);

  let s = 1, tx = 0, ty = 0, moved = false, picked = null;
  const off = new Set();
  const marks = pins.map(p => {
    const at = project(cfg.bounds, p.lat, p.lon);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pin c-' + p.cat;
    b.style.left = at.x * 100 + '%';
    b.style.top = at.y * 100 + '%';
    b.setAttribute('aria-label', p.name);
    b.setAttribute('aria-pressed', 'false');
    const dot = document.createElement('i');
    dot.innerHTML = icon(iconOf(p));
    const text = document.createElement('span');
    text.textContent = p.short || p.name;
    b.append(dot, text);
    b.onclick = () => {
      if (!moved) pick(p.id);
    };
    inner.append(b);
    return { p, b, at, text };
  });
  box.replaceChildren(inner);

  // 縮得很小時只留主要地點，次要地點（minor）放大一點才出現
  const visible = p => !off.has(p.cat) && (p.id === picked || cfg.always.includes(p.id) || (s >= cfg.near && (!p.minor || s >= cfg.minorFrom)));
  const clamp = (t, size, view) => (size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, t)));

  function apply() {
    const vw = box.clientWidth, vh = box.clientHeight;
    s = Math.min(cfg.max, Math.max(Math.min(vw / W, vh / H), s));
    tx = clamp(tx, W * s, vw);
    ty = clamp(ty, H * s, vh);
    inner.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    inner.style.setProperty('--k', 1 / s);
    for (const { p, b } of marks) {
      b.hidden = !visible(p);
      b.setAttribute('aria-pressed', String(p.id === picked));
    }
    label();
  }
  // 地點旁邊寫名字。從重要的開始放，右邊放不下就放左邊，會蓋到別人就先不寫，放大後自然會出現
  const rank = p => (p.id === picked ? 0 : cfg.always.includes(p.id) ? 1 : p.planned ? 2 : p.cat === 'eat' ? 5 : p.minor ? 4 : 3);
  function label() {
    const vw = box.clientWidth, vh = box.clientHeight;
    const near = marks.filter(m => !m.b.hidden).map(m => ({ m, x: tx + m.at.x * W * s, y: ty + m.at.y * H * s, r: m.p.id === picked ? 25 : m.p.cat === 'eat' ? 12 : 15 }))
      .sort((a, b) => rank(a.m.p) - rank(b.m.p));
    // 圖示會擠在一起時，比較不重要的先縮成小點，放大後再變回圖示
    const full = [];
    for (const n of near) {
      const small = n.m.p.id !== picked && full.some(o => Math.hypot(o.x - n.x, o.y - n.y) < o.r + n.r - 1);
      n.m.b.classList.toggle('small', small);
      if (small) n.r = 6;
      else full.push(n);
    }
    const taken = near.map(({ m, x, y, r }) => ({ m, l: x - r, t: y - r, r: x + r, b: y + r }));
    const free = (a, m) => a.l >= 2 && a.r <= vw - 2 && taken.every(o => o.m === m || a.r < o.l || a.l > o.r || a.b < o.t || a.t > o.b);
    for (const { m, x, y, r } of near) {
      m.text.className = 'off';
      if (x < 0 || y < 0 || x > vw || y > vh || r === 6 || (m.p.cat === 'eat' && m.p.id !== picked && s < cfg.minorFrom)) continue;
      const w = m.text.offsetWidth, gap = r + 4;
      const spots = { right: { l: x + gap, r: x + gap + w }, left: { l: x - gap - w, r: x - gap } };
      for (const [side, h] of Object.entries(spots)) {
        const a = { ...h, t: y - 10, b: y + 10 };
        if (!free(a, m)) continue;
        m.text.className = side;
        taken.push(a);
        break;
      }
    }
  }
  // 選一個地點；center 會把它移到中間，從下面清單點的時候用
  function pick(id, center = false) {
    const m = marks.find(x => x.p.id === id);
    if (!m) return;
    picked = id;
    if (center) {
      s = Math.max(s, cfg.pickZoom);
      tx = box.clientWidth / 2 - m.at.x * W * s;
      ty = box.clientHeight / 2 - m.at.y * H * s;
    }
    apply();
    onPick(m.p);
  }
  function zoomAt(f, x, y) {
    const before = s;
    s *= f;
    s = Math.min(cfg.max, Math.max(Math.min(box.clientWidth / W, box.clientHeight / H), s));
    tx = x - ((x - tx) * s) / before;
    ty = y - ((y - ty) * s) / before;
    apply();
  }
  function home() {
    const at = project(cfg.bounds, cfg.home.lat, cfg.home.lon);
    s = cfg.home.zoom;
    tx = box.clientWidth / 2 - at.x * W * s;
    ty = box.clientHeight / 2 - at.y * H * s;
    apply();
  }

  gestures(box, {
    at: () => ({ tx, ty }),
    to(x, y) { tx = x; ty = y; apply(); },
    zoomAt, skip: '.pin',
    onMove: v => { moved = v; },
  });

  home();
  return {
    home, pick,
    zoom: f => zoomAt(f, box.clientWidth / 2, box.clientHeight / 2),
    all() { s = 0; apply(); },
    toggle(cat) { off.has(cat) ? off.delete(cat) : off.add(cat); apply(); return !off.has(cat); },
  };
}
