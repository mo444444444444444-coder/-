/* frame renderer */
'use strict';
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
const backOut = p => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
const ANIMS = { none: 'بدون', fade: 'ظهور تدريجي', slideL: 'انزلاق من اليسار', slideR: 'انزلاق من اليمين', slideU: 'انزلاق من الأسفل', slideD: 'انزلاق من الأعلى', zoom: 'تكبير', pop: 'ارتداد', spin: 'دوران', blur: 'من التمويه', wipe: 'مسح من اليسار', wipeR: 'مسح من اليمين', circle: 'كشف دائري', flash: 'وميض أبيض', shake: 'اهتزاز', type: 'كتابة (للنص)' };
function applyAnim(kind, p, r) {
  const e = ease(p);
  switch (kind) {
    case 'fade': r.op *= e; break;
    case 'slideL': r.dx -= (1 - e) * .35; r.op *= Math.min(1, e * 2); break;
    case 'slideR': r.dx += (1 - e) * .35; r.op *= Math.min(1, e * 2); break;
    case 'slideU': r.dy += (1 - e) * .35; r.op *= Math.min(1, e * 2); break;
    case 'slideD': r.dy -= (1 - e) * .35; r.op *= Math.min(1, e * 2); break;
    case 'zoom': r.sc *= .4 + .6 * e; r.op *= e; break;
    case 'pop': r.sc *= Math.max(.01, backOut(p)); r.op *= Math.min(1, p * 4); break;
    case 'spin': r.rot += (1 - e) * -270; r.sc *= Math.max(.01, e); r.op *= e; break;
    case 'blur': r.blur += (1 - e) * 24; r.op *= e; break;
    case 'wipe': r.wipe = Math.min(r.wipe, e); r.wd = 1; break;
    case 'wipeR': r.wipe = Math.min(r.wipe, e); r.wd = -1; break;
    case 'circle': r.circle = Math.min(r.circle, e); r.op *= Math.min(1, p * 5); break;
    case 'flash': r.flash = Math.max(r.flash, 1 - p); break;
    case 'shake': r.dx += Math.sin(p * 50) * (1 - p) * .03; r.op *= Math.min(1, p * 4); break;
    case 'type': r.type = Math.min(r.type, p); break;
  }
}
function animState(c, t) {
  const r = { op: 1, dx: 0, dy: 0, sc: 1, rot: 0, blur: 0, wipe: 1, wd: 1, circle: 1, flash: 0, type: 1 };
  const loc = t - c.start, rem = c.start + c.dur - t;
  if (c.ai !== 'none' && loc < c.ad) applyAnim(c.ai, clamp(loc / c.ad, 0, 1), r);
  if (c.ao !== 'none' && rem < c.ad) applyAnim(c.ao, clamp(rem / c.ad, 0, 1), r);
  if (c.mo && c.mo.on) { const pr = ease(clamp((t - c.start) / Math.max(.1, c.dur), 0, 1)), L = (a, b) => a + (b - a) * pr; r.dx += L(c.mo.x1, c.mo.x2) - c.x; r.dy += L(c.mo.y1, c.mo.y2) - c.y; r.sc *= L(c.mo.s1, c.mo.s2) / c.sc; r.rot += L(c.mo.r1, c.mo.r2) - c.rot; }
  if (c.kb && c.kb !== 'none') { const pr = clamp((t - c.start) / Math.max(.1, c.dur), 0, 1);
    if (c.kb === 'in') r.sc *= 1 + .3 * pr; else if (c.kb === 'out') r.sc *= 1.3 - .3 * pr; else if (c.kb === 'left') { r.sc *= 1.25; r.dx += (.5 - pr) * .12; } else if (c.kb === 'right') { r.sc *= 1.25; r.dx -= (.5 - pr) * .12; } else if (c.kb === 'up') { r.sc *= 1.25; r.dy += (.5 - pr) * .12; } }
  if (c.type !== 'blur' && c.type !== 'audio') {
    if (c.fi > 0 && loc < c.fi) r.op *= clamp(loc / c.fi, 0, 1);
    if (c.fo > 0 && rem < c.fo) r.op *= clamp(rem / c.fo, 0, 1);
  }
  return r;
}
function filterStr(f, extraBlur, S) {
  const a = [];
  if (f.br !== 100) a.push(`brightness(${f.br}%)`); if (f.co !== 100) a.push(`contrast(${f.co}%)`); if (f.sa !== 100) a.push(`saturate(${f.sa}%)`);
  const bl = (f.bl || 0) * S + (extraBlur || 0) * S; if (bl > .1) a.push(`blur(${bl.toFixed(1)}px)`);
  if (f.gr) a.push(`grayscale(${f.gr}%)`); if (f.se) a.push(`sepia(${f.se}%)`); if (f.hu) a.push(`hue-rotate(${f.hu}deg)`);
  return a.length ? a.join(' ') : 'none';
}
const isArabic = s => /[\u0600-\u06FF]/.test(s);
const _tmp = { a: null, b: null };
function tmpCanvas(k, w, h) {
  let c = _tmp[k]; if (!c) c = _tmp[k] = document.createElement('canvas');
  w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c;
}
function wrapLines(ctx, text, maxW) {
  const out = [];
  for (const para of String(text).split('\n')) {
    const words = para.split(/\s+/); let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    out.push(line);
  }
  return out;
}
function shapePath(ctx, kind, w, h) {
  const x = -w / 2, y = -h / 2; ctx.beginPath();
  switch (kind) {
    case 'round': { const r = Math.min(w, h) * .22; ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); break; }
    case 'circle': ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2); break;
    case 'triangle': ctx.moveTo(0, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath(); break;
    case 'star': { const n = 5, R = Math.min(w, h) / 2, r = R * .45; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; const px = Math.cos(a) * rr * (w / Math.min(w, h)), py = Math.sin(a) * rr * (h / Math.min(w, h)); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); break; }
    case 'heart': { const s = Math.min(w, h); ctx.moveTo(0, s * .35); ctx.bezierCurveTo(-s * .65, -s * .05, -s * .35, -s * .55, 0, -s * .2); ctx.bezierCurveTo(s * .35, -s * .55, s * .65, -s * .05, 0, s * .35); ctx.closePath(); break; }
    case 'arrow': { const hh = h * .5; ctx.moveTo(x, -hh / 2); ctx.lineTo(x + w * .62, -hh / 2); ctx.lineTo(x + w * .62, y); ctx.lineTo(x + w, 0); ctx.lineTo(x + w * .62, y + h); ctx.lineTo(x + w * .62, hh / 2); ctx.lineTo(x, hh / 2); ctx.closePath(); break; }
    case 'line': ctx.rect(x, -h * .04, w, h * .08); break;
    default: ctx.rect(x, y, w, h);
  }
}
function applyKey(src, w, h, key) {
  const cv = tmpCanvas('b', w, h), cx = cv.getContext('2d', { willReadFrequently: true });
  cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0, cv.width, cv.height);
  const id = cx.getImageData(0, 0, cv.width, cv.height), d = id.data;
  const kr = parseInt(key.color.slice(1, 3), 16), kg = parseInt(key.color.slice(3, 5), 16), kb = parseInt(key.color.slice(5, 7), 16);
  const tol = key.tol * 4.4, soft = Math.max(1, key.soft * 3);
  for (let i = 0; i < d.length; i += 4) {
    const dr = d[i] - kr, dg = d[i + 1] - kg, db = d[i + 2] - kb; const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist < tol) d[i + 3] = 0; else if (dist < tol + soft) d[i + 3] = d[i + 3] * (dist - tol) / soft;
  }
  cx.putImageData(id, 0, 0); return cv;
}

