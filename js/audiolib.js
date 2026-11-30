/* مكتبة الصوت: مؤثرات وموسيقى تُولَّد داخل المتصفح (بدون ملفات خارجية وبدون حقوق نشر) */
'use strict';
const SR = 44100;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
let _noiseBuf = null;
function noiseBuf(ctx) { if (!_noiseBuf || _noiseBuf.sampleRate !== ctx.sampleRate) { const n = ctx.sampleRate * 2; _noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); const d = _noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } return _noiseBuf; }
function env(ctx, out, t, a, d, vol, hold) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d + (hold || 0)); g.connect(out); return g; }
function tone(ctx, out, type, f, t, dur, vol, o) {
  o = o || {}; const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur); if (o.detune) osc.detune.value = o.detune;
  let node = osc; if (o.lp) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.lp, t); if (o.lp2) lp.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); lp.Q.value = o.q || .7; osc.connect(lp); node = lp; }
  const g = env(ctx, out, t, o.a || .005, dur, vol, o.hold); node.connect(g); osc.start(t); osc.stop(t + dur + (o.a || .005) + (o.hold || 0) + .05);
}
function noise(ctx, out, t, dur, vol, o) {
  o = o || {}; const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = true; const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur); f.Q.value = o.q || 1;
  s.connect(f); const g = env(ctx, out, t, o.a || .005, dur, vol, o.hold); f.connect(g); s.start(t, Math.random()); s.stop(t + dur + (o.a || .005) + (o.hold || 0) + .05);
}
const kick = (c, o, t, v = .9) => tone(c, o, 'sine', 150, t, .22, v, { f2: 42, a: .002 });
const snare = (c, o, t, v = .5) => { noise(c, o, t, .16, v, { type: 'highpass', f: 1800, a: .001 }); tone(c, o, 'triangle', 200, t, .1, v * .5, { f2: 120, a: .001 }); };
const clap = (c, o, t, v = .5) => { for (let i = 0; i < 3; i++) noise(c, o, t + i * .012, .09, v, { type: 'bandpass', f: 1500, q: .8, a: .001 }); };
const hat = (c, o, t, v = .18, open) => noise(c, o, t, open ? .25 : .045, v, { type: 'highpass', f: 7500, a: .001 });
const darbDum = (c, o, t, v = .8) => tone(c, o, 'sine', 180, t, .2, v, { f2: 70, a: .002 });
const darbTek = (c, o, t, v = .5) => { tone(c, o, 'triangle', 900, t, .06, v * .5, { f2: 500, a: .001 }); noise(c, o, t, .05, v * .4, { type: 'highpass', f: 3000, a: .001 }); };
function pluck(c, o, f, t, dur, v = .3, bright = 3000) { tone(c, o, 'sawtooth', f, t, dur, v, { lp: bright, lp2: 300, a: .003, q: 2 }); tone(c, o, 'triangle', f * 2, t, dur * .6, v * .3, { a: .002 }); }
function ep(c, o, f, t, dur, v = .2) { tone(c, o, 'sine', f, t, dur, v, { a: .01 }); tone(c, o, 'triangle', f * 2.005, t, dur * .5, v * .35, { a: .005 }); tone(c, o, 'sine', f * 4, t, dur * .15, v * .12, { a: .002 }); }
function pad(c, o, f, t, dur, v = .08, lp = 1400) { [-9, 0, 8].forEach(d => tone(c, o, 'sawtooth', f, t, dur * .5, v, { detune: d, lp, a: Math.min(1.4, dur * .35), hold: dur * .5, q: .5 })); }
function bell(c, o, f, t, dur = 1.6, v = .2) { tone(c, o, 'sine', f, t, dur, v, { a: .003 }); tone(c, o, 'sine', f * 2.76, t, dur * .5, v * .3, { a: .002 }); tone(c, o, 'sine', f * 5.4, t, dur * .25, v * .12, { a: .002 }); }

