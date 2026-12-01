/* أدواتك | ستوديو الفيديو - core: state, history, media, persistence */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (s, ms) => { s = Math.max(0, s || 0); const m = Math.floor(s / 60), r = s - m * 60; return String(m).padStart(2, '0') + ':' + (r < 10 ? '0' : '') + r.toFixed(ms ? 1 : 0).padStart(ms ? 4 : 2, '0').replace(/^(\d)$/, '0$1'); };
const fmtT = s => { s = Math.max(0, s || 0); const m = Math.floor(s / 60), r = Math.floor(s % 60), f = Math.floor((s % 1) * 100); return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0') + '.' + String(f).padStart(2, '0'); };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const TRACKS = [
  { id: 'V3', kind: 'v', label: 'فيديو ٣' },
  { id: 'V2', kind: 'v', label: 'فيديو ٢' },
  { id: 'V1', kind: 'v', label: 'فيديو ١' },
  { id: 'A1', kind: 'a', label: 'صوت ١' },
  { id: 'A2', kind: 'a', label: 'صوت ٢' }
];
const ASPECTS = {
  '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350], '4:3': [1440, 1080], '21:9': [2520, 1080]
};
const VISUAL = ['video', 'image', 'text', 'shape', 'sticker', 'blur'];

const V = {
  P: { name: 'مشروعي', aspect: '16:9', w: 1920, h: 1080, fps: 30, bg: '#000000', clips: [] },
  media: new Map(), sel: null, t: 0, playing: false, zoom: 80, snap: true, undo: [], redo: [], tab: 'media'
};

const defFilters = () => ({ br: 100, co: 100, sa: 100, bl: 0, gr: 0, se: 0, hu: 0, vig: 0, key: null });
function makeClip(type, o = {}) {
  const c = {
    id: uid(), type, mid: null, track: 2, start: 0, dur: 5, in: 0, speed: 1, vol: 1, mute: false, fi: 0, fo: 0,
    x: .5, y: .5, sc: 1, rot: 0, op: 1, flip: false, crop: { l: 0, t: 0, r: 0, b: 0 }, f: defFilters(),
    ai: 'none', ao: 'none', ad: .6
  };
  if (type === 'text') c.txt = { s: 'اكتب النص هنا', font: 'Cairo', size: 90, color: '#ffffff', stroke: '#000000', sw: 0, bg: '#000000', bgop: 0, bold: true, italic: false, align: 'center', shadow: true, w: .8 };
  if (type === 'shape') c.shp = { kind: 'rect', fill: '#ff3b6b', stroke: '#ffffff', sw: 0, w: .3, h: .2 };
  if (type === 'sticker') c.stk = { e: '⭐', size: 220 };
  if (type === 'blur') c.blr = { mode: 'blur', amt: 24, w: .3, h: .25, shape: 'rect' };
  return Object.assign(c, o);
}
const clipById = id => V.P.clips.find(c => c.id === id);
const selClip = () => V.sel ? clipById(V.sel) : null;
const projDur = () => V.P.clips.reduce((m, c) => Math.max(m, c.start + c.dur), 0);
const isAV = c => c.type === 'video' || c.type === 'audio';

/* ---------- history ---------- */
const snap = () => JSON.stringify(V.P.clips);
function pushUndo() { V.undo.push(snap()); if (V.undo.length > 120) V.undo.shift(); V.redo.length = 0; syncHistBtns(); }
function undo() { if (!V.undo.length) return; V.redo.push(snap()); V.P.clips = JSON.parse(V.undo.pop()); afterEdit(); syncHistBtns(); }
function redo() { if (!V.redo.length) return; V.undo.push(snap()); V.P.clips = JSON.parse(V.redo.pop()); afterEdit(); syncHistBtns(); }
function syncHistBtns() { const u = $('#bUndo'), r = $('#bRedo'); if (u) u.disabled = !V.undo.length; if (r) r.disabled = !V.redo.length; }
function afterEdit() {
  if (V.sel && !clipById(V.sel)) V.sel = null;
  Player.gc(); const eh = $('#emptyHint'); if (eh) eh.classList.toggle('hide', V.P.clips.length > 0); renderTimeline(); renderInspector(); requestRender(); scheduleSave(); updateTimeLabel();
}
function mutate(fn) { pushUndo(); fn(); afterEdit(); }

