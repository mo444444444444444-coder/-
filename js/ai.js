/* ميزات ذكية تعمل داخل المتصفح */
'use strict';
const AI = {
  pipe: null, loading: null,
  prog(t, pct) { const e = $('#aiProg'); if (!e) return; e.innerHTML = t ? `<span>${esc(t)}</span><i style="width:${pct == null ? 0 : pct}%"></i>` : ''; e.classList.toggle('on', !!t); },
  targetClip() {
    let c = selClip(); if (c && isAV(c)) return c; c = V.P.clips.filter(isAV).find(x => { const m = V.media.get(x.mid); return m && m.hasAudio !== false; }); return c || null;
  },
  async mono16k(c) {
    const m = V.media.get(c.mid); const buf = await decodeBlob(m.blob); const sr = buf.sampleRate; const s0 = Math.floor(c.in * sr), s1 = Math.min(buf.length, Math.floor((c.in + c.dur * c.speed) * sr));
    const n = Math.max(1, s1 - s0), off = new OfflineAudioContext(1, Math.ceil(n / sr * 16000), 16000); const sub = off.createBuffer(1, n, sr); const d = sub.getChannelData(0);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) { const src = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] += src[s0 + i] / buf.numberOfChannels; }
    const node = off.createBufferSource(); node.buffer = sub; node.connect(off.destination); node.start(); const r = await off.startRendering(); return r.getChannelData(0);
  },
  async load() {
    if (this.pipe) return this.pipe; if (this.loading) return this.loading;
    this.loading = (async () => {
      this.prog('جارٍ تحميل محرك الذكاء الاصطناعي...', 3);
      const tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/+esm'); tf.env.allowLocalModels = false;
      const files = {}; this.pipe = await tf.pipeline('automatic-speech-recognition', 'onnx-community/whisper-base', {
        dtype: { encoder_model: 'fp32', decoder_model_merged: 'q8' }, device: 'wasm',
        progress_callback: p => { if (p.status === 'progress') { files[p.file] = p; let l = 0, t = 0; for (const k in files) { l += files[k].loaded || 0; t += files[k].total || 0; } this.prog('تحميل النموذج ' + Math.round(l / 1048576) + ' / ' + Math.round(t / 1048576) + ' ميجا', t ? l / t * 100 : 5); } }
      }); return this.pipe;
    })();
    try { return await this.loading; } finally { this.loading = null; }
  },
  ttsPipes: {},
  async tts() {
    const text = $('#ttsText').value.trim(); if (!text) { toast('اكتب النص المراد تحويله إلى كلام'); return; }
    const lang = $('#ttsLang').value, btn = $('#btnTts'); btn.disabled = true;
    try {
      this.prog('جارٍ تحميل نموذج الصوت (أول مرة فقط)...', 5);
      if (!this.ttsPipes[lang]) { const tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/+esm'); tf.env.allowLocalModels = false; this.ttsPipes[lang] = await tf.pipeline('text-to-speech', lang === 'ar' ? 'Xenova/mms-tts-ara' : 'Xenova/mms-tts-eng', { dtype: 'fp32' }); }
      this.prog('جارٍ توليد الصوت...', 70); const out = await this.ttsPipes[lang](text);
      const ctx = new OfflineAudioContext(1, out.audio.length, out.sampling_rate), buf = ctx.createBuffer(1, out.audio.length, out.sampling_rate); buf.copyToChannel(out.audio, 0);
      const f = new File([bufToWav(buf)], 'صوت - ' + text.slice(0, 18) + '.wav', { type: 'audio/wav' }); const m = await addBlobMedia(f, 'audio', f.name, { hasAudio: true });
      addMediaClip(m.id, V.t, 3); this.prog(''); toast('تمت إضافة التعليق الصوتي إلى المسار الصوتي');
    } catch (e) { console.error(e); this.prog(''); toast('تعذر توليد الصوت: ' + (e && e.message ? e.message.slice(0, 80) : 'تأكد من الاتصال بالإنترنت'), 5000); }
    finally { btn.disabled = false; }
  },
  async captions() {
    const c = this.targetClip(); if (!c) { toast('أضف فيديو أو صوتاً به كلام أولاً (أو اختره)'); return; }
    const btn = $('#btnCap'); btn.disabled = true;
    try {
      this.prog('جارٍ قراءة الصوت...', 2); const audio = await this.mono16k(c);
      let peak = 0; for (let i = 0; i < audio.length; i += 50) peak = Math.max(peak, Math.abs(audio[i])); if (peak < .005) { toast('لا يوجد صوت واضح في هذا المقطع'); this.prog(''); return; }
      const pipe = await this.load(); this.prog('جارٍ تحويل الكلام إلى نص... (قد يستغرق دقيقة)', 100);
      const lang = $('#aiLang').value; const opt = { task: 'transcribe', return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 }; if (lang !== 'auto') opt.language = lang;
      const out = await pipe(audio, opt); const items = [];
      (out.chunks || []).forEach(ch => { const txt = (ch.text || '').trim(); if (!txt) return; let [a, b] = ch.timestamp; if (b == null) b = a + 2; items.push({ s: c.start + a / c.speed, e: c.start + b / c.speed, text: txt }); });
      if (!items.length) { toast('لم يتم التعرف على كلام'); this.prog(''); return; }
      // split long lines into readable subtitles
      const final = []; items.forEach(it => { const words = it.text.split(/\s+/); const maxW = 7; if (words.length <= maxW + 2) { final.push(it); return; } const parts = Math.ceil(words.length / maxW); const dur = it.e - it.s; for (let i = 0; i < parts; i++) { final.push({ s: it.s + dur * i / parts, e: it.s + dur * (i + 1) / parts, text: words.slice(Math.floor(words.length * i / parts), Math.floor(words.length * (i + 1) / parts)).join(' ') }); } });
      addSubtitleClips(final); this.prog(''); toast('تمت إضافة ' + final.length + ' سطر ترجمة. راجعها وعدّلها من تبويب خصائص');
    } catch (e) { console.error(e); this.prog(''); toast('تعذر تشغيل الترجمة التلقائية: ' + (e && e.message ? e.message.slice(0, 80) : 'تأكد من الاتصال بالإنترنت'), 5000); }
    finally { btn.disabled = false; }
  },
  async silence() {
    const c = this.targetClip(); if (!c) { toast('اختر مقطع فيديو أو صوت أولاً'); return; } const m = V.media.get(c.mid);
    if (!m.peaks) { toast('جارٍ تحليل الصوت، حاول بعد ثوانٍ'); computePeaks(m); return; }
    const th = $('#silTh').value / 100 * .5 * 0.5 + .005; const minS = $('#silMin').value / 10; const pps = m.pps, pk = m.peaks, pad = .08;
    const t0 = c.in, t1 = c.in + c.dur * c.speed; const segs = []; let cur = null, silStart = null;
    for (let i = Math.floor(t0 * pps); i < Math.min(pk.length, Math.ceil(t1 * pps)); i++) {
      const t = Math.max(t0, i / pps), loud = pk[i] > th;
      if (loud) { if (silStart != null && t - silStart >= minS) { if (cur) segs.push(cur); cur = null; } silStart = null; if (!cur) cur = { a: Math.max(t0, t - pad), b: t }; cur.b = Math.min(t1, t + 1 / pps + pad); }
      else if (silStart == null) silStart = t;
    }
    if (cur) segs.push(cur); const merged = []; segs.forEach(s => { const l = merged[merged.length - 1]; if (l && s.a - l.b < .02) l.b = s.b; else merged.push({ ...s }); });
    if (!merged.length) { toast('لم أجد كلاماً. جرّب تقليل الحساسية'); return; }
    const total = merged.reduce((a, s) => a + (s.b - s.a), 0), saved = (t1 - t0) - total; if (saved < .3) { toast('لا يوجد صمت طويل بما يكفي في هذا المقطع'); return; }
    pushUndo(); V.P.clips = V.P.clips.filter(x => x.id !== c.id); let pos = c.start;
    merged.forEach((s, i) => { const n = JSON.parse(JSON.stringify(c)); n.id = uid(); n.in = s.a; n.dur = (s.b - s.a) / c.speed; n.start = pos; pos += n.dur; if (i) n.fi = 0, n.ai = 'none'; if (i < merged.length - 1) n.fo = 0, n.ao = 'none'; V.P.clips.push(n); });
    V.sel = null; afterEdit(); toast('تم حذف ' + saved.toFixed(1) + ' ثانية من الصمت (' + merged.length + ' مقطع)');
  }
};
