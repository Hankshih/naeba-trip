// 各分頁共用的小零件
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ENT[c]);
export const tag = s => (s === 'tentative' ? '<em class="tag">暫定</em>' : s === 'todo' ? '<em class="tag q">待確認</em>' : '');
export const nav = p => `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" aria-label="導航到 ${esc(p.name)}">導航</a>`;
export const tel = n => `<a class="btn num" href="tel:${n.replace(/-/g, '')}">${n}</a>`;
export const md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
export const week = d => '日一二三四五六'[new Date(d + 'T00:00:00Z').getUTCDay()];
export const stamp = ms => new Date(ms).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

// 每個分頁最上面的插圖，字畫在圖裡。sky 是圖片最上緣的顏色，會延伸到瀏海後面
export const SKY = { trip: '#EBB11F', snow: '#6FA9CB', map: '#EFEDE4', move: '#C92F1C', list: '#1B2E63' };
export const hero = (id, title, extra = '', tall = false) => `<header class="hero${tall ? ' tall' : ''}" style="--sky:${SKY[id]}"><img src="assets/hero-${id}.jpg" alt=""><h1 class="sr">${title}</h1>${extra}</header>`;
export const head = (title, right = '') => `<div class="head"><h2>${title}</h2>${right}</div>`;

// 行程名稱用全形空白隔開名稱和路線，例如「巴士　越後湯澤 → 苗場」
export const split = what => { const i = what.indexOf('　'); return i < 0 ? [what, ''] : [what.slice(0, i), what.slice(i + 1)]; };

const CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const cn = n => (n < 10 ? CN[n] : (n < 20 ? '十' : n < 30 ? '廿' : '卅') + CN[n % 10]);
export const cnRange = (a, b) => {
  const [am, ad, bm, bd] = [a.slice(5, 7), a.slice(8, 10), b.slice(5, 7), b.slice(8, 10)].map(Number);
  return `${cn(am)}月${cn(ad)}日至${am === bm ? '' : cn(bm) + '月'}${cn(bd)}日`;
};
