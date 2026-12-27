// 手機裡的資料。同一個 GitHub 帳號的網頁共用儲存空間，所以名稱都加上 naeba-
const PREFIX = 'naeba-';
let broken = false;
export const isBroken = () => broken;

export function load(key, fallback) {
  try {
    const v = localStorage.getItem(PREFIX + key);
    return v === null ? fallback : JSON.parse(v);
  } catch {
    broken = true;
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    broken = true;
    return false;
  }
}
