/* export: real-time render with MediaRecorder */
'use strict';
const Exporter = {
  mimes() {
    const list = [['mp4', 'video/mp4;codecs=avc1.640028,mp4a.40.2'], ['mp4', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'], ['mp4', 'video/mp4;codecs=avc1,mp4a.40.2'], ['mp4', 'video/mp4;codecs=avc1.640028,opus'], ['mp4', 'video/mp4;codecs=avc1,opus'], ['mp4', 'video/mp4;codecs=avc1'], ['webm', 'video/webm;codecs=vp9,opus'], ['webm', 'video/webm;codecs=vp8,opus'], ['webm', 'video/webm']];
    return list.filter(([, m]) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
  },
  dims(short) { const r = V.P.w / V.P.h; let w, h; if (r >= 1) { h = short; w = Math.round(short * r); } else { w = short; h = Math.round(short / r); } return [w - w % 2, h - h % 2]; },
  open() {
    if (projDur() <= 0) { toast('الخط الزمني فارغ'); return; } Player.pause();
    const m = this.mimes(); if (!m.length) { toast('هذا المتصفح لا يدعم تصدير الفيديو. استخدم Chrome أو Edge أو Safari حديث.', 5000); return; }
    const hasMp4 = m.some(x => x[0] === 'mp4'); const dlg = $('#exportDlg'); $('#exFmt').innerHTML = (hasMp4 ? '<option value="mp4">MP4 (الأفضل للنشر)</option>' : '') + (m.some(x => x[0] === 'webm') ? '<option value="webm">WebM</option>' : '');
    $('#exInfo').textContent = 'مدة الفيديو ' + fmtT(projDur()).slice(0, 5) + '. التصدير يتم بوقت التشغيل الفعلي، أي نفس مدة الفيديو تقريباً. اترك هذه الصفحة مفتوحة وظاهرة حتى ينتهي.';
    $('#exStage1').hidden = false; $('#exStage2').hidden = true; $('#exStage3').hidden = true; dlg.showModal();
  },
  async start() {
    let wl = null; try { if (navigator.wakeLock) wl = await navigator.wakeLock.request('screen'); } catch (e) { }
    const onVis = () => { if (document.hidden) toast('أبقِ الصفحة ظاهرة وشاشة الهاتف مفتوحة أثناء التصدير وإلا سيتعطل', 6000); };
    document.addEventListener('visibilitychange', onVis);
    try { await this._start(); } catch (err) { console.error(err); try { Player.exporting = false; Player.pause(); } catch (e) { } try { $('#exportDlg').close(); } catch (e) { } toast('فشل التصدير: ' + (err && err.message || err) + '. جرّب 480p أو 24 إطار أو WebM', 8000); }
    finally { document.removeEventListener('visibilitychange', onVis); try { wl && wl.release(); } catch (e) { } }
  },
  async _start() {
    const [w, h] = this.dims(+$('#exRes').value), fps = +$('#exFps').value, fmt = $('#exFmt').value; const mt = this.mimes().find(x => x[0] === fmt)[1];
    const bps = Math.round(w * h * fps * ({ low: .05, mid: .1, high: .18 }[$('#exQ').value])); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d');
    $('#exStage1').hidden = true; $('#exStage2').hidden = false; const prev = $('#exPrev'); prev.width = 480; prev.height = Math.round(480 * h / w);
    const dur = projDur(); Player.audio(); await Player.ac.resume();
    // preload & prime
    Player.exporting = true; Player.pause(); V.t = 0; Player.sync(0, false); renderFrame(ctx, 0, w, h); await new Promise(r => setTimeout(r, 400));
    const vs = cv.captureStream(fps); const stream = new MediaStream([...vs.getVideoTracks(), ...Player.dest.stream.getAudioTracks()]);
    let mr; try { mr = new MediaRecorder(stream, { mimeType: mt, videoBitsPerSecond: bps, audioBitsPerSecond: 192000 }); } catch (e) { mr = new MediaRecorder(stream, { mimeType: mt }); }
    const chunks = []; mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    try { Player.master.disconnect(Player.ac.destination); } catch (e) { }
    this.cancelled = false; $('#exCancel').onclick = () => { this.cancelled = true; };
    const fin = new Promise(res => { mr.onstop = res; });
    Player.onTick = t => { renderFrame(ctx, t, w, h); const p = prev.getContext('2d'); p.drawImage(cv, 0, 0, prev.width, prev.height); $('#exBar').style.width = (t / dur * 100).toFixed(1) + '%'; $('#exPct').textContent = Math.round(t / dur * 100) + '% · ' + fmtT(t).slice(0, 5) + ' / ' + fmtT(dur).slice(0, 5); if (this.cancelled) { Player.onEnd = null; Player.pause(); mr.state !== 'inactive' && mr.stop(); } };
    Player.onEnd = () => { setTimeout(() => { Player.pause(); mr.state !== 'inactive' && mr.stop(); }, 250); };
    mr.start(500); Player.play(0);
    await fin; Player.onTick = null; Player.onEnd = null; Player.exporting = false; try { Player.master.connect(Player.ac.destination); } catch (e) { }
    V.t = 0; seek(0); requestRender();
    if (this.cancelled) { $('#exportDlg').close(); toast('تم إلغاء التصدير'); return; }
    const blob = new Blob(chunks, { type: mt.split(';')[0] }); const url = URL.createObjectURL(blob); const ext = fmt;
    $('#exStage2').hidden = true; $('#exStage3').hidden = false; const v = $('#exVideo'); v.src = url; const a = $('#exDl'); a.href = url; a.download = (V.P.name || 'video').replace(/[\\/:*?"<>|]/g, '_') + '.' + ext; $('#exSize').textContent = (blob.size / 1048576).toFixed(1) + ' ميجا · ' + w + '×' + h + ' · ' + fps + ' إطار/ث';
    this.last = { blob, url };
  }
};
