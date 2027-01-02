// 地圖的手勢：單指拖曳、兩指縮放、連點兩下放大、滑鼠滾輪。苗場、上野、地鐵三張地圖共用
// view：at() 現在的位置；to(x, y) 移動；zoomAt(倍數, x, y)；onMove 說現在是不是在拖；onTap 是輕點空白處
export function gestures(box, { at, to, zoomAt, onMove, onTap, skip }) {
  const fingers = new Map();
  let start = null, pinch = null, moved = false;
  const local = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = ([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const setMoved = v => { moved = v; onMove?.(v); };
  const begin = () => {
    const f = [...fingers.values()];
    start = f.length === 1 ? { at: f[0], ...at() } : null;
    pinch = f.length === 2 ? { d: gap(f), mid: mid(f) } : null;
  };
  box.addEventListener('pointerdown', e => {
    if (!fingers.size) setMoved(false);
    fingers.set(e.pointerId, local(e));
    begin();
  });
  box.addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, local(e));
    const f = [...fingers.values()];
    if (pinch) {
      setMoved(true);
      const d = gap(f), m = mid(f), now = at();
      // 兩指可以一邊縮放、一邊移動
      to(now.tx + m[0] - pinch.mid[0], now.ty + m[1] - pinch.mid[1]);
      zoomAt(d / pinch.d, ...m);
      pinch = { d, mid: m };
    } else if (start) {
      const dx = f[0][0] - start.at[0], dy = f[0][1] - start.at[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      if (!moved) box.setPointerCapture(e.pointerId); // 開始拖才接管，不然點不到圖示
      setMoved(true);
      to(start.tx + dx, start.ty + dy);
    }
  });
  let last = { t: 0 };
  box.addEventListener('pointerup', e => {
    if (moved || fingers.size !== 1 || (skip && e.target.closest(skip))) return;
    const [x, y] = local(e);
    if (e.timeStamp - last.t < 300 && Math.hypot(x - last.x, y - last.y) < 30) { zoomAt(2, x, y); last = { t: 0 }; }
    else { last = { t: e.timeStamp, x, y }; onTap?.(x, y); }
  });
  const end = e => { fingers.delete(e.pointerId); begin(); };
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(t, end);
  box.addEventListener('wheel', e => {
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0015), ...local(e));
  }, { passive: false });
}