/* ---------- toast ---------- */
let toastT;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------- media ---------- */
const kindOf = f => { const t = (f.type || '').toLowerCase(), n = f.name || ''; return t.startsWith('video') ? 'video' : t.startsWith('audio') ? 'audio' : t.startsWith('image') ? 'image' : /\.(mp4|mov|m4v|webm|mkv|avi|3gp|3g2|mts|m2ts|ts|mpg|mpeg|wmv|flv|ogv|hevc)$/i.test(n) ? 'video' : /\.(mp3|wav|m4a|aac|ogg|oga|flac|opus|amr|wma|caf|aiff?)$/i.test(n) ? 'audio' : /\.(png|jpe?g|gif|webp|bmp|avif|heic|heif|svg)$/i.test(n) ? 'image' : (t === '' || t === 'application/octet-stream') ? 'video' : null; };
function thumbFrom(src, w, h) {
  const c = document.createElement('canvas'); const r = Math.min(160 / w, 90 / h) || 1; c.width = Math.max(2, Math.round(w * r)); c.height = Math.max(2, Math.round(h * r));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .6);
}
function probe(blob, kind, name) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob); const m = { id: uid(), name, kind, blob, url, dur: 5, w: 0, h: 0, thumb: '', peaks: null };
    if (kind === 'image') {
      const im = new Image(); im.onload = () => { m.w = im.naturalWidth; m.h = im.naturalHeight; m.thumb = thumbFrom(im, m.w, m.h); res(m); }; im.onerror = () => rej(new Error('image')); im.src = url;
    } else {
      const el = document.createElement(kind === 'video' ? 'video' : 'audio'); el.preload = 'metadata'; el.muted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.setAttribute('webkit-playsinline', '');
      let done = false; const fin = () => { if (done) return; done = true; res(m); };
      el.onerror = () => { if (!done) { done = true; rej(new Error('media')); } };
      el.onloadedmetadata = () => {
        m.dur = isFinite(el.duration) ? el.duration : 5;
        if (kind === 'video') {
          m.w = el.videoWidth; m.h = el.videoHeight;
          el.onseeked = () => { try { m.thumb = thumbFrom(el, m.w, m.h); } catch (e) { } fin(); };
          try { el.currentTime = Math.min(.1, m.dur / 2); } catch (e) { fin(); }
          setTimeout(fin, 2500);
        } else fin();
      };
      el.src = url; try { el.load(); } catch (e) { }
      setTimeout(() => { if (!done) { done = true; rej(new Error('timeout')); } }, 15000);
    }
  });
}
async function importFiles(files) {
  let n = 0, bad = 0; if (!files.length) return 0; toast('جارٍ فتح ' + files.length + ' ملف...', 2500);
  for (const f of files) {
    const k = kindOf(f); if (!k) { bad++; continue; }
    let m = null, kk = k; for (const kind of [k, ...['video', 'audio', 'image'].filter(x => x !== k)]) { try { m = await probe(f, kind, f.name || ('file-' + uid())); kk = kind; break; } catch (e) { m = null; } }
    if (m) { if (m.kind === 'video' && (Math.max(m.w, m.h) > 2200 || m.blob.size > 300 * 1048576) && IS_MOBILE) toast('ملف كبير (4K أو أكثر من 300 ميجا): قد يكون التحرير بطيئاً على الموبايل. يُفضّل تصوير بدقة 1080p', 6000); V.media.set(m.id, m); n++; renderMediaBin(); if (kk !== 'image') computePeaks(m); saveMedia(m); } else bad++;
  }
  if (n) toast('تم استيراد ' + n + ' ملف'); if (bad) toast('تعذر فتح ' + bad + ' ملف (صيغة أو ترميز غير مدعوم في هذا المتصفح، جرّب تصوير بصيغة H.264/MP4)', 4000);
  return n;
}
function addBlobMedia(blob, kind, name, extra) {
  return probe(blob, kind, name).then(m => { Object.assign(m, extra || {}); V.media.set(m.id, m); renderMediaBin(); if (kind !== 'image') computePeaks(m); saveMedia(m); return m; });
}
let _decCtx;
async function decodeBlob(blob) {
  _decCtx = _decCtx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
  const ab = await blob.arrayBuffer(); return await _decCtx.decodeAudioData(ab);
}
const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
async function computePeaks(m) {
  if (m.blob.size > (IS_MOBILE ? 30 : 220) * 1048576) { m.hasAudio = true; return; }
  try {
    const buf = await decodeBlob(m.blob); const d = buf.getChannelData(0); const per = Math.floor(buf.sampleRate / 40); const n = Math.ceil(d.length / per); const pk = new Float32Array(n);
    for (let i = 0; i < n; i++) { let mx = 0; const e = Math.min(d.length, (i + 1) * per); for (let j = i * per; j < e; j += 4) { const v = Math.abs(d[j]); if (v > mx) mx = v; } pk[i] = mx; }
    m.peaks = pk; m.pps = 40; m.hasAudio = true; renderTimeline();
  } catch (e) { m.hasAudio = false; }
}