function applyReveal(ctx, a, w, h) {
  if (a.wipe < 1) { ctx.beginPath(); ctx.rect(a.wd > 0 ? -w / 2 : w / 2 - w * a.wipe, -h / 2, w * a.wipe, h); ctx.clip(); }
  else if (a.circle < 1) { ctx.beginPath(); ctx.arc(0, 0, a.circle * Math.hypot(w, h) / 2, 0, Math.PI * 2); ctx.clip(); }
}
function drawClip(ctx, c, t, W, H) {
  const S = H / 1080, a = animState(c, t);
  const op = c.op * a.op; if (op <= .001) { c._box = null; return; }
  const cx = (c.x + a.dx) * W, cy = (c.y + a.dy) * H, rot = (c.rot + a.rot) * Math.PI / 180, sc = c.sc * a.sc;
  const mo = c.mo && c.mo.on; const setupBox = (w, h) => { c._box = mo ? { cx, cy, w: w * sc, h: h * sc, rot } : { cx: c.x * W, cy: c.y * H, w: w * c.sc, h: h * c.sc, rot: c.rot * Math.PI / 180 }; };
  ctx.save();
  if (c.type === 'blur') {
    const b = c.blr, bw = b.w * W, bh = b.h * H, bx = c.x * W, by = c.y * H;
    c._box = { cx: bx, cy: by, w: bw, h: bh, rot: 0 };
    const tmp = tmpCanvas('a', W, H), tc = tmp.getContext('2d'); tc.clearRect(0, 0, W, H); tc.drawImage(ctx.canvas, 0, 0, W, H);
    ctx.beginPath(); if (b.shape === 'ellipse') ctx.ellipse(bx, by, bw / 2, bh / 2, 0, 0, Math.PI * 2); else ctx.rect(bx - bw / 2, by - bh / 2, bw, bh); ctx.clip();
    ctx.globalAlpha = op;
    if (b.mode === 'blur') { ctx.filter = `blur(${(b.amt * S).toFixed(1)}px)`; ctx.drawImage(tmp, 0, 0); ctx.filter = 'none'; }
    else if (b.mode === 'pixel') {
      const ps = Math.max(4, b.amt * 1.2 * S); const sw = Math.max(1, Math.round(bw / ps)), sh = Math.max(1, Math.round(bh / ps));
      const sm = tmpCanvas('b', sw, sh), sx = sm.getContext('2d'); sx.imageSmoothingEnabled = true;
      sx.drawImage(tmp, bx - bw / 2, by - bh / 2, bw, bh, 0, 0, sw, sh); ctx.imageSmoothingEnabled = false; ctx.drawImage(sm, 0, 0, sw, sh, bx - bw / 2, by - bh / 2, bw, bh); ctx.imageSmoothingEnabled = true;
    } else { ctx.fillStyle = b.mode === 'white' ? '#fff' : '#000'; ctx.fillRect(0, 0, W, H); }
    ctx.restore(); return;
  }
  ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(c.flip ? -sc : sc, sc); ctx.globalAlpha = clamp(op, 0, 1);
  const flt = filterStr(c.f, a.blur, S);
  if (c.type === 'video' || c.type === 'image') {
    const m = V.media.get(c.mid); if (!m || !m.w) { ctx.restore(); return; }
    let src = c.type === 'image' ? Player.img(m) : Player.frameEl(c); if (!src) { ctx.restore(); return; }
    if (c.type === 'video' && src.readyState < 2) { if (c._last) src = c._last; else { ctx.restore(); return; } }
    const k = c.crop, sx = k.l * m.w, sy = k.t * m.h, sw = m.w * (1 - k.l - k.r), sh = m.h * (1 - k.t - k.b); if (sw < 2 || sh < 2) { ctx.restore(); return; }
    const fit = Math.min(W / sw, H / sh), dw = sw * fit, dh = sh * fit; setupBox(dw, dh);
    applyReveal(ctx, a, dw, dh);
    if (c.f.bg && c.f.bg.on) {
      const kw = Math.min(dw, 640), kc = applyBg(c, src, kw, kw * dh / dw); ctx.filter = flt; ctx.drawImage(kc, -dw / 2, -dh / 2, dw, dh);
    } else if (c.f.key && c.f.key.on) {
      const kc = applyKey(src, Math.min(dw, 960), Math.min(dw, 960) * dh / dw, c.f.key);
      ctx.filter = flt; ctx.drawImage(kc, -dw / 2, -dh / 2, dw, dh);
    } else { ctx.filter = flt; ctx.drawImage(src, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh); }
    ctx.filter = 'none';
    if (a.flash > 0) { ctx.globalAlpha = a.flash * .9; ctx.fillStyle = '#fff'; ctx.fillRect(-dw / 2, -dh / 2, dw, dh); ctx.globalAlpha = clamp(op, 0, 1); }
    if (c.f.vig > 0) { const g = ctx.createRadialGradient(0, 0, Math.min(dw, dh) * .25, 0, 0, Math.max(dw, dh) * .62); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${c.f.vig / 100})`); ctx.fillStyle = g; ctx.fillRect(-dw / 2, -dh / 2, dw, dh); }
  } else if (c.type === 'text') {
    const tx = c.txt; let s = tx.s; if (a.type < 1) s = s.slice(0, Math.floor(s.length * a.type));
    const fs = tx.size * S; ctx.font = `${tx.italic ? 'italic ' : ''}${tx.bold ? 700 : 400} ${fs}px "${tx.font}", Cairo, sans-serif`;
    const maxW = tx.w * W / sc; const full = wrapLines(ctx, tx.s, maxW); const lines = wrapLines(ctx, s, maxW); const lh = fs * 1.3;
    let bw = 0; for (const l of full) bw = Math.max(bw, ctx.measureText(l).width); const pad = fs * .3; const boxW = bw + pad * 2, boxH = full.length * lh + pad;
    setupBox(boxW, boxH);
    ctx.textBaseline = 'middle'; ctx.direction = isArabic(tx.s) ? 'rtl' : 'ltr';
    if (tx.bgop > 0) { ctx.globalAlpha *= tx.bgop; ctx.fillStyle = tx.bg; const r = fs * .25; ctx.beginPath(); ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, r); ctx.fill(); ctx.globalAlpha = clamp(op, 0, 1); }
    ctx.textAlign = tx.align; const ax = tx.align === 'center' ? 0 : tx.align === 'left' ? -bw / 2 : bw / 2;
    ctx.filter = flt;
    lines.forEach((l, i) => {
      const y = -boxH / 2 + pad / 2 + lh * (i + .5);
      if (tx.shadow) { ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = fs * .18; ctx.shadowOffsetY = fs * .05; }
      if (tx.sw > 0) { ctx.lineJoin = 'round'; ctx.lineWidth = tx.sw * S * 2; ctx.strokeStyle = tx.stroke; ctx.strokeText(l, ax, y); }
      ctx.fillStyle = tx.color; ctx.fillText(l, ax, y); ctx.shadowColor = 'transparent';
    });
    ctx.filter = 'none';
  } else if (c.type === 'shape') {
    const s = c.shp, w = s.w * W, h = s.h * H; setupBox(w, h);
    applyReveal(ctx, a, w, h);
    shapePath(ctx, s.kind, w, h); ctx.filter = flt; ctx.fillStyle = s.fill; ctx.fill(); if (s.sw > 0) { ctx.lineWidth = s.sw * S; ctx.strokeStyle = s.stroke; ctx.stroke(); } ctx.filter = 'none';
  } else if (c.type === 'sticker') {
    const fs = c.stk.size * S; ctx.font = `${fs}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
    ctx.filter = flt; ctx.fillText(c.stk.e, 0, fs * .06); ctx.filter = 'none'; setupBox(fs * 1.15, fs * 1.15);
  }
  ctx.restore();
}
const DRAW_ORDER = [2, 1, 0];
function renderFrame(ctx, t, W, H, o) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.fillStyle = V.P.bg; ctx.fillRect(0, 0, W, H);
  for (const tr of DRAW_ORDER) {
    const list = V.P.clips.filter(c => c.track === tr && VISUAL.includes(c.type) && t >= c.start - 1e-4 && t < c.start + c.dur).sort((a, b) => a.start - b.start);
    for (const c of list) drawClip(ctx, c, t, W, H);
  }
}
function hitTest(px, py) {
  const t = V.t; const order = [];
  for (const tr of [0, 1, 2]) V.P.clips.filter(c => c.track === tr && VISUAL.includes(c.type) && t >= c.start && t < c.start + c.dur).forEach(c => order.push(c));
  for (const c of order) {
    const b = c._box; if (!b) continue; const dx = px - b.cx, dy = py - b.cy, cs = Math.cos(-b.rot), sn = Math.sin(-b.rot);
    const lx = dx * cs - dy * sn, ly = dx * sn + dy * cs; if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return c;
  }
  return null;
}

