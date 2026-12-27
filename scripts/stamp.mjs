// 依全部檔案的內容算出離線版本號，寫回 sw.js。改完任何東西都要跑：npm run stamp
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const LINE = /const VERSION = '[^']*'/;

export const listed = sw => [...sw.match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);

export function stampOf(sw) {
  const h = createHash('sha256').update(sw.replace(LINE, ''));
  for (const f of listed(sw)) if (f !== './') h.update(f).update(readFileSync(new URL(f, root)));
  return 'naeba-' + h.digest('hex').slice(0, 10);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('sw.js', root);
  const sw = readFileSync(file, 'utf8');
  const v = stampOf(sw);
  writeFileSync(file, sw.replace(LINE, `const VERSION = '${v}'`));
  console.log(v);
}
