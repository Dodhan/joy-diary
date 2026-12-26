// Device-local font display only. No Firebase, external requests, or entry writes.
const dbName = "joy-diary-private-font-v1";
const family = "DiaryPrivateEuiyeon";
const key = "euiyeon";
const maxSize = 20 * 1024 * 1024;
const official = "https://www.ownglyph.com/trial/368dc898-8353-490d-9a65-c8fe9264c8f3";
let stored = null, loadedFace = null, busy = true, notice = "";
let queue = Promise.resolve();

function dbOpen() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("fonts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function dbAction(mode, action) {
  const db = await dbOpen();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("fonts", mode);
      const req = action(tx.objectStore("fonts"));
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = tx.onerror = () => reject(tx.error || req.error);
    });
  } finally { db.close(); }
}
function update() {
  if (stored?.enabled && loadedFace) document.documentElement.setAttribute("data-diary-private-font", "on");
  else document.documentElement.removeAttribute("data-diary-private-font");
  document.dispatchEvent(new Event("diary-private-font-change"));
}
async function makeFace(bytes) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength < 12 || bytes.byteLength > maxSize) throw new Error("invalid font size");
  const signature = new DataView(bytes).getUint32(0);
  if (![0x00010000, 0x4f54544f, 0x774f4646, 0x774f4632, 0x74727565].includes(signature)) throw new Error("invalid font type");
  const face = new FontFace(family, bytes, {weight:"400", style:"normal"});
  await face.load();
  return face;
}
function useFace(face) {
  if (loadedFace) document.fonts.delete(loadedFace);
  loadedFace = face;
  if (face) document.fonts.add(face);
}
async function init() {
  try {
    const record = await dbAction("readonly", s => s.get(key));
    if (record) { const face = await makeFace(record.bytes); stored = record; useFace(face); }
  } catch { notice = "저장한 글꼴을 불러오지 못했어. 다시 파일을 선택해 줘."; }
  finally { busy = false; update(); }
}
function schedule(task) {
  queue = queue.then(async () => {
    busy = true; notice = ""; update();
    try { await task(); }
    catch { notice = "글꼴을 저장하거나 읽지 못했어. 압축을 푼 TTF·OTF·WOFF 파일인지 확인해 줘."; }
    finally { busy = false; update(); }
  });
  return queue;
}
queue = init();
function setEnabled(enabled) {
  return schedule(async () => {
    if (!stored || !loadedFace) return;
    const next = {...stored, enabled};
    await dbAction("readwrite", s => s.put(next, key));
    stored = next;
  });
}
document.addEventListener("diary-standard-font", () => {
  // Switching a normal font also disables the device-only override.
  if (stored?.enabled || busy) void setEnabled(false);
});
function el(tag, text) { const node = document.createElement(tag); if (text) node.textContent = text; return node; }
class DiaryPrivateFont extends HTMLElement {
  connectedCallback() {
    if (this.renderBound) return;
    const panel = el("div"); panel.className = "private-font-panel";
    this.toggle = el("button", "온글잎 의연체"); this.toggle.type = "button"; this.toggle.className = "private-font-toggle";
    this.toggle.onclick = () => void setEnabled(!stored?.enabled);
    const actions = el("div"); actions.className = "private-font-actions";
    this.input = el("input"); this.input.type = "file"; this.input.accept = ".ttf,.otf,.woff,.woff2"; this.input.hidden = true;
    this.input.onchange = () => {
      const file = this.input.files?.[0]; this.input.value = "";
      if (!file) return;
      void schedule(async () => {
        if (!/\.(ttf|otf|woff2?)$/i.test(file.name) || file.size > maxSize) throw new Error("invalid font");
        const bytes = await file.arrayBuffer();
        const face = await makeFace(bytes);
        const next = {bytes, enabled:true};
        await dbAction("readwrite", s => s.put(next, key));
        stored = next; useFace(face);
      });
    };
    this.importButton = el("button","폰트 파일 불러오기"); this.importButton.type = "button"; this.importButton.onclick = () => this.input.click();
    this.removeButton = el("button","저장된 글꼴 삭제"); this.removeButton.type = "button";
    this.removeButton.onclick = () => void schedule(async () => { await dbAction("readwrite", s => s.delete(key)); stored=null; useFace(null); });
    actions.append(this.importButton,this.removeButton);
    const link = el("a","공식 무료 폰트 다운로드"); link.href=official; link.target="_blank"; link.rel="noopener noreferrer";
    const info = el("small","이 기기의 제목·본문에만 적용돼. 다른 기기에서는 같은 파일을 한 번 불러와 줘. 일기에 저장된 글꼴과 데이터는 그대로야.");
    this.status = el("small"); this.status.setAttribute("role","status");
    panel.append(this.toggle, actions, this.input, link, info, this.status);
    this.replaceChildren(panel);
    this.renderBound = () => this.sync();
    document.addEventListener("diary-private-font-change",this.renderBound);
    this.sync();
  }
  disconnectedCallback() {
    document.removeEventListener("diary-private-font-change",this.renderBound);
    this.renderBound=null;
  }
  sync() {
    const available=!!loadedFace && !!stored;
    this.toggle.classList.toggle("loaded",available);
    this.toggle.disabled=busy || !available;
    this.toggle.setAttribute("aria-pressed",String(available && !!stored.enabled));
    this.importButton.disabled=busy;
    this.importButton.textContent=available?"다른 폰트 파일 불러오기":"폰트 파일 불러오기";
    this.removeButton.hidden=!available;
    this.removeButton.disabled=busy;
    this.status.textContent=notice || (busy?"글꼴 확인 중…":available?(stored.enabled?"의연체 사용 중":"기본 글꼴 사용 중"):"공식 파일을 내려받아 압축을 풀고 글꼴 파일을 선택해 줘.");
  }
}
customElements.define("diary-private-font", DiaryPrivateFont);