/* background removal (MediaPipe selfie segmenter, runs in the browser) */
const Seg = {
  model: null, loading: null, ready: false,
  async load() {
    if (this.ready) return true; if (this.loading) return this.loading;
    this.loading = (async () => {
      try {
        const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
        const m = await import(base + '/vision_bundle.mjs'); const fs = await m.FilesetResolver.forVisionTasks(base + '/wasm');
        this.model = await m.ImageSegmenter.createFromOptions(fs, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true });
        this.ready = true; requestRender(); return true;
      } catch (e) { console.error(e); this.loading = null; toast('تعذر تحميل نموذج إزالة الخلفية. تأكد من الاتصال بالإنترنت.', 4500); return false; }
    })();
    return this.loading;
  }
};
function applyBg(c, src, w, h) {
  const cv = tmpCanvas('b', w, h), cx = cv.getContext('2d', { willReadFrequently: true }); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(src, 0, 0, cv.width, cv.height);
  if (!Seg.ready) { Seg.load(); return cv; }
  if (!c._mask || Math.abs(V.t - (c._mt ?? -9)) > .05 || c._mdim !== cv.width) {
    try { const r = Seg.model.segment(cv); const m = r.confidenceMasks[0]; c._mask = m.getAsFloat32Array().slice(); c._mw = m.width; c._mh = m.height; r.close && r.close(); } catch (e) { }
    c._mt = V.t; c._mdim = cv.width;
  }
  if (!c._mask) return cv;
  const W = cv.width, H = cv.height, id = cx.getImageData(0, 0, W, H), d = id.data, mk = c._mask, mw = c._mw, mh = c._mh;
  for (let y = 0; y < H; y++) { const my = Math.min(mh - 1, (y * mh / H) | 0) * mw; for (let x = 0; x < W; x++) { const v = mk[my + Math.min(mw - 1, (x * mw / W) | 0)]; const a = v <= .35 ? 0 : v >= .65 ? 1 : (v - .35) / .3; d[(y * W + x) * 4 + 3] *= a; } }
  cx.putImageData(id, 0, 0);
  if (c.f.bg.mode === 'blur') { const ba = tmpCanvas('a', W, H), bx = ba.getContext('2d'); bx.clearRect(0, 0, W, H); bx.filter = 'blur(' + Math.round(W / 40) + 'px)'; bx.drawImage(src, 0, 0, W, H); bx.filter = 'none'; bx.drawImage(cv, 0, 0); return ba; }
  return cv;
}
