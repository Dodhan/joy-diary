// Device-local font display only. No Firebase, external requests, or entry writes.
const dbName = "joy-diary-private-font-v1";
const family = "DiaryPrivateEuiyeon";
const key = "euiyeon";
const maxSize = 20 * 1024 * 1024;
const official = "https://www.ownglyph.com/trial/368dc898-8353-490d-9a65-c8fe9264c8f3";
let stored = null, loadedFace = null, busy = true, notice = "";
let queue = Promise.resolve();
const officialPreference = "joy-diary-official-euiyeon-v1";
let officialEnabled = false;
try { officialEnabled = localStorage.getItem(officialPreference) === "on"; } catch {}
function setOfficialPreference(enabled) {
  officialEnabled = enabled;
  try {
    if (enabled) localStorage.setItem(officialPreference, "on");
    else localStorage.removeItem(officialPreference);
  } catch { /* Still usable within this browser session. */ }
}
async function chooseOfficial() {
  return schedule(async () => {
    if (officialEnabled) { setOfficialPreference(false); return; }
    const faces = await document.fonts.load('400 18px "DiaryOfficialEuiyeon"', "온글잎 의연체");
    if (!faces.length) throw new Error("official font unavailable");
    setOfficialPreference(true);
  }, "의연체 웹폰트를 불러오지 못했어. 잠시 후 다시 시도해 줘.");
}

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
  if (officialEnabled) document.documentElement.setAttribute("data-diary-private-font", "official");
  else if (stored?.enabled && loadedFace) document.documentElement.setAttribute("data-diary-private-font", "on");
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
function schedule(task, errorMessage = "글꼴을 저장하거나 읽지 못했어. 압축을 푼 TTF·OTF·WOFF 파일인지 확인해 줘.") {
  queue = queue.then(async () => {
    busy = true; notice = ""; update();
    try { await task(); }
    catch { notice = errorMessage; }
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
    if (enabled) setOfficialPreference(false);
  });
}
document.addEventListener("diary-standard-font", () => {
  // Switching a normal font also disables the device-only override.
  setOfficialPreference(false);
  update();
  if (stored?.enabled || busy) void setEnabled(false);
});
function el(tag, text) { const node = document.createElement(tag); if (text) node.textContent = text; return node; }
class DiaryPrivateFont extends HTMLElement {
  connectedCallback() {
    if (this.renderBound) return;
    const panel = el("div"); panel.className = "private-font-panel";
    this.officialButton = el("button", "온글잎 의연체"); this.officialButton.type = "button"; this.officialButton.className = "official-font-toggle";
    this.officialButton.onclick = () => void chooseOfficial();
    const officialCaption = el("small","기본 제공 글꼴 · 다운로드 없이 선택");
    const personalHeading = el("strong","개인 글꼴");
    this.toggle = el("button", "개인 글꼴 사용"); this.toggle.type = "button"; this.toggle.className = "private-font-toggle";
    this.toggle.onclick = () => void setEnabled(officialEnabled || !stored?.enabled);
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
        stored = next; useFace(face); setOfficialPreference(false);
      });
    };
    this.importButton = el("button","폰트 파일 불러오기"); this.importButton.type = "button"; this.importButton.onclick = () => this.input.click();
    this.removeButton = el("button","저장된 글꼴 삭제"); this.removeButton.type = "button";
    this.removeButton.onclick = () => void schedule(async () => { await dbAction("readwrite", s => s.delete(key)); stored=null; useFace(null); });
    actions.append(this.importButton,this.removeButton);
    const link = el("a","공식 무료 폰트 다운로드"); link.href=official; link.target="_blank"; link.rel="noopener noreferrer";
    const info = el("small","의연체와 개인 글꼴 선택은 이 브라우저에 기억돼. 기존 일기 데이터는 그대로야. 개인 글꼴 파일은 이 기기에만 저장돼.");
    this.status = el("small"); this.status.setAttribute("role","status");
    panel.append(this.officialButton, officialCaption, personalHeading, this.toggle, actions, this.input, link, info, this.status);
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
    this.officialButton.disabled=busy;
    this.officialButton.setAttribute("aria-pressed",String(officialEnabled));
    this.toggle.classList.toggle("loaded",available);
    this.toggle.disabled=busy || !available;
    this.toggle.setAttribute("aria-pressed",String(!officialEnabled && available && !!stored.enabled));
    this.importButton.disabled=busy;
    this.importButton.textContent=available?"다른 폰트 파일 불러오기":"폰트 파일 불러오기";
    this.removeButton.hidden=!available;
    this.removeButton.disabled=busy;
    this.status.textContent=notice || (busy?"글꼴 확인 중…":officialEnabled?"온글잎 의연체 사용 중":available&&stored.enabled?"개인 글꼴 사용 중":"기존 글꼴 사용 중");
  }
}
customElements.define("diary-private-font", DiaryPrivateFont);
