// 這個 repo 是公開的。上傳前確認沒有夾帶別的東西
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const git = (...a) => [...new Set(execFileSync('git', a, { cwd, encoding: 'utf8' }).split(/[\0\n]/).filter(Boolean))];
const tracked = git('ls-files', '-z');

// 名單以外的檔案一律擋下。真的要加新種類的檔案，先問過使用者再改這裡
const ALLOW = [
  /^(\.gitattributes|\.gitignore|\.githooks\/pre-push|CLAUDE\.md|README\.md|index\.html|manifest\.webmanifest|package\.json|sw\.js)$/,
  /^assets\/[\w-]+\.(png|jpg)$/,
  /^css\/[\w-]+\.css$/,
  /^js\/(views\/)?[\w-]+\.js$/,
  /^scripts\/[\w-]+\.mjs$/,
  /^tests\/[\w-]+\.test\.js$/,
  /^docs\/superpowers\/(plans|specs)\/[\w-]+\.md$/,
];
const PRIVATE = {
  email: /[\w.+%-]+@[\w-]+\.[A-Za-z]{2,}/,
  電腦路徑: /[\\/]Users[\\/]\w/i,
  金鑰: /gh[pousr]_\w{20,}|github_pat_\w{20,}|sk-[\w-]{20,}|AIza[\w-]{20,}|PRIVATE[ ]KEY/,
};

test('只有名單內的檔案，刪掉的舊檔也算', () => {
  // 刪掉的檔案還留在修改紀錄裡，上傳後一樣看得到
  const all = [...tracked, ...git('log', '-z', '--name-only', '--format=', 'HEAD')];
  assert.deepEqual([...new Set(all)].filter(f => !ALLOW.some(r => r.test(f))), []);
});

test('內容沒有 email、電腦路徑、金鑰', () => {
  const bad = [];
  for (const f of tracked.filter(f => !/\.(png|jpg)$/.test(f))) {
    const text = readFileSync(cwd + f, 'utf8');
    for (const [name, r] of Object.entries(PRIVATE)) if (r.test(text)) bad.push(`${f}：${name}`);
  }
  assert.deepEqual(bad, []);
});
