// 票券圖片：存在這支手機的 IndexedDB，不會上傳
const DB = 'naeba-photos', BOX = 'photos';

function run(mode, work) {
  return new Promise((ok, fail) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(BOX, { keyPath: 'id', autoIncrement: true });
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const t = db.transaction(BOX, mode);
      const req = work(t.objectStore(BOX));
      t.oncomplete = () => { db.close(); ok(req.result); };
      t.onerror = t.onabort = () => { db.close(); fail(t.error); };
    };
  });
}

export const all = () => run('readonly', s => s.getAll());
export const remove = id => run('readwrite', s => s.delete(id));

export async function add(slot, file) {
  // 存原始內容，不縮圖，QR Code 才掃得到
  const data = await file.arrayBuffer();
  await run('readwrite', s => s.add({ slot, type: file.type, data }));
  navigator.storage?.persist?.().catch(() => {}); // 請手機不要自動清掉
}

export const urlOf = p => URL.createObjectURL(new Blob([p.data], { type: p.type }));
