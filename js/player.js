/* playback engine + audio graph */
'use strict';
const Player = {
  ac: null, master: null, dest: null, els: new Map(), imgs: new Map(), t0: 0, tp0: 0, raf: 0, exporting: false, onTick: null,
  audio() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext; this.ac = new AC(); this.master = this.ac.createGain(); this.master.connect(this.ac.destination);
      this.dest = this.ac.createMediaStreamDestination(); this.master.connect(this.dest);
    } return this.ac;
  },
  img(m) {
    let i = this.imgs.get(m.id); if (!i) { i = new Image(); i.onload = () => requestRender(); i.src = m.url; this.imgs.set(m.id, i); } return i.complete && i.naturalWidth ? i : null;
  },
  entry(c, create) {
    let e = this.els.get(c.id); const m = V.media.get(c.mid); if (!m) return null;
    if (e && e.mid !== c.mid) { this.drop(c.id); e = null; }
    if (!e && create) {
      this.audio(); const el = document.createElement(m.kind === 'video' ? 'video' : 'audio'); el.preload = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 'metadata' : 'auto'; el.playsInline = true; el.crossOrigin = 'anonymous'; el.src = m.url;
      const src = this.ac.createMediaElementSource(el), gain = this.ac.createGain(); src.connect(gain); gain.connect(this.master);
      el.addEventListener('seeked', () => requestRender()); el.addEventListener('loadeddata', () => requestRender());
      e = { el, src, gain, mid: c.mid, lastSeek: 0 }; this.els.set(c.id, e);
    } return e;
  },
  frameEl(c) { const e = this.entry(c, true); return e ? e.el : null; },
  drop(id) { const e = this.els.get(id); if (!e) return; try { e.el.pause(); e.src.disconnect(); e.gain.disconnect(); } catch (x) { } e.el.removeAttribute('src'); e.el.load(); this.els.delete(id); },
  gc(all) { for (const id of [...this.els.keys()]) if (all || !clipById(id)) this.drop(id); },
  fadeGain(c, t) {
    let g = c.mute ? 0 : c.vol; const loc = t - c.start, rem = c.start + c.dur - t;
    if (c.fi > 0 && loc < c.fi) g *= clamp(loc / c.fi, 0, 1); if (c.fo > 0 && rem < c.fo) g *= clamp(rem / c.fo, 0, 1); return g;
  },
  sync(t, playing) {
    for (const c of V.P.clips) {
      if (!isAV(c)) continue;
      const active = t >= c.start - 1e-4 && t < c.start + c.dur;
      const near = !active && t < c.start && c.start - t < .8;
      let e = this.entry(c, active || near); if (!e) continue; const el = e.el;
      if (!active) {
        if (!el.paused) el.pause();
        if (near && c.type === 'video' && Math.abs(el.currentTime - c.in) > .15 && el.readyState > 0) { try { el.currentTime = c.in; } catch (x) { } }
        continue;
      }
      const src = c.in + (t - c.start) * c.speed; const rate = clamp(c.speed, .0625, 16);
      e.gain.gain.value = this.fadeGain(c, t);
      if (playing) {
        if (el.playbackRate !== rate) el.playbackRate = rate;
        if (el.paused) { try { el.currentTime = src; } catch (x) { } el.play().catch(() => { }); }
        else if (Math.abs(el.currentTime - src) > .35) { try { el.currentTime = src; } catch (x) { } }
      } else {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - src) > .03 && performance.now() - e.lastSeek > 30) { e.lastSeek = performance.now(); try { el.currentTime = src; } catch (x) { } }
      }
    }
  },
  play(from) {
    if (V.playing) return; const d = projDur(); if (d <= 0) { toast('أضف ملفاً إلى الخط الزمني أولاً'); return; }
    this.audio(); this.ac.resume(); if (V.t >= d - .05) V.t = 0; if (from != null) V.t = from;
    V.playing = true; this.t0 = performance.now(); this.tp0 = V.t; $('#bPlay').classList.add('on'); $('#bPlay').innerHTML = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
    const loop = () => {
      if (!V.playing) return; const t = this.tp0 + (performance.now() - this.t0) / 1000; const end = projDur();
      if (t >= end) { V.t = end; this.sync(end - .001, true); this.draw(); if (this.onTick) this.onTick(end); if (this.onEnd) { this.onEnd(); } else this.pause(); return; }
      V.t = t; this.sync(t, true); this.draw(); if (this.onTick) this.onTick(t); updatePlayhead(); this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  },
  pause() {
    if (!V.playing) return; V.playing = false; cancelAnimationFrame(this.raf); for (const e of this.els.values()) e.el.pause();
    $('#bPlay').classList.remove('on'); $('#bPlay').innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>'; requestRender();
  },
  draw() { const cv = $('#cv'); renderFrame(cv.getContext('2d'), V.t, cv.width, cv.height); updateSelBox(); }
};
let _rr = 0;
function requestRender() { if (_rr) return; _rr = requestAnimationFrame(() => { _rr = 0; if (V.playing && !Player.exporting) return; if (!Player.exporting) Player.sync(V.t, false); Player.draw(); }); }
function seek(t) {
  t = clamp(t, 0, Math.max(projDur(), 0)); const was = V.playing; if (was) Player.pause(); V.t = t; Player.sync(t, false); requestRender(); updatePlayhead(); updateTimeLabel();
}
function updateTimeLabel() { $('#tcur').textContent = fmtT(V.t); $('#ttot').textContent = fmtT(projDur()); }
function sizeCanvas() {
  const cv = $('#cv'); const long = 1280; const r = V.P.w / V.P.h; if (r >= 1) { cv.width = long; cv.height = Math.round(long / r); } else { cv.height = long; cv.width = Math.round(long * r); }
  cv.style.aspectRatio = `${V.P.w} / ${V.P.h}`; fitStage(); requestRender();
}
function fitStage() {
  const wrap = $('#stageWrap'), cv = $('#cv'); const aw = wrap.clientWidth - 16, ah = wrap.clientHeight - 16; const r = V.P.w / V.P.h; let w = aw, h = aw / r; if (h > ah) { h = ah; w = ah * r; }
  cv.style.width = Math.max(40, w) + 'px'; cv.style.height = Math.max(40, h) + 'px'; $('#selLayer').style.width = cv.style.width; $('#selLayer').style.height = cv.style.height; updateSelBox();
}
