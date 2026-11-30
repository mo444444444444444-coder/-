/* timeline UI */
'use strict';
const TRH = [38, 38, 46, 36, 36], RULER = 26;
function tlWidth() { return Math.max($('#tlScroll').clientWidth, (Math.max(projDur(), 10) + 20) * V.zoom); }
function renderTimeline() {
  const inner = $('#tlInner'); if (!inner) return; const W = tlWidth(); inner.style.width = W + 'px';
  drawRuler(W);
  const tracks = $('#tlTracks'); tracks.innerHTML = '';
  TRACKS.forEach((tr, i) => {
    const lane = document.createElement('div'); lane.className = 'lane ' + tr.kind; lane.dataset.track = i; lane.style.height = TRH[i] + 'px'; lane.style.width = W + 'px';
    V.P.clips.filter(c => c.track === i).forEach(c => lane.appendChild(clipEl(c))); tracks.appendChild(lane);
  });
  const labels = $('#tlLabels'); if (!labels.children.length) {
    TRACKS.forEach((tr, i) => { const d = document.createElement('div'); d.className = 'lab ' + tr.kind; d.style.height = TRH[i] + 'px'; d.textContent = tr.label; labels.appendChild(d); });
  }
  updatePlayhead();
}
function drawRuler(W) {
  const cv = $('#tlRuler'), dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = RULER * dpr; cv.style.width = W + 'px'; cv.style.height = RULER + 'px';
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, W, RULER); x.fillStyle = '#8b93a7'; x.font = '10px sans-serif'; x.strokeStyle = '#3a4152';
  const steps = [.1, .25, .5, 1, 2, 5, 10, 15, 30, 60, 120, 300]; let step = steps.find(s => s * V.zoom >= 70) || 300; const minor = step / 5;
  for (let t = 0; t * V.zoom < W; t += minor) { const px = Math.round(t * V.zoom) + .5; const major = Math.abs(t / step - Math.round(t / step)) < 1e-6; x.beginPath(); x.moveTo(px, major ? 10 : 18); x.lineTo(px, RULER); x.stroke(); if (major) x.fillText(fmtT(t).slice(0, step < 1 ? 8 : 5), px + 3, 11); }
}
function clipLabel(c) {
  if (c.type === 'text') return c.txt.s; if (c.type === 'sticker') return c.stk.e + ' ملصق'; if (c.type === 'shape') return 'شكل'; if (c.type === 'blur') return 'إخفاء ' + ({ blur: 'تمويه', pixel: 'بكسلة', black: 'أسود', white: 'أبيض' }[c.blr.mode] || '');
  const m = V.media.get(c.mid); return m ? m.name : '';
}
function clipEl(c) {
  const d = document.createElement('div'); d.className = 'clip t-' + c.type + (V.sel === c.id ? ' sel' : ''); d.dataset.id = c.id;
  d.style.left = c.start * V.zoom + 'px'; d.style.width = Math.max(6, c.dur * V.zoom) + 'px';
  const m = V.media.get(c.mid);
  if (c.type === 'video' && m && m.thumb) { d.style.backgroundImage = `url(${m.thumb})`; }
  d.innerHTML = '<i class="h h-l"></i><i class="h h-r"></i><span class="cl">' + esc(clipLabel(c)) + (c.speed !== 1 ? ' · ' + c.speed + 'x' : '') + '</span>';
  if ((c.type === 'audio' || c.type === 'video') && m && m.peaks) { const w = Math.max(6, c.dur * V.zoom); const cv = document.createElement('canvas'); const h = c.type === 'audio' ? 36 : 18; cv.width = Math.min(w, 4000); cv.height = h; cv.className = 'wf'; cv.style.width = w + 'px'; drawWave(cv, m, c); d.appendChild(cv); }
  return d;
}
function drawWave(cv, m, c) {
  const x = cv.getContext('2d'), w = cv.width, h = cv.height; x.clearRect(0, 0, w, h); x.fillStyle = c.type === 'audio' ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.55)';
  const pk = m.peaks, pps = m.pps; const t0 = c.in, span = c.dur * c.speed;
  for (let i = 0; i < w; i++) { const t = t0 + (i / w) * span; const v = pk[Math.floor(t * pps)] || 0; const bh = Math.max(1, v * h * .95); x.fillRect(i, c.type === 'audio' ? (h - bh) / 2 : h - bh, 1, bh); }
}
function updatePlayhead() {
  const ph = $('#playhead'); if (!ph) return; const x = V.t * V.zoom; ph.style.left = x + 'px';
  const sc = $('#tlScroll'); if (V.playing) { if (x > sc.scrollLeft + sc.clientWidth - 40) sc.scrollLeft = x - 60; else if (x < sc.scrollLeft) sc.scrollLeft = Math.max(0, x - 60); }
  updateTimeLabel();
}
function timeAt(clientX) { const sc = $('#tlScroll'); const r = sc.getBoundingClientRect(); return Math.max(0, (clientX - r.left + sc.scrollLeft) / V.zoom); }
function laneAt(clientY) { const lanes = $$('#tlTracks .lane'); for (const l of lanes) { const r = l.getBoundingClientRect(); if (clientY >= r.top && clientY < r.bottom) return +l.dataset.track; } const f = lanes[0].getBoundingClientRect(); return clientY < f.top ? 0 : lanes.length - 1; }
function snapPoints(excl) { const p = [0, V.t]; V.P.clips.forEach(c => { if (c.id !== excl) { p.push(c.start, c.start + c.dur); } }); return p; }
function snapVal(v, pts, tol) { let best = v, bd = tol; for (const p of pts) { const d = Math.abs(p - v); if (d < bd) { bd = d; best = p; } } return best; }
function freeSpot(track, start, dur, excl) {
  const lane = V.P.clips.filter(c => c.track === track && c.id !== excl).sort((a, b) => a.start - b.start); start = Math.max(0, start);
  const ok = s => s >= 0 && lane.every(c => s + dur <= c.start + 1e-4 || s >= c.start + c.dur - 1e-4); if (ok(start)) return start;
  const cands = []; lane.forEach(c => { cands.push(c.start + c.dur); cands.push(c.start - dur); }); return cands.filter(ok).sort((a, b) => Math.abs(a - start) - Math.abs(b - start))[0] ?? (lane.length ? lane[lane.length - 1].start + lane[lane.length - 1].dur : 0);
}
let drag = null;
function initTimeline() {
  const sc = $('#tlScroll');
  sc.addEventListener('pointerdown', e => {
    const ce = e.target.closest('.clip'); const onRuler = e.target.closest('#tlRuler');
    if (onRuler || (!ce && e.target.closest('#tlInner'))) {
      if (!onRuler) { V.sel = null; renderTimeline(); renderInspector(); updateSelBox(); }
      const mv = ev => seek(timeAt(ev.clientX)); mv(e); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); return;
    }
    if (!ce) return; const c = clipById(ce.dataset.id); if (!c) return; e.preventDefault();
    if (V.sel !== c.id) { V.sel = c.id; $$('#tlTracks .clip.sel').forEach(x => x.classList.remove('sel')); ce.classList.add('sel'); renderInspector(); updateSelBox(); }
    const mode = e.target.classList.contains('h-l') ? 'l' : e.target.classList.contains('h-r') ? 'r' : 'm';
    drag = { c, el: ce, mode, x0: e.clientX, y0: e.clientY, start: c.start, dur: c.dur, in: c.in, track: c.track, moved: false, pushed: false, tOff: timeAt(e.clientX) - c.start };
    ce.setPointerCapture && ce.setPointerCapture(e.pointerId);
  });
  addEventListener('pointermove', e => {
    if (!drag) return; const d = drag, c = d.c; if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 3) return; d.moved = true;
    const pts = snapPoints(c.id), tol = 9 / V.zoom, dt = (e.clientX - d.x0) / V.zoom, m = V.media.get(c.mid);
    if (d.mode === 'm') {
      let ns = Math.max(0, d.start + dt); if (V.snap) { const a = snapVal(ns, pts, tol), b = snapVal(ns + c.dur, pts, tol) - c.dur; const da = Math.abs(a - ns), db = Math.abs(b - ns); if (da > 0 && (db === 0 || da <= db)) ns = a; else if (db > 0) ns = b; }
      let nt = laneAt(e.clientY); const kind = TRACKS[d.track].kind; if (TRACKS[nt].kind !== kind) nt = d.track;
      d.ns = Math.max(0, ns); d.nt = nt; d.el.style.left = d.ns * V.zoom + 'px';
      const lane = $$('#tlTracks .lane')[nt]; if (d.el.parentNode !== lane) lane.appendChild(d.el);
    } else if (d.mode === 'l') {
      let ns = clamp(d.start + dt, 0, d.start + d.dur - .1); if (V.snap) ns = snapVal(ns, pts, tol);
      let delta = ns - d.start; let nin = d.in + delta * c.speed;
      if (isAV(c) && nin < 0) { nin = 0; delta = -d.in / c.speed; ns = d.start + delta; }
      d.ns = ns; d.nd = d.dur - delta; d.nin = nin; d.el.style.left = ns * V.zoom + 'px'; d.el.style.width = d.nd * V.zoom + 'px';
    } else {
      let nd = Math.max(.1, d.dur + dt); if (V.snap) nd = Math.max(.1, snapVal(d.start + nd, pts, tol) - d.start);
      if (isAV(c) && m) nd = Math.min(nd, (m.dur - c.in) / c.speed); d.nd = nd; d.el.style.width = nd * V.zoom + 'px';
    }
  });
  addEventListener('pointerup', () => {
    if (!drag) return; const d = drag; drag = null; if (!d.moved) { seekIfNoClipClick(d); return; }
    pushUndo(); const c = d.c;
    if (d.mode === 'm') { c.track = d.nt ?? c.track; c.start = freeSpot(c.track, d.ns ?? c.start, c.dur, c.id); }
    else if (d.mode === 'l') { c.start = d.ns; c.dur = d.nd; c.in = d.nin; }
    else { c.dur = d.nd; }
    afterEdit();
  });
  sc.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(V.zoom * (e.deltaY < 0 ? 1.15 : .87), e.clientX); } }, { passive: false });
  sc.addEventListener('dblclick', e => { const ce = e.target.closest('.clip'); if (ce) { const c = clipById(ce.dataset.id); if (c) { seek(c.start); } } });
  $('#zoomR').addEventListener('input', e => setZoom(+e.target.value));
  // media drop onto lanes
  sc.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/x-mid') || e.dataTransfer.types.includes('Files')) { e.preventDefault(); } });
  sc.addEventListener('drop', e => {
    const mid = e.dataTransfer.getData('text/x-mid'); if (!mid) return; e.preventDefault(); const lane = laneAt(e.clientY); addMediaClip(mid, timeAt(e.clientX), lane);
  });
}
function seekIfNoClipClick() { }
function setZoom(z, clientX) {
  const sc = $('#tlScroll'); const anchor = clientX != null ? timeAt(clientX) : V.t; const r = sc.getBoundingClientRect(); const off = clientX != null ? clientX - r.left : sc.clientWidth / 2;
  V.zoom = clamp(z, 8, 400); $('#zoomR').value = V.zoom; renderTimeline(); sc.scrollLeft = Math.max(0, anchor * V.zoom - off);
}
function fitZoom() { const d = projDur(); if (d > 0) setZoom(clamp(($('#tlScroll').clientWidth - 60) / d, 8, 400)); }