const SFX = [
  { id: 'whoosh', n: 'وووش', d: 1.1, f: (c, o) => { noise(c, o, 0, .9, .9, { f: 300, f2: 4000, q: 1.2, a: .35 }); } },
  { id: 'swoosh2', n: 'سووش سريع', d: .6, f: (c, o) => { noise(c, o, 0, .45, .9, { f: 5000, f2: 400, q: 1, a: .12 }); } },
  { id: 'pop', n: 'بوب', d: .25, f: (c, o) => { tone(c, o, 'sine', 700, 0, .1, .9, { f2: 150, a: .001 }); } },
  { id: 'click', n: 'نقرة', d: .12, f: (c, o) => { noise(c, o, 0, .02, .9, { type: 'highpass', f: 2500, a: .0005 }); tone(c, o, 'square', 1800, 0, .02, .2, { a: .0005 }); } },
  { id: 'correct', n: 'إجابة صحيحة', d: 1, f: (c, o) => { bell(c, o, 784, 0, .5, .4); bell(c, o, 1175, .12, .8, .4); bell(c, o, 1568, .26, .9, .35); } },
  { id: 'wrong', n: 'إجابة خاطئة', d: .7, f: (c, o) => { tone(c, o, 'sawtooth', 220, 0, .25, .35, { f2: 150 }); tone(c, o, 'sawtooth', 165, .22, .35, .35, { f2: 100 }); } },
  { id: 'tick', n: 'تكّة ساعة', d: .15, f: (c, o) => { tone(c, o, 'square', 1200, 0, .03, .25, { a: .0005 }); } },
  { id: 'drumroll', n: 'طبول ترقّب', d: 1.6, f: (c, o) => { for (let i = 0; i < 24; i++) noise(c, o, i * .06, .05, .3 + i * .02, { type: 'bandpass', f: 220, q: 1, a: .002 }); } },
  { id: 'cheer', n: 'تصفيق', d: 1.8, f: (c, o) => { for (let i = 0; i < 40; i++) noise(c, o, Math.random() * 1.4, .05, .5, { type: 'bandpass', f: 1500 + Math.random() * 2500, q: .8, a: .001 }); } },
  { id: 'chime3', n: 'جرس انتقال', d: 1.4, f: (c, o) => { bell(c, o, 659, 0, 1, .4); bell(c, o, 880, .2, 1, .4); bell(c, o, 1047, .4, 1, .35); } },
  { id: 'ding', n: 'دينج', d: 1.6, f: (c, o) => bell(c, o, 1318, 0, 1.5, .5) },
  { id: 'notif', n: 'إشعار', d: 1, f: (c, o) => { bell(c, o, 988, 0, .5, .4); bell(c, o, 1319, .13, .8, .4); } },
  { id: 'success', n: 'نجاح', d: 1.2, f: (c, o) => { [523, 659, 784, 1047].forEach((f, i) => bell(c, o, f, i * .09, .8, .3)); } },
  { id: 'error', n: 'خطأ', d: .7, f: (c, o) => { tone(c, o, 'square', 150, 0, .18, .35, { lp: 900 }); tone(c, o, 'square', 120, .22, .3, .35, { lp: 700 }); } },
  { id: 'coin', n: 'عملة', d: .8, f: (c, o) => { tone(c, o, 'square', 988, 0, .08, .25, { a: .002 }); tone(c, o, 'square', 1319, .08, .5, .25, { a: .002 }); } },
  { id: 'impact', n: 'ضربة قوية', d: 2.2, f: (c, o) => { tone(c, o, 'sine', 90, 0, 1.6, 1, { f2: 28, a: .002 }); noise(c, o, 0, 1.2, .8, { type: 'lowpass', f: 1500, f2: 100, a: .001 }); } },
  { id: 'boom', n: 'انفجار', d: 2.8, f: (c, o) => { noise(c, o, 0, 2, 1, { type: 'lowpass', f: 3000, f2: 60, a: .005 }); tone(c, o, 'sine', 70, 0, 2, 1, { f2: 25, a: .003 }); } },
  { id: 'riser', n: 'تصاعد', d: 3.2, f: (c, o) => { noise(c, o, 0, 3, .9, { f: 200, f2: 9000, q: 3, a: 2.8 }); tone(c, o, 'sawtooth', 120, 0, 3, .2, { f2: 900, lp: 2000, a: 2.8 }); } },
  { id: 'shutter', n: 'كاميرا', d: .35, f: (c, o) => { noise(c, o, 0, .03, .8, { type: 'highpass', f: 3000, a: .0005 }); noise(c, o, .09, .06, .6, { type: 'highpass', f: 1800, a: .0005 }); } },
  { id: 'laser', n: 'ليزر', d: .5, f: (c, o) => tone(c, o, 'sawtooth', 2400, 0, .35, .4, { f2: 200, lp: 5000, a: .001 }) },
  { id: 'sparkle', n: 'بريق سحري', d: 1.6, f: (c, o) => { for (let i = 0; i < 14; i++) bell(c, o, 1500 + Math.random() * 3500, i * .07, .5, .18); } },
  { id: 'heart', n: 'نبض قلب', d: 1.6, f: (c, o) => { [0, .25, .9, 1.15].forEach(t => tone(c, o, 'sine', 70, t, .18, .9, { f2: 40, a: .004 })); } },
  { id: 'tick', n: 'عقرب ساعة', d: 2.2, f: (c, o) => { for (let i = 0; i < 4; i++) { noise(c, o, i * .5, .02, .7, { type: 'highpass', f: 2500, a: .0005 }); tone(c, o, 'sine', i % 2 ? 900 : 1100, i * .5, .03, .2); } } },
  { id: 'glitch', n: 'جلتش', d: .8, f: (c, o) => { for (let i = 0; i < 9; i++) noise(c, o, i * .07 + Math.random() * .03, .04, .7, { type: 'bandpass', f: 400 + Math.random() * 6000, q: 6, a: .001 }); } },
  { id: 'applause', n: 'تصفيق', d: 3.2, f: (c, o) => { for (let i = 0; i < 160; i++) noise(c, o, Math.random() * 2.6, .03, .22 * Math.min(1, 1.5 - Math.abs(i / 160 - .5) * 1.2), { type: 'bandpass', f: 1500 + Math.random() * 2500, q: .7, a: .001 }); } },
  { id: 'drum', n: 'طبلة', d: 1, f: (c, o) => { darbDum(c, o, 0, 1); } },
  { id: 'rain', n: 'مطر', d: 4, f: (c, o) => { noise(c, o, 0, 3.5, .5, { type: 'highpass', f: 3500, a: .5, hold: 3 }); } },
  { id: 'wind', n: 'ريح', d: 4, f: (c, o) => { noise(c, o, 0, 3.6, .7, { f: 500, f2: 900, q: 2, a: 1.5, hold: 2 }); } }
];
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ch = (root, type) => { const iv = { M: [0, 4, 7], m: [0, 3, 7], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], 7: [0, 4, 7, 10] }[type]; return iv.map(i => root + i); };
const MUSIC = [
  { id: 'lofi', n: 'هادئ لو-فاي', bpm: 78, bars: 8, f: (c, o, spb) => {
    const prog = [[57, 'm7'], [53, 'M7'], [50, 'm7'], [52, '7']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb; ch(r + 12, ty).forEach(m => ep(c, o, mtof(m), t0, spb * 3.6, .1)); tone(c, o, 'sine', mtof(r - 12), t0, spb * 1.8, .45, { a: .01 }); tone(c, o, 'sine', mtof(r - 12), t0 + spb * 2.5, spb * 1.2, .35, { a: .01 });
      kick(c, o, t0, .7); kick(c, o, t0 + spb * 2.5, .55); snare(c, o, t0 + spb, .22); snare(c, o, t0 + spb * 3, .22); for (let i = 0; i < 8; i++) hat(c, o, t0 + i * spb / 2 + (i % 2 ? spb * .08 : 0), .08 + (i % 2) * .04);
      const sc = [0, 3, 5, 7, 10, 12]; for (let i = 0; i < 3; i++) if (Math.random() < .7) ep(c, o, mtof(r + 24 + sc[Math.floor(Math.random() * sc.length)]), t0 + spb * (i * 1.3 + .5), spb * .9, .08); } } },
  { id: 'pop', n: 'بوب مبهج', bpm: 118, bars: 8, f: (c, o, spb) => {
    const prog = [[48, 'M'], [55, 'M'], [57, 'm'], [53, 'M']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb; for (let i = 0; i < 4; i++) { kick(c, o, t0 + i * spb, .8); hat(c, o, t0 + i * spb + spb / 2, .16); } clap(c, o, t0 + spb, .35); clap(c, o, t0 + spb * 3, .35);
      [0, 1.5, 2, 3.5].forEach(x => ch(r + 12, ty).forEach(m => pluck(c, o, mtof(m), t0 + x * spb, spb * .45, .09, 3500))); for (let i = 0; i < 8; i++) tone(c, o, 'sawtooth', mtof(r - 12), t0 + i * spb / 2, spb * .4, .22, { lp: 500, a: .005 }); } } },
  { id: 'epic', n: 'ملحمي سينمائي', bpm: 90, bars: 8, f: (c, o, spb) => {
    const prog = [[50, 'm'], [46, 'M'], [53, 'M'], [48, 'M']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb; ch(r, ty).forEach(m => pad(c, o, mtof(m), t0, spb * 4, .09 + b * .006, 900 + b * 150)); tone(c, o, 'sine', mtof(r - 24), t0, spb * 4, .5, { a: .05 });
      kick(c, o, t0, 1); if (b > 1) { kick(c, o, t0 + spb * 2, .8); if (b > 3) [1, 3].forEach(x => snare(c, o, t0 + x * spb, .35)); } if (b >= 6) for (let i = 0; i < 16; i++) snare(c, o, t0 + i * spb / 4, .1 + i * .012);
      if (b > 3) ch(r + 24, ty).forEach((m, i) => bell(c, o, mtof(m), t0 + i * spb, spb * 1.5, .07)); } } },
  { id: 'happy', n: 'مرح (عود مبسط)', bpm: 108, bars: 8, f: (c, o, spb) => {
    const prog = [[60, 'M'], [65, 'M'], [67, 'M'], [60, 'M']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb, nn = ch(r, ty); for (let i = 0; i < 8; i++) pluck(c, o, mtof(nn[[0, 1, 2, 1, 0, 1, 2, 1][i]] + (i % 4 === 3 ? 12 : 0)), t0 + i * spb / 2, spb * .6, .17, 4500);
      tone(c, o, 'sine', mtof(r - 24), t0, spb * .8, .5, { a: .005 }); tone(c, o, 'sine', mtof(r - 17), t0 + 2 * spb, spb * .8, .4, { a: .005 }); for (let i = 0; i < 8; i++) hat(c, o, t0 + i * spb / 2 + spb / 4, .06); } } },
  { id: 'electro', n: 'إلكتروني حماسي', bpm: 124, bars: 8, f: (c, o, spb) => {
    const prog = [[57, 'm'], [53, 'M'], [48, 'M'], [55, 'M']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb, nn = ch(r + 12, ty);
      for (let i = 0; i < 4; i++) { kick(c, o, t0 + i * spb, 1); hat(c, o, t0 + i * spb + spb / 2, .2, true); } clap(c, o, t0 + spb, .4); clap(c, o, t0 + 3 * spb, .4);
      for (let i = 0; i < 16; i++) tone(c, o, 'sawtooth', mtof(nn[i % 3] + (i % 8 > 4 ? 12 : 0)), t0 + i * spb / 4, spb * .22, .12, { lp: 2500, lp2: 600, a: .002, q: 4 });
      for (let i = 0; i < 8; i++) tone(c, o, 'sawtooth', mtof(r - 24), t0 + i * spb / 2 + spb / 4, spb * .3, .3, { lp: 400, a: .003 }); } } },
  { id: 'ambient', n: 'هادئ (أجواء)', bpm: 60, bars: 8, f: (c, o, spb) => {
    const prog = [[52, 'M7'], [57, 'm7'], [50, 'M7'], [55, 'M']];
    for (let b = 0; b < 8; b++) { const [r, ty] = prog[b % 4], t0 = b * 4 * spb; ch(r, ty).forEach(m => pad(c, o, mtof(m), t0, spb * 4.2, .1, 900)); if (b % 2 === 0) bell(c, o, mtof(r + 24 + [0, 4, 7][b % 3]), t0 + spb, 3, .09); bell(c, o, mtof(r + 31), t0 + spb * 2.5, 3, .06); } } },
  { id: 'suspense', n: 'غموض وتشويق', bpm: 70, bars: 8, f: (c, o, spb) => {
    for (let b = 0; b < 8; b++) { const t0 = b * 4 * spb; tone(c, o, 'sawtooth', mtof(33), t0, spb * 4, .25, { lp: 220, a: 1, hold: spb * 2 }); tone(c, o, 'sawtooth', mtof(34), t0 + spb * 2, spb * 2, .12, { lp: 300, a: .8 });
      [0, .25].forEach(x => tone(c, o, 'sine', 60, t0 + x * spb * 2, .18, .8, { f2: 38, a: .004 })); [0, .25].forEach(x => tone(c, o, 'sine', 60, t0 + spb * 2 + x * spb * 2, .18, .8, { f2: 38, a: .004 })); if (b % 2) bell(c, o, mtof(81 + (b % 3)), t0 + spb * 3, 2.2, .06); if (b > 5) noise(c, o, t0, spb * 4, .25, { f: 300, f2: 5000, q: 3, a: spb * 3.8 }); } } },
  { id: 'arabic', n: 'شرقي (مقام حجاز)', bpm: 100, bars: 8, f: (c, o, spb) => {
    const sc = [62, 63, 66, 67, 69, 70, 72, 74]; const mel = [[0, 1, 2, 1, 0, 0, 1, 0], [2, 3, 4, 3, 2, 1, 2, 1], [4, 5, 4, 3, 2, 3, 2, 0], [2, 1, 0, 1, 2, 3, 2, 0]];
    for (let b = 0; b < 8; b++) { const t0 = b * 4 * spb; pad(c, o, mtof(50), t0, spb * 4, .07, 700); pad(c, o, mtof(57), t0, spb * 4, .05, 700);
      [0, 1.5, 2.5].forEach(x => (x === 0 ? darbDum : darbTek)(c, o, t0 + x * spb, .8)); [1, 3, 3.5].forEach(x => darbTek(c, o, t0 + x * spb, .5)); darbDum(c, o, t0 + 2 * spb, .7);
      mel[b % 4].forEach((n, i) => { if (b < 2 && i % 2) return; pluck(c, o, mtof(sc[n]), t0 + i * spb / 2, spb * .55, .22, 3800); }); } } }
];
function renderBuf(dur, build, spb) {
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(SR * dur), SR);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; const out = ctx.createGain(); out.gain.value = .8; comp.connect(out); out.connect(ctx.destination);
  build(ctx, comp, spb); return ctx.startRendering();
}
function bufToWav(buf) {
  const n = buf.length, ch = buf.numberOfChannels, ab = new ArrayBuffer(44 + n * ch * 2), v = new DataView(ab);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, n * ch * 2, true);
  const d = []; for (let c = 0; c < ch; c++) d.push(buf.getChannelData(c)); let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = clamp(d[c][i], -1, 1); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Blob([ab], { type: 'audio/wav' });
}
const _libCache = new Map();
async function libBlob(item, kind) {
  const key = kind + item.id; if (_libCache.has(key)) return _libCache.get(key);
  let buf; if (kind === 'sfx') buf = await renderBuf(item.d, item.f); else { const spb = 60 / item.bpm; buf = await renderBuf(item.bars * 4 * spb + 1.5, item.f, spb); }
  if (kind === 'music') { // loop-safe fade tail
    const d = buf.length, fade = SR * .6; for (let c = 0; c < buf.numberOfChannels; c++) { const a = buf.getChannelData(c); for (let i = 0; i < fade; i++) a[d - 1 - i] *= i / fade; }
  }
  const blob = bufToWav(buf); blob.dur = buf.duration; _libCache.set(key, blob); return blob;
}
let _prev;
async function previewLib(item, kind, btn) {
  if (_prev) { _prev.pause(); _prev = null; $$('.libbtn.playing').forEach(b => b.classList.remove('playing')); }
  if (btn.classList.contains('busy')) return; btn.classList.add('busy'); const blob = await libBlob(item, kind); btn.classList.remove('busy'); btn.classList.add('playing');
  const a = new Audio(URL.createObjectURL(blob)); _prev = a; a.onended = () => btn.classList.remove('playing'); a.play();
}
async function addLibItem(item, kind, btn) {
  btn.classList.add('busy'); const blob = await libBlob(item, kind); const f = new File([blob], (kind === 'sfx' ? 'مؤثر - ' : 'موسيقى - ') + item.n + '.wav', { type: 'audio/wav' });
  const m = await addBlobMedia(f, 'audio', f.name, { hasAudio: true }); btn.classList.remove('busy'); addMediaClip(m.id, V.t, 4 - (V.P.clips.some(c => c.track === 3 && c.start <= V.t && c.start + c.dur > V.t) ? 0 : 1));
}
