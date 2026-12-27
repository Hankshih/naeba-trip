// 各分頁共用的小零件
const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, c => ENT[c]);
export const tag = s => (s === 'tentative' ? '<em class="tag">暫定</em>' : s === 'todo' ? '<em class="tag q">待確認</em>' : '');
export const nav = p => `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" aria-label="導航到 ${esc(p.name)}">導航</a>`;
export const tel = n => `<a class="btn" href="tel:${n.replace(/-/g, '')}">${n}</a>`;
export const md = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;
export const week = d => '日一二三四五六'[new Date(d + 'T00:00:00Z').getUTCDay()];
export const stamp = ms => new Date(ms).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