/* ---- edit actions ---- */
function addMediaClip(mid, at, track) {
  const m = V.media.get(mid); if (!m) return; const start = at != null ? at : V.t; let c;
  pushUndo();
  if (m.kind === 'audio') { const tr = track != null && TRACKS[track].kind === 'a' ? track : 3; c = makeClip('audio', { mid, track: tr, dur: m.dur, start: freeSpot(tr, start, m.dur) }); }
  else {
    const tr = track != null && TRACKS[track].kind === 'v' ? track : 2; const dur = m.kind === 'image' ? 5 : m.dur;
    c = makeClip(m.kind, { mid, track: tr, dur, start: 0 });
    if (m.kind === 'video') { if (!V.P.clips.some(x => VISUAL.includes(x.type) && x.type !== 'text')) setProjectAspectFromMedia(m); }
    c.start = freeSpot(tr, start, dur);
  }
  V.P.clips.push(c); V.sel = c.id; afterEdit(); seek(c.start);
  const sc = $('#tlScroll'); const x = c.start * V.zoom; if (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 80) sc.scrollLeft = Math.max(0, x - 40);
  return c;
}
function setProjectAspectFromMedia(m) {
  if (V.P.clips.length || !m.w) return; const r = m.w / m.h; let best = '16:9', bd = 9; for (const k in ASPECTS) { const [w, h] = ASPECTS[k]; const d = Math.abs(w / h - r); if (d < bd) { bd = d; best = k; } }
  setAspect(best, true);
}
function addOverlay(type, over) {
  pushUndo(); const tr = type === 'blur' ? 0 : 1; const dur = 4; const c = makeClip(type, Object.assign({ track: tr, dur, start: 0 }, over || {}));
  c.start = freeSpot(c.track, V.t, dur); V.P.clips.push(c); V.sel = c.id; afterEdit(); seek(c.start); if (innerWidth <= 980) switchTab('insp'); return c;
}
function splitAt(c, t) {
  if (!c || t <= c.start + .05 || t >= c.start + c.dur - .05) return null;
  const n = JSON.parse(JSON.stringify(c)); n.id = uid(); const cut = t - c.start; n.start = t; n.dur = c.dur - cut; n.in = c.in + cut * c.speed; c.dur = cut; if (c.fo) { n.fo = c.fo; c.fo = 0; } n.fi = 0; n.ai = 'none'; c.ao = 'none'; V.P.clips.push(n); return n;
}
function doSplit() {
  const c = selClip(); const t = V.t; let targets = c ? [c] : V.P.clips.filter(x => x.track !== undefined && t > x.start + .05 && t < x.start + x.dur - .05);
  if (!targets.length) { toast('ضع المؤشر داخل مقطع لتقسيمه'); return; }
  pushUndo(); let n = null; targets.forEach(x => { n = splitAt(x, t) || n; }); if (c && n) V.sel = n.id; afterEdit();
}
function doDelete(ripple) {
  const c = selClip(); if (!c) { toast('اختر مقطعاً أولاً'); return; }
  pushUndo(); V.P.clips = V.P.clips.filter(x => x.id !== c.id);
  if (ripple) V.P.clips.forEach(x => { if (x.track === c.track && x.start >= c.start + c.dur - 1e-4) x.start = Math.max(0, x.start - c.dur); });
  V.sel = null; afterEdit();
}
function doDuplicate() {
  const c = selClip(); if (!c) return; pushUndo(); const n = JSON.parse(JSON.stringify(c)); n.id = uid(); n.start = freeSpot(c.track, c.start + c.dur, c.dur); V.P.clips.push(n); V.sel = n.id; afterEdit(); seek(n.start);
}
function doSnapshot() {
  const c = selClip(); const cv = $('#cv'); const out = document.createElement('canvas'); out.width = V.P.w; out.height = V.P.h; renderFrame(out.getContext('2d'), V.t, out.width, out.height);
  out.toBlob(async b => { const m = await addBlobMedia(b, 'image', 'إطار ' + fmtT(V.t) + '.png'); const nc = addMediaClip(m.id, V.t, 1); if (nc) { nc.dur = 2; afterEdit(); } toast('تم التقاط الإطار كصورة على المسار ٢'); requestRender(); }, 'image/png');
}
function downloadFrame() {
  const out = document.createElement('canvas'); out.width = V.P.w; out.height = V.P.h; renderFrame(out.getContext('2d'), V.t, out.width, out.height);
  out.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'frame.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); requestRender(); }, 'image/png');
}
function detachAudio() {
  const c = selClip(); if (!c || c.type !== 'video') return; const m = V.media.get(c.mid); if (!m || m.hasAudio === false) { toast('هذا الفيديو لا يحتوي على صوت'); return; }
  pushUndo(); const a = makeClip('audio', { mid: c.mid, track: 3, start: 0, dur: c.dur, in: c.in, speed: c.speed, vol: c.vol }); a.start = freeSpot(3, c.start, c.dur); c.mute = true; V.P.clips.push(a); afterEdit(); toast('تم فصل الصوت إلى المسار الصوتي');
}
function setAspect(k, silent) {
  const [w, h] = ASPECTS[k]; V.P.aspect = k; V.P.w = w; V.P.h = h; const s = $('#aspectSel'); if (s) s.value = k; sizeCanvas(); renderInspector(); if (!silent) scheduleSave(); 
}
