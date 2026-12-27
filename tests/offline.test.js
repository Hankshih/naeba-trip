import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { listed, stampOf } from '../scripts/stamp.mjs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const walk = dir => readdirSync(new URL(dir, root), { withFileTypes: true })
  .filter(e => !e.name.startsWith('.'))
  .flatMap(e => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [dir + e.name]));

test('離線清單和實際檔案一致', () => {
  const want = ['./', 'index.html', 'manifest.webmanifest', ...walk('css/'), ...walk('js/'), ...walk('assets/')];
  assert.deepEqual(listed(read('sw.js')).sort(), want.sort());
});

test('改了內容就要重算版本號（執行 npm run stamp）', () => {
  const sw = read('sw.js');
  assert.equal(sw.match(/const VERSION = '([^']*)'/)[1], stampOf(sw));
});

test('主畫面設定指到存在的圖示', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.display, 'standalone');
  for (const i of m.icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});