/* ---------- persistence (IndexedDB) ---------- */
let _db;
function db() {
  return _db || (_db = new Promise((res, rej) => {
    const r = indexedDB.open('adwatak-video-studio', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('media'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
const idb = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); const rq = fn(s); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); };
async function saveMedia(m) { if (IS_MOBILE && m.blob.size > 120 * 1048576) return; try { await idb('media', 'readwrite', s => s.put({ id: m.id, name: m.name, kind: m.kind, blob: m.blob, dur: m.dur, w: m.w, h: m.h, thumb: m.thumb }, m.id)); } catch (e) { } }
let saveT;
function scheduleSave() {
  clearTimeout(saveT); setSaveState('...');
  saveT = setTimeout(async () => {
    try { await idb('kv', 'readwrite', s => s.put({ P: V.P, ids: [...V.media.keys()], ts: Date.now() }, 'project')); setSaveState('تم الحفظ تلقائياً'); } catch (e) { setSaveState('تعذر الحفظ'); }
  }, 900);
}
function setSaveState(t) { const e = $('#saveState'); if (e) e.textContent = t === '...' ? 'جارٍ الحفظ...' : t; }
async function loadSaved() {
  try {
    const d = await idb('kv', 'readonly', s => s.get('project')); if (!d || !d.P || !d.P.clips.length) return false;
    for (const id of d.ids) {
      const r = await idb('media', 'readonly', s => s.get(id)); if (!r) continue;
      const url = URL.createObjectURL(r.blob); V.media.set(id, { ...r, url, peaks: null }); if (r.kind !== 'image') computePeaks(V.media.get(id));
    }
    V.P = Object.assign(V.P, d.P); V.P.clips = V.P.clips.filter(c => !c.mid || V.media.has(c.mid)); return true;
  } catch (e) { return false; }
}
async function newProject() {
  if (!confirm('بدء مشروع جديد؟ سيتم مسح المشروع الحالي.')) return;
  Player.pause(); Player.gc(true); V.P = { name: 'مشروعي', aspect: V.P.aspect, w: V.P.w, h: V.P.h, fps: 30, bg: '#000000', clips: [] };
  V.media.clear(); V.sel = null; V.t = 0; V.undo = []; V.redo = [];
  try { await idb('kv', 'readwrite', s => s.delete('project')); await idb('media', 'readwrite', s => s.clear()); } catch (e) { }
  renderMediaBin(); afterEdit(); syncHistBtns(); seek(0); toast('مشروع جديد');
}
