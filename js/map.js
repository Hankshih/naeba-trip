import { project, aspect } from './logic.js';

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
    if (p.no) dot.textContent = p.no;
    b.append(dot);
    b.onclick = () => {
      if (!moved) pick(p.id);
    };
    inner.append(b);
    return { p, b, at };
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
    spread();
  }
  // 編號疊在一起會點不到，推開到剛好不重疊（螢幕上相隔 30px）
  function spread() {
    const near = marks.filter(m => m.p.no && !m.b.hidden).map(m => ({ m, x: m.at.x * W * s, y: m.at.y * H * s }));
    const from = near.map(n => [n.x, n.y]);
    for (let round = 0; round < 12; round++) {
      for (const [i, a] of near.entries()) for (const b of near.slice(i + 1)) {
        const dx = b.x - a.x || 0.1, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= 30) continue;
        const push = (30 - d) / 2 / d;
        a.x -= dx * push; a.y -= dy * push;
        b.x += dx * push; b.y += dy * push;
      }
    }
    near.forEach(({ m, x, y }, i) => {
      m.b.style.setProperty('--dx', (x - from[i][0]) / s + 'px');
      m.b.style.setProperty('--dy', (y - from[i][1]) / s + 'px');
    });
  }
  // 選一個地點；center 會把它移到中間，從下面清單點的時候用
  function pick(id, center = false) {
    const m = marks.find(x => x.p.id === id);
    if (!m) return;
    picked = id;
    if (center) {
      s = Math.max(s, cfg.home.zoom);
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

  const fingers = new Map();
  let start = null, pinch = null;
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const begin = () => {
    const f = [...fingers.values()];
    start = f.length === 1 ? { at: f[0], tx, ty } : null;
    pinch = f.length === 2 ? gap(f) : null;
  };
  box.addEventListener('pointerdown', e => {
    if (!fingers.size) moved = false;
    fingers.set(e.pointerId, local(e));
    begin();
  });
  box.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, local(e));
    const f = [...fingers.values()];
    if (pinch) {
      moved = true;
      const d = gap(f);
      zoomAt(d / pinch, (f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2);
      pinch = d;
    } else if (start) {
      const dx = f[0][0] - start.at[0], dy = f[0][1] - start.at[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) box.setPointerCapture(e.pointerId); // 開始拖才接管，不然點不到圖示
      moved = true;
      tx = start.tx + dx;
      ty = start.ty + dy;
      apply();
    }
  });
  const end = e => { fingers.delete(e.pointerId); begin(); };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(t, end);
  box.addEventListener('wheel', e => {
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0015), ...local(e));
  }, { passive: false });

  home();
  return {
    home, pick,
    zoom: f => zoomAt(f, box.clientWidth / 2, box.clientHeight / 2),
    all() { s = 0; apply(); },
    toggle(cat) { off.has(cat) ? off.delete(cat) : off.add(cat); apply(); return !off.has(cat); },
  };
}
