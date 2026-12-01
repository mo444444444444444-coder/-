'use strict';
function initApp() {
  initPanels(); initTimeline(); initStage();
  $('#aspectSel').innerHTML = Object.keys(ASPECTS).map(k => `<option value="${k}">${k}</option>`).join(''); $('#aspectSel').onchange = e => { pushUndo(); setAspect(e.target.value); afterEdit(); };
  $('#bPlay').onclick = () => V.playing ? Player.pause() : Player.play(); $('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
  $('#bToStart').onclick = () => seek(0); $('#bToEnd').onclick = () => seek(projDur());
  $('#bBack').onclick = () => seek(V.t - 1 / V.P.fps); $('#bFwd').onclick = () => seek(V.t + 1 / V.P.fps);
  $('#tbSplit').onclick = doSplit; $('#tbDel').onclick = () => doDelete(false); $('#tbRip').onclick = () => doDelete(true); $('#tbDup').onclick = doDuplicate; $('#tbSnap').onclick = doSnapshot; $('#tbFit').onclick = fitZoom;
  $('#tbMag').onclick = e => { V.snap = !V.snap; e.currentTarget.classList.toggle('on', V.snap); }; $('#tbMag').classList.add('on');
  $('#bExport').onclick = () => Exporter.open(); $('#exGo').onclick = () => Exporter.start(); $('#exClose').onclick = () => { $('#exportDlg').close(); }; $('#exClose2').onclick = () => $('#exportDlg').close();
  $('#bStart').onclick = () => $('#fileIn').click(); $('#emptyHint').classList.toggle('hide', V.P.clips.length > 0);
  $('#bNew').onclick = newProject; $('#bFrame').onclick = downloadFrame;
  $('#pname').oninput = e => { V.P.name = e.target.value; scheduleSave(); };
  $('#recStop').onclick = () => rec && rec.stop();
  // fullscreen preview
  $('#bFull').onclick = () => { const w = $('#stageWrap'); (document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen && w.requestFullscreen()); };
  document.addEventListener('fullscreenchange', () => setTimeout(fitStage, 100));
  addEventListener('resize', () => { fitStage(); renderTimeline(); });
  // drag & drop files
  let dc = 0; const dz = $('#dropZone');
  addEventListener('dragenter', e => { if (e.dataTransfer.types.includes('Files')) { dc++; dz.classList.add('on'); } }); addEventListener('dragleave', () => { dc = Math.max(0, dc - 1); if (!dc) dz.classList.remove('on'); });
  addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { dc = 0; dz.classList.remove('on'); if (e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); importFiles([...e.dataTransfer.files]); } });
  // keyboard
  addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) { if (!(e.key === 'Escape')) return; }
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === ' ') { e.preventDefault(); V.playing ? Player.pause() : Player.play(); }
    else if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (mod && k === 'y') { e.preventDefault(); redo(); }
    else if (mod && k === 'd') { e.preventDefault(); doDuplicate(); }
    else if (k === 's' && !mod) { doSplit(); }
    else if (k === 'delete' || k === 'backspace') { e.preventDefault(); doDelete(e.shiftKey); }
    else if (k === 'arrowleft') { e.preventDefault(); seek(V.t - (e.shiftKey ? 1 : 1 / V.P.fps)); } else if (k === 'arrowright') { e.preventDefault(); seek(V.t + (e.shiftKey ? 1 : 1 / V.P.fps)); }
    else if (k === 'home') seek(0); else if (k === 'end') seek(projDur());
  });
  loadSaved().then(ok => { if (ok) { $('#pname').value = V.P.name; setAspect(V.P.aspect, true); renderMediaBin(); afterEdit(); toast('تم استرجاع مشروعك المحفوظ'); fitZoom(); } sizeCanvas(); });
  $('#pname').value = V.P.name; sizeCanvas(); renderTimeline(); renderInspector(); syncHistBtns(); updateTimeLabel(); setTimeout(fitStage, 50);
  if (!navigator.userAgent.includes('Chrome') && !navigator.userAgent.includes('Safari')) toast('للحصول على أفضل أداء استخدم Chrome أو Edge');
}
document.addEventListener('DOMContentLoaded', initApp);

addEventListener('error', e => { try { toast('خطأ: ' + (e.message || 'غير معروف'), 6000); } catch (x) { } });
addEventListener('unhandledrejection', e => { try { toast('خطأ: ' + ((e.reason && e.reason.message) || e.reason || 'غير معروف'), 6000); } catch (x) { } });
