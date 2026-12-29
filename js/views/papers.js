import { PAPERS } from '../data.js';
import * as photos from '../photos.js';
import { esc, hero, showBig, subTabs } from '../ui.js';

const FAIL = '這支手機存不了或讀不到圖片，請改用相簿看票券。';
const slotOf = id => PAPERS.find(p => p.id === id);

// 全螢幕看票券。這一格還沒有圖片就回傳 false
export async function open(id) {
  const mine = (await photos.all().catch(() => [])).filter(p => p.slot === id);
  if (!mine.length) return false;
  const urls = mine.map(photos.urlOf);
  showBig(`<h2>${esc(slotOf(id).name)}</h2>${urls.map((u, i) => `<img src="${u}" alt="${esc(slotOf(id).name)} 第 ${i + 1} 張">`).join('')}<p>掃不到的話，把螢幕亮度調高。</p>`,
    () => urls.forEach(u => URL.revokeObjectURL(u)));
  return true;
}

let urls = [];
export async function render(root, ctx, error) {
  root.innerHTML = `
    ${hero('move', '票券')}
    ${subTabs('papers')}
    ${error ? `<p class="err" role="alert">${error}</p>` : ''}
    <div class="card" id="slots"></div>
    <p class="fine">圖片只存在這支手機，不會上傳，沒網路也能看。要從主畫面的 App 加入，在 Safari 加的不會帶過去。刪掉 App 圖片可能會一起消失，相簿請留一份。PDF 請先截圖。</p>`;
  const box = root.querySelector('#slots');
  let list = [], broken = false;
  try { list = await photos.all(); } catch { broken = true; }
  if (!box.isConnected) return; // 讀取時已經切到別的分頁
  urls.forEach(u => URL.revokeObjectURL(u));
  urls = [];
  const thumb = p => { const u = photos.urlOf(p); urls.push(u); return u; };
  box.innerHTML = PAPERS.map(s => {
    const mine = list.filter(p => p.slot === s.id);
    return `<div class="row"><div class="what"><b>${esc(s.name)}</b>${s.note ? `<p>${esc(s.note)}</p>` : ''}
      ${mine.length ? `<div class="thumbs">${mine.map((p, i) => `<div><button type="button" data-paper="${s.id}" aria-label="放大 ${esc(s.name)} 第 ${i + 1} 張"><img src="${thumb(p)}" alt=""></button><button class="x" type="button" data-del="${p.id}" aria-label="刪除 ${esc(s.name)} 第 ${i + 1} 張">刪除</button></div>`).join('')}</div>` : ''}</div>
      <label class="btn file">加圖片<input type="file" accept="image/*" multiple data-slot="${s.id}" aria-label="加圖片到 ${esc(s.name)}"></label></div>`;
  }).join('') + (broken ? `<p class="err" role="alert">${FAIL}</p>` : '');

  root.onchange = async e => {
    const slot = e.target.dataset.slot;
    if (!slot) return;
    const files = [...e.target.files];
    let msg = files.some(f => !f.type.startsWith('image/')) ? '只能加圖片，PDF 請先截圖。' : '';
    try {
      for (const f of files) if (f.type.startsWith('image/')) await photos.add(slot, f);
    } catch { msg = FAIL; }
    if (box.isConnected) render(root, ctx, msg);
  };
  root.onclick = async e => {
    const id = e.target.closest('[data-del]')?.dataset.del;
    if (!id || !confirm('要刪除這張圖片嗎？')) return;
    let msg = '';
    try { await photos.remove(+id); } catch { msg = FAIL; }
    if (box.isConnected) render(root, ctx, msg);
  };
}
