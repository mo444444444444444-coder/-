/* left panels, inspector, stage interactions */
'use strict';
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) { const v = attrs[k]; if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else if (k === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
  kids.flat().forEach(k => k != null && e.append(k.nodeType ? k : document.createTextNode(k))); return e;
}
const FONTS = ['Cairo', 'Tajawal', 'Almarai', 'Changa', 'Lalezar', 'Amiri', 'Reem Kufi', 'Aref Ruqaa', 'Lemonada', 'Rubik', 'Markazi Text', 'El Messiri', 'Harmattan', 'Mada', 'Jomhuria', 'Katibeh', 'Mirza', 'Scheherazade New', 'Noto Kufi Arabic', 'Noto Naskh Arabic', 'Bebas Neue', 'Pacifico', 'Anton', 'Lobster', 'Impact', 'Arial'];
const LOOKS = {
  none: ['بدون', {}], cinematic: ['سينمائي', { co: 118, sa: 88, br: 94, se: 12, vig: 35 }], vintage: ['قديم', { se: 60, co: 92, br: 106, sa: 80, vig: 30 }], bw: ['أبيض وأسود', { gr: 100, co: 118 }],
  warm: ['دافئ', { se: 25, sa: 120, hu: -10, br: 105 }], cool: ['بارد', { hu: 18, sa: 95, br: 100 }], vivid: ['زاهٍ', { sa: 155, co: 112 }], fade: ['باهت', { co: 84, br: 110, sa: 85 }],
  drama: ['درامي', { co: 142, sa: 80, br: 90, vig: 50 }], dream: ['حالم', { bl: 1.5, br: 112, sa: 118 }], neon: ['نيون', { co: 125, sa: 190, hu: 40, br: 95 }], noir: ['نوار', { gr: 100, co: 160, br: 85, vig: 55 }],
  golden: ['ساعة ذهبية', { se: 35, sa: 135, br: 106, hu: -8, vig: 20 }], teal: ['تيل وبرتقالي', { co: 120, sa: 125, hu: 12, se: 10, vig: 25 }], matte: ['مطفي', { co: 88, br: 108, sa: 78, vig: 15 }], pop: ['بوب', { co: 125, sa: 175, br: 104 }],
  moody: ['كئيب', { co: 125, sa: 65, br: 82, hu: 8, vig: 55 }], sunset: ['غروب', { se: 45, sa: 150, hu: -18, br: 100, vig: 30 }], ice: ['جليدي', { hu: 28, sa: 80, br: 110, co: 108 }], retro: ['ريترو', { se: 80, co: 110, sa: 120, hu: -15, vig: 40 }], dreamy: ['وردي حالم', { hu: -25, sa: 130, bl: 1, br: 112 }], sharp: ['حاد', { co: 135, sa: 115, br: 98 }]
};
/* ---------- tabs ---------- */
const TABS = [['media', 'الوسائط'], ['audio', 'الصوت'], ['text', 'نص'], ['elem', 'عناصر'], ['ai', 'ذكاء'], ['insp', 'خصائص']];
function switchTab(t) { V.tab = t; document.body.dataset.tab = t; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + t)); }
function initPanels() {
  const tabs = $('#tabs'); TABS.forEach(([k, n]) => { const b = h('button', { 'data-t': k, class: k === 'insp' ? 'mobonly' : '', onclick: () => switchTab(k) }, n); tabs.append(b); });
  buildMediaPane(); buildAudioPane(); buildTextPane(); buildElemPane(); buildAIPane(); switchTab('media');
}
/* ---------- media pane ---------- */
function buildMediaPane() {
  const p = $('#pane-media');
  const fi = h('input', { type: 'file', id: 'fileIn', multiple: true, style: 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0', onchange: e => { importFiles([...e.target.files]); e.target.value = ''; } });
  const mk = (id, attrs) => h('input', Object.assign({ type: 'file', id, style: 'position:fixed;left:-9999px;width:1px;height:1px;opacity:0', onchange: e => { importFiles([...e.target.files]); e.target.value = ''; } }, attrs));
  const fg = mk('fileGal', { multiple: true, accept: 'video/*,image/*' }), fc = mk('fileCap', { accept: 'video/*', capture: 'environment' });
  p.append(fi, fg, fc, h('button', { class: 'big', onclick: () => fi.click() }, '＋ استيراد فيديو / صوت / صور'),
    h('div', { class: 'rec' }, h('button', { onclick: () => fg.click() }, '🖼️ من المعرض'), h('button', { onclick: () => fc.click() }, '📹 تصوير بالكاميرا')),
    h('div', { class: 'rec' }, h('button', { onclick: () => record('cam') }, '🎥 كاميرا'), h('button', { onclick: () => record('screen') }, '🖥️ الشاشة'), h('button', { onclick: () => record('mic') }, '🎙️ تعليق صوتي')),
    h('p', { class: 'hint' }, 'اسحب الملفات إلى أي مكان في الصفحة، أو اضغط على الملف لإضافته عند المؤشر.'), h('div', { id: 'bin', class: 'bin' }));
  renderMediaBin();
}
function renderMediaBin() {
  const b = $('#bin'); if (!b) return; b.innerHTML = '';
  if (!V.media.size) { b.append(h('div', { class: 'empty' }, 'لا توجد ملفات بعد. ابدأ باستيراد فيديو.')); return; }
  for (const m of V.media.values()) {
    const it = h('div', { class: 'mi', draggable: true, title: m.name, ondragstart: e => { e.dataTransfer.setData('text/x-mid', m.id); }, onclick: () => addMediaClip(m.id) },
      h('div', { class: 'th', style: m.thumb ? `background-image:url(${m.thumb})` : '' }, m.kind === 'audio' ? '🎵' : ''), h('div', { class: 'mn' }, m.name), h('small', {}, (m.kind === 'image' ? 'صورة' : fmtT(m.dur).slice(0, 5))),
      h('button', { class: 'x', title: 'حذف من المشروع', onclick: e => { e.stopPropagation(); removeMedia(m.id); } }, '×'));
    b.append(it);
  }
}
function removeMedia(id) {
  const used = V.P.clips.filter(c => c.mid === id).length; if (used && !confirm('هذا الملف مستخدم في ' + used + ' مقطع. حذفه سيحذف المقاطع أيضاً. متابعة؟')) return;
  pushUndo(); V.P.clips = V.P.clips.filter(c => c.mid !== id); const m = V.media.get(id); V.media.delete(id); try { idb('media', 'readwrite', s => s.delete(id)); } catch (e) { } afterEdit(); renderMediaBin();
}
let rec = null;
async function record(kind) {
  if (rec) { rec.stop(); return; }
  try {
    let stream; if (kind === 'screen') { stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true }); } else stream = await navigator.mediaDevices.getUserMedia(kind === 'cam' ? { video: { width: 1280 }, audio: true } : { audio: true });
    const mt = kind === 'mic' ? 'audio/webm' : 'video/webm'; const mr = new MediaRecorder(stream, MediaRecorder.isTypeSupported(mt) ? { mimeType: mt } : undefined); const chunks = [];
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = async () => { stream.getTracks().forEach(t => t.stop()); rec = null; $('#recBar').classList.remove('on'); const blob = new Blob(chunks, { type: mt }); const name = (kind === 'mic' ? 'تسجيل صوتي ' : kind === 'cam' ? 'تسجيل كاميرا ' : 'تسجيل شاشة ') + new Date().toLocaleTimeString('ar-EG'); try { const m = await addBlobMedia(new File([blob], name + '.webm', { type: mt }), kind === 'mic' ? 'audio' : 'video', name); if (isFinite(m.dur) === false || m.dur === 5) { } addMediaClip(m.id); } catch (e) { toast('تعذر قراءة التسجيل'); } };
    stream.getVideoTracks().forEach(t => t.onended = () => rec && rec.stop());
    mr.start(500); rec = mr; $('#recBar').classList.add('on'); $('#recBar b').textContent = kind === 'mic' ? 'جارٍ تسجيل الصوت' : kind === 'cam' ? 'جارٍ تسجيل الكاميرا' : 'جارٍ تسجيل الشاشة';
  } catch (e) { toast('تعذر بدء التسجيل: لم يتم السماح بالوصول أو الجهاز لا يدعم ذلك', 4000); }
}
/* ---------- audio pane ---------- */
function buildAudioPane() {
  const p = $('#pane-audio'); p.append(h('p', { class: 'hint' }, 'كل الأصوات هنا مولّدة داخل متصفحك، فهي خالية من حقوق النشر ويمكنك استخدامها في أي فيديو. ▶ للاستماع و＋ للإضافة عند المؤشر.'));
  const mk = (title, list, kind) => { p.append(h('h4', {}, title)); const g = h('div', { class: 'lib' }); list.forEach(it => { const play = h('button', { class: 'libbtn', onclick: () => previewLib(it, kind, play) }, '▶'); const add = h('button', { class: 'libbtn add', onclick: () => addLibItem(it, kind, add) }, '＋'); g.append(h('div', { class: 'li' }, play, h('span', {}, it.n), add)); }); p.append(g); };
  mk('🎵 موسيقى خلفية', MUSIC, 'music'); mk('🔊 مؤثرات صوتية', SFX, 'sfx');
}
/* ---------- text pane ---------- */
const TEXT_PRESETS = [
  ['عنوان رئيسي', { s: 'عنوانك هنا', font: 'Lalezar', size: 150, color: '#ffffff', sw: 8, stroke: '#000000', bgop: 0, bold: false }],
  ['نص عادي', { s: 'اكتب نصك', font: 'Cairo', size: 80, color: '#ffffff', sw: 0, bgop: 0 }],
  ['ترجمة سفلية', { s: 'نص الترجمة', font: 'Tajawal', size: 64, color: '#ffffff', sw: 0, bg: '#000000', bgop: .6, w: .86 }],
  ['أصفر بارز', { s: 'كلام مهم', font: 'Changa', size: 110, color: '#ffe14d', sw: 9, stroke: '#000000', bgop: 0 }],
  ['نيون', { s: 'نيون', font: 'Reem Kufi', size: 130, color: '#7df9ff', sw: 3, stroke: '#0077ff', bgop: 0 }],
  ['شريط تعريف', { s: 'الاسم | الوظيفة', font: 'Almarai', size: 62, color: '#ffffff', sw: 0, bg: '#e11d48', bgop: .95, w: .6, align: 'right' }],
  ['خط يدوي', { s: 'بخط اليد', font: 'Aref Ruqaa', size: 120, color: '#ffd9a0', sw: 0, bgop: 0 }],
  ['إنجليزي عريض', { s: 'BIG TITLE', font: 'Bebas Neue', size: 190, color: '#ffffff', sw: 0, bgop: 0, bold: false }]
];
function buildTextPane() {
  const p = $('#pane-text'); p.append(h('p', { class: 'hint' }, 'اضغط على النمط لإضافته عند المؤشر، ثم عدّل النص من تبويب «خصائص».'));
  const g = h('div', { class: 'presets' });
  TEXT_PRESETS.forEach(([n, t]) => { const full = Object.assign({}, makeClip('text').txt, t); const b = h('button', { class: 'tp', onclick: () => { loadFont(full.font); const c = addOverlay('text', { track: 0, y: (t.bgop && t.w > .8) ? .86 : .5 }); Object.assign(c.txt, t); afterEdit(); } }, h('span', { style: `font-family:'${full.font}';color:${full.color};${full.sw ? `-webkit-text-stroke:${Math.min(2, full.sw / 4)}px ${full.stroke};` : ''}${full.bgop ? `background:${full.bg};padding:2px 8px;border-radius:6px;` : ''}` }, n)); g.append(b); loadFont(full.font); });
  p.append(g, h('h4', {}, 'ترجمة من ملف SRT'), h('input', { type: 'file', id: 'srtIn', accept: '.srt,.vtt,text/plain', hidden: true, onchange: async e => { const f = e.target.files[0]; if (f) importSRT(await f.text()); e.target.value = ''; } }), h('button', { class: 'big', onclick: () => $('#srtIn').click() }, 'استيراد ملف ترجمة'), h('p', { class: 'hint' }, 'أو استخدم تبويب «ذكاء» لتوليد الترجمة تلقائياً من كلام الفيديو.'));
}
const _fl = new Set();
function loadFont(f) { if (_fl.has(f) || ['Impact', 'Arial'].includes(f)) return; _fl.add(f); document.fonts.load(`700 40px "${f}"`).then(() => requestRender()).catch(() => { }); document.fonts.load(`400 40px "${f}"`).catch(() => { }); }
function importSRT(txt) {
  const blocks = txt.replace(/\r/g, '').replace(/^WEBVTT.*\n/, '').split(/\n\n+/); const items = [];
  const tp = s => { const m = s.trim().replace(',', '.').match(/(?:(\d+):)?(\d+):(\d+)\.(\d+)/); return m ? (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]) + (+('0.' + m[4])) : null; };
  for (const b of blocks) { const lines = b.split('\n').filter(Boolean); const i = lines.findIndex(l => l.includes('-->')); if (i < 0) continue; const [a, z] = lines[i].split('-->'); const s = tp(a), e = tp(z); if (s == null || e == null) continue; items.push({ s, e, text: lines.slice(i + 1).join('\n').replace(/<[^>]+>/g, '') }); }
  if (!items.length) { toast('لم أجد ترجمة صالحة في الملف'); return; } addSubtitleClips(items); toast('تمت إضافة ' + items.length + ' سطر ترجمة');
}
function addSubtitleClips(items) {
  pushUndo(); loadFont('Tajawal'); items.forEach(it => { const c = makeClip('text', { track: 0, start: it.s, dur: Math.max(.3, it.e - it.s), y: .86 }); Object.assign(c.txt, { s: it.text, font: 'Tajawal', size: 64, color: '#ffffff', sw: 0, bg: '#000000', bgop: .6, w: .86 }); V.P.clips.push(c); }); afterEdit();
}
/* ---------- elements pane ---------- */
const EMOJI = '😀 😂 🤣 😍 🥰 😎 🤩 🥳 😭 😡 🤯 😱 🤔 🙄 😴 👍 👎 👏 🙌 🙏 💪 ✌️ 👌 🤝 ❤️ 🧡 💛 💚 💙 💜 🖤 💔 ✨ ⭐ 🌟 🔥 💥 💯 ✅ ❌ ⚠️ ❓ ❗ 🎉 🎊 🎁 🏆 🥇 👑 💎 💰 💸 📣 📢 🔔 🎬 🎥 📸 🎤 🎧 🎵 🎶 📱 💻 ⌚ 🚀 ✈️ 🚗 🏠 🌍 🌙 ☀️ ⛅ 🌈 ⚡ ❄️ 🌸 🌹 🍕 🍔 ☕ 🍰 ⚽ 🏀 🎮 📚 ✏️ 💡 🔑 🔒 📍 ➡️ ⬅️ ⬆️ ⬇️ 🔴 🟢 🔵 ⏰ 🕌 ☪️ 📿 🤲 🌴 🐪 🕋 🌙 ⭐ 🕯️ 📖 🤍 🫶 🥹 😇 🤗 🤭 😋 😜 🫡 👀 🧠 💬 💭 🔊 🔇 ⏳ ✔️ ➕ ➖ ✖️ 🔁 🔜 🆕 🆓 🔥 🎯 📈 📉 🛒 🎓 🩺 🍎 🍉 🍯 🥤 🧿 🏅 🎈 🪔 🎆 🌃 🌊 🏖️ ⛰️ 🐱 🐶 🦁 🐎 🦅'.split(' ');
function buildElemPane() {
  const p = $('#pane-elem');
  p.append(h('h4', {}, '🙈 إخفاء جزء من الفيديو'), h('p', { class: 'hint' }, 'ضع مربعاً فوق أي جزء تريد إخفاءه (وجه، رقم، شعار)، ثم حرّكه وغيّر حجمه على المعاينة.'),
    h('div', { class: 'row3' }, ...[['blur', 'تمويه'], ['pixel', 'بكسلة'], ['black', 'أسود']].map(([m, n]) => h('button', { onclick: () => addOverlay('blur', { blr: { mode: m, amt: 24, w: .3, h: .25, shape: 'rect' } }) }, n))));
  p.append(h('h4', {}, '🎞️ انتقالات بين المقاطع'), h('p', { class: 'hint' }, 'تطبّق أنيميشن دخول على كل مقاطع الفيديو والصور في المسار الأول (عند كل قطع).'),
    h('div', { class: 'row3' }, ...[['fade', 'تلاشي'], ['slideL', 'انزلاق'], ['zoom', 'تكبير'], ['wipe', 'مسح'], ['circle', 'دائري'], ['flash', 'وميض']].map(([k, n]) => h('button', { onclick: () => applyTransitions(k) }, n))));
  p.append(h('h4', {}, '🧩 قوالب سريعة'), h('div', { class: 'row3' }, ...TEMPLATES.map(t => h('button', { onclick: () => t.f() }, t.n))));
  p.append(h('h4', {}, 'أشكال'), h('div', { class: 'row4' }, ...[['rect', '▭'], ['round', '▢'], ['circle', '◯'], ['triangle', '△'], ['star', '☆'], ['heart', '♡'], ['arrow', '➜'], ['line', '▬']].map(([k, ic]) => h('button', { class: 'ic', title: k, onclick: () => addOverlay('shape', { shp: { kind: k, fill: '#ff3b6b', stroke: '#ffffff', sw: 0, w: k === 'line' ? .4 : .22, h: k === 'line' ? .1 : k === 'arrow' ? .14 : .22 } }) }, ic))));
  p.append(h('h4', {}, 'ملصقات'), h('div', { class: 'emo' }, ...EMOJI.map(e => h('button', { onclick: () => addOverlay('sticker', { stk: { e, size: 240 }, track: 0 }) }, e))));
}
/* ---------- AI pane ---------- */
function buildAIPane() {
  const p = $('#pane-ai');
  p.append(h('h4', {}, '📝 ترجمة تلقائية من الكلام'), h('p', { class: 'hint' }, 'يحوّل الكلام في المقطع المحدد إلى نص مكتوب بمقاطع زمنية. يعمل داخل متصفحك مجاناً بنموذج Whisper، وأول مرة يحمّل النموذج (حوالي ٨٠ ميجا) ثم يتذكره.'),
    h('label', { class: 'ctl' }, h('span', {}, 'اللغة'), h('select', { id: 'aiLang' }, h('option', { value: 'arabic' }, 'العربية'), h('option', { value: 'english' }, 'الإنجليزية'), h('option', { value: 'auto' }, 'تلقائي'))),
    h('button', { class: 'big', id: 'btnCap', onclick: () => AI.captions() }, 'ابدأ توليد الترجمة'), h('div', { id: 'aiProg', class: 'prog' }));
  p.append(h('h4', {}, '✂️ حذف الصمت تلقائياً'), h('p', { class: 'hint' }, 'يقصّ الفراغات الصامتة من المقطع المحدد ليصبح أسرع وأنظف.'),
    h('label', { class: 'ctl' }, h('span', {}, 'حساسية الصمت'), h('input', { type: 'range', id: 'silTh', min: 1, max: 15, value: 5 })),
    h('label', { class: 'ctl' }, h('span', {}, 'أقل مدة صمت (ثانية)'), h('input', { type: 'range', id: 'silMin', min: 2, max: 20, value: 5 })),
    h('button', { class: 'big', onclick: () => AI.silence() }, 'احذف الصمت'));
  p.append(h('h4', {}, '🗣️ تحويل النص إلى كلام'), h('p', { class: 'hint' }, 'يولّد تعليقاً صوتياً من النص داخل متصفحك مجاناً (نموذج MMS). الصوت آلي وواحد، والعربية تعمل بدون تشكيل، فاكتب النص بوضوح. أول مرة يحمّل النموذج.'),
    h('p', { class: 'hint', style: 'color:#ffb74d' }, '⚠️ تنبيه الترخيص: نماذج الصوت هنا (Meta MMS-TTS) بترخيص CC-BY-NC 4.0، أي للاستخدام غير التجاري فقط، ولا تغطي أعمال العملاء أو المشاريع التجارية. للعمل التجاري استخدم صوتاً مرخّصاً تجارياً أو تسجيلك الخاص.'),
    h('textarea', { id: 'ttsText', rows: 3, placeholder: 'اكتب النص هنا...' }), h('label', { class: 'ctl' }, h('span', {}, 'اللغة'), h('select', { id: 'ttsLang' }, h('option', { value: 'ar' }, 'العربية'), h('option', { value: 'en' }, 'الإنجليزية'))),
    h('button', { class: 'big', id: 'btnTts', onclick: () => AI.tts() }, 'ولّد الصوت وأضفه'));
  p.append(h('h4', {}, '🟩 الشاشة الخضراء'), h('p', { class: 'hint' }, 'اختر مقطع فيديو ثم فعّل «إزالة لون» من تبويب خصائص. وللأشخاص جرّب «إزالة الخلفية (ذكاء اصطناعي)» في نفس التبويب.'));
}
/* ---------- inspector ---------- */
let _dirty = false;
const live = fn => { if (!_dirty) { pushUndo(); _dirty = true; } fn(); requestRender(); };
const done = () => { _dirty = false; renderTimeline(); updateSelBox(); scheduleSave(); };
function cSlider(label, min, max, step, get, set, unit, scale) {
  scale = scale || 1; const out = h('b', {}, (get() * scale).toFixed(step < 1 && scale === 1 ? 2 : 0) + (unit || '')); const inp = h('input', { type: 'range', min, max, step, value: get() });
  inp.oninput = () => { live(() => set(+inp.value)); out.textContent = (+inp.value * scale).toFixed(step < 1 && scale === 1 ? 2 : 0) + (unit || ''); }; inp.onchange = done;
  return h('label', { class: 'ctl' }, h('span', {}, label), inp, out);
}
function cColor(label, get, set) { const i = h('input', { type: 'color', value: get() }); i.oninput = () => live(() => set(i.value)); i.onchange = done; return h('label', { class: 'ctl cc' }, h('span', {}, label), i); }
function cCheck(label, get, set) { const i = h('input', { type: 'checkbox' }); i.checked = !!get(); i.onchange = () => { live(() => set(i.checked)); done(); }; return h('label', { class: 'ctl ck' }, i, h('span', {}, label)); }
function cSelect(label, opts, get, set, after) { const s = h('select', {}, ...opts.map(([v, n]) => h('option', { value: v }, n))); s.value = get(); s.onchange = () => { live(() => set(s.value)); done(); if (after) after(); }; return h('label', { class: 'ctl' }, h('span', {}, label), s); }
function sec(title, open, ...kids) { const d = h('details', { class: 'sec' }, h('summary', {}, title), h('div', { class: 'secb' }, ...kids)); if (open) d.open = true; d.addEventListener('toggle', () => { sessionStorage['sec' + title] = d.open ? '1' : '0'; }); if (sessionStorage['sec' + title]) d.open = sessionStorage['sec' + title] === '1'; return d; }
const TYPE_NAMES = { video: 'مقطع فيديو', audio: 'مقطع صوت', image: 'صورة', text: 'نص', shape: 'شكل', sticker: 'ملصق', blur: 'إخفاء' };
function renderInspector() {
  const root = $('#inspBody'); if (!root) return; const keep = root.scrollTop; root.innerHTML = ''; const c = selClip();
  if (!c) {
    root.append(h('div', { class: 'ihead' }, h('b', {}, 'إعدادات المشروع')),
      cSelect('أبعاد الفيديو', Object.keys(ASPECTS).map(k => [k, k + ({ '16:9': ' (يوتيوب)', '9:16': ' (تيك توك / ريلز)', '1:1': ' (مربع)', '4:5': ' (إنستجرام)', '4:3': '', '21:9': ' (سينمائي)' }[k])]), () => V.P.aspect, v => { setAspect(v, true); }),
      cColor('لون الخلفية', () => V.P.bg, v => { V.P.bg = v; }), cSelect('إطارات/ثانية', [[24, '24'], [30, '30'], [60, '60']], () => V.P.fps, v => { V.P.fps = +v; }),
      h('div', { class: 'tips' }, h('b', {}, 'اختصارات'), h('div', {}, 'مسافة: تشغيل/إيقاف · S: قص عند المؤشر · Delete: حذف · Ctrl+Z: تراجع · Ctrl+D: تكرار · ← →: إطار بإطار')));
    return;
  }
  const vis = VISUAL.includes(c.type), av = isAV(c);
  root.append(h('div', { class: 'ihead' }, h('b', {}, TYPE_NAMES[c.type]), h('div', { class: 'acts' }, h('button', { title: 'قص عند المؤشر (S)', onclick: doSplit }, '✂'), h('button', { title: 'تكرار', onclick: doDuplicate }, '⧉'), c.type === 'video' ? h('button', { title: 'فصل الصوت', onclick: detachAudio }, '🔊⤓') : null, h('button', { title: 'حذف', class: 'danger', onclick: () => doDelete(false) }, '🗑'))));
  if (c.type === 'text') root.append(sec('النص', true, textCtl(c)));
  if (c.type === 'shape') root.append(sec('الشكل', true, shapeCtl(c)));
  if (c.type === 'sticker') root.append(sec('الملصق', true, h('label', { class: 'ctl' }, h('span', {}, 'الرمز'), h('input', { type: 'text', value: c.stk.e, maxlength: 4, oninput: e => live(() => c.stk.e = e.target.value || '⭐'), onchange: done })), cSlider('الحجم', 40, 600, 5, () => c.stk.size, v => c.stk.size = v)));
  if (c.type === 'blur') root.append(sec('الإخفاء', true, cSelect('النوع', [['blur', 'تمويه'], ['pixel', 'بكسلة'], ['black', 'أسود'], ['white', 'أبيض']], () => c.blr.mode, v => c.blr.mode = v), cSelect('الشكل', [['rect', 'مستطيل'], ['ellipse', 'بيضاوي']], () => c.blr.shape, v => c.blr.shape = v), cSlider('القوة', 4, 80, 1, () => c.blr.amt, v => c.blr.amt = v), cSlider('العرض', 2, 100, 1, () => c.blr.w * 100, v => c.blr.w = v / 100, '%'), cSlider('الارتفاع', 2, 100, 1, () => c.blr.h * 100, v => c.blr.h = v / 100, '%')));
  if (vis && c.type !== 'blur') root.append(sec('الموضع والحجم', c.type !== 'text' && c.type !== 'shape', cSlider('أفقي', 0, 100, .5, () => c.x * 100, v => c.x = v / 100, '%'), cSlider('رأسي', 0, 100, .5, () => c.y * 100, v => c.y = v / 100, '%'), cSlider('الحجم', 5, 400, 1, () => c.sc * 100, v => c.sc = v / 100, '%'), cSlider('الدوران', -180, 180, 1, () => c.rot, v => c.rot = v, '°'), cSlider('الشفافية', 0, 100, 1, () => c.op * 100, v => c.op = v / 100, '%'), cCheck('قلب أفقي', () => c.flip, v => c.flip = v)));
  if (c.type === 'video' || c.type === 'image') root.append(h('button', { class: 'big', style: 'margin-bottom:8px', onclick: () => crossfadePrev(c) }, '↔ تقاطع سلس مع المقطع السابق'));
  if (vis && c.type !== 'blur') root.append(sec('الأنيميشن والانتقال', false, cSelect('دخول', Object.entries(ANIMS).filter(([k]) => k !== 'type' || c.type === 'text'), () => c.ai, v => c.ai = v), cSelect('خروج', Object.entries(ANIMS).filter(([k]) => k !== 'type' || c.type === 'text'), () => c.ao, v => c.ao = v), cSlider('مدة الأنيميشن', .1, 2, .05, () => c.ad, v => c.ad = v, ' ث'), cSlider('ظهور تدريجي (أول)', 0, 3, .1, () => c.fi, v => c.fi = v, ' ث'), cSlider('اختفاء تدريجي (آخر)', 0, 3, .1, () => c.fo, v => c.fo = v, ' ث')));
  if (c.type === 'blur') root.append(sec('الأنيميشن', false, cSelect('دخول', [['none', 'بدون'], ['fade', 'ظهور تدريجي'], ['wipe', 'مسح']], () => c.ai, v => c.ai = v), cSelect('خروج', [['none', 'بدون'], ['fade', 'ظهور تدريجي'], ['wipe', 'مسح']], () => c.ao, v => c.ao = v)));
  if (vis && c.type !== 'blur') root.append(sec('حركة مخصصة (إطارات مفتاحية)', false, h('p', { class: 'hint' }, 'ضع المؤشر عند بداية المقطع، اضبط الموضع والحجم والدوران، واضغط «حفظ كبداية». ثم اضبط الوضع النهائي واضغط «حفظ كنهاية». الحركة تنساب بينهما. لتعديل الموضع بالسحب عطّل «تفعيل الحركة» أولاً ثم احفظ من جديد.'),
    cCheck('تفعيل الحركة', () => c.mo && c.mo.on, v => { c.mo = c.mo || { on: false, x1: c.x, y1: c.y, s1: c.sc, r1: c.rot, x2: c.x, y2: c.y, s2: c.sc, r2: c.rot }; c.mo.on = v; }),
    h('div', { class: 'row3' }, h('button', { onclick: () => { pushUndo(); const o = c.mo || { on: true }; c.mo = Object.assign(o, { x1: c.x, y1: c.y, s1: c.sc, r1: c.rot }); if (c.mo.x2 == null) Object.assign(c.mo, { x2: c.x, y2: c.y, s2: c.sc, r2: c.rot }); c.mo.on = true; afterEdit(); toast('تم حفظ البداية'); } }, 'حفظ كبداية'), h('button', { onclick: () => { pushUndo(); const o = c.mo || { on: true, x1: c.x, y1: c.y, s1: c.sc, r1: c.rot }; c.mo = Object.assign(o, { x2: c.x, y2: c.y, s2: c.sc, r2: c.rot }); c.mo.on = true; afterEdit(); toast('تم حفظ النهاية'); } }, 'حفظ كنهاية'), h('button', { onclick: () => { pushUndo(); c.mo = null; afterEdit(); } }, 'مسح'))));
  if (c.type === 'video' || c.type === 'image') root.append(sec('حركة الكاميرا (Ken Burns)', false, cSelect('الحركة', [['none', 'بدون'], ['in', 'تقريب تدريجي'], ['out', 'ابتعاد تدريجي'], ['left', 'تحريك لليسار'], ['right', 'تحريك لليمين'], ['up', 'تحريك للأعلى']], () => c.kb || 'none', v => c.kb = v)));
  if (c.type === 'video' || c.type === 'image') root.append(sec('اقتصاص', false, ...['l', 't', 'r', 'b'].map((k, i) => cSlider(['يسار', 'أعلى', 'يمين', 'أسفل'][i], 0, 90, 1, () => c.crop[k] * 100, v => { c.crop[k] = v / 100; if (c.crop.l + c.crop.r > .9) c.crop[k] = .9 - c.crop[k === 'l' ? 'r' : 'l']; if (c.crop.t + c.crop.b > .9) c.crop[k] = .9 - c.crop[k === 't' ? 'b' : 't']; }, '%'))));
  if (vis && c.type !== 'blur') root.append(sec('ألوان ومؤثرات', false, lookChips(c), ...[['br', 'السطوع', 0, 200], ['co', 'التباين', 0, 200], ['sa', 'التشبع', 0, 300], ['hu', 'تدرج اللون', -180, 180], ['bl', 'تمويه', 0, 20], ['gr', 'رمادي', 0, 100], ['se', 'سيبيا', 0, 100], ['vig', 'تظليل الأطراف', 0, 100]].map(([k, n, a, b]) => cSlider(n, a, b, k === 'bl' ? .5 : 1, () => c.f[k], v => c.f[k] = v))));
  if (c.type === 'video' || c.type === 'image') root.append(sec('الشاشة الخضراء (إزالة لون)', false, cCheck('تفعيل إزالة اللون', () => c.f.key && c.f.key.on, v => { c.f.key = c.f.key || { on: false, color: '#00ff00', tol: 40, soft: 20 }; c.f.key.on = v; }), cColor('اللون المراد إزالته', () => (c.f.key || { color: '#00ff00' }).color, v => { c.f.key = c.f.key || { on: false, color: '#00ff00', tol: 40, soft: 20 }; c.f.key.color = v; }), cSlider('الحساسية', 5, 100, 1, () => (c.f.key || { tol: 40 }).tol, v => { c.f.key = c.f.key || { on: false, color: '#00ff00', tol: 40, soft: 20 }; c.f.key.tol = v; }), cSlider('نعومة الحواف', 0, 60, 1, () => (c.f.key || { soft: 20 }).soft, v => { c.f.key = c.f.key || { on: false, color: '#00ff00', tol: 40, soft: 20 }; c.f.key.soft = v; })));
  if (c.type === 'video' || c.type === 'image') root.append(sec('إزالة الخلفية (ذكاء اصطناعي)', false, h('p', { class: 'hint' }, 'مخصصة للأشخاص. أول مرة تحمّل نموذجاً صغيراً (نحو 2 ميجا). قد تبطئ المعاينة على الأجهزة الضعيفة. ضع صورة أو لوناً تحت المقطع ليظهر كخلفية جديدة.'), cCheck('تفعيل', () => c.f.bg && c.f.bg.on, v => { c.f.bg = c.f.bg || { on: false, mode: 'remove' }; c.f.bg.on = v; if (v) Seg.load(); }), cSelect('الوضع', [['remove', 'إزالة (شفاف)'], ['blur', 'تمويه الخلفية']], () => (c.f.bg || { mode: 'remove' }).mode, v => { c.f.bg = c.f.bg || { on: false, mode: 'remove' }; c.f.bg.mode = v; })));
  if (av) {
    const m = V.media.get(c.mid);
    root.append(sec('السرعة والصوت', true,
      cSelect('السرعة', [[.25, '0.25x'], [.5, '0.5x'], [.75, '0.75x'], [1, '1x'], [1.25, '1.25x'], [1.5, '1.5x'], [2, '2x'], [3, '3x'], [4, '4x']], () => c.speed, v => { const old = c.speed; c.speed = +v; c.dur = Math.max(.1, c.dur * old / c.speed); if (m) c.dur = Math.min(c.dur, (m.dur - c.in) / c.speed); }, () => afterEdit()),
      cSlider('مستوى الصوت', 0, 200, 1, () => c.vol * 100, v => c.vol = v / 100, '%'), cCheck('كتم', () => c.mute, v => c.mute = v),
      cSlider('تدرج دخول الصوت/الصورة', 0, 5, .1, () => c.fi, v => c.fi = v, ' ث'), cSlider('تدرج خروج الصوت/الصورة', 0, 5, .1, () => c.fo, v => c.fo = v, ' ث')));
  }
  root.append(sec('التوقيت', false, h('div', { class: 'tinfo' }, 'البداية: ' + fmtT(c.start) + ' · المدة: ' + fmtT(c.dur)), c.type !== 'video' && c.type !== 'audio' ? cSlider('المدة', .2, 60, .1, () => c.dur, v => c.dur = v, ' ث') : null));
  root.scrollTop = keep;
}
function lookChips(c) {
  const w = h('div', { class: 'looks' }); for (const k in LOOKS) { w.append(h('button', { onclick: () => { pushUndo(); const keep = c.f.key, kb = c.f.bg; c.f = Object.assign(defFilters(), LOOKS[k][1]); c.f.key = keep; c.f.bg = kb; afterEdit(); } }, LOOKS[k][0])); } return w;
}
function textCtl(c) {
  const t = c.txt, ta = h('textarea', { rows: 3 }); ta.value = t.s; ta.oninput = () => live(() => t.s = ta.value); ta.onchange = () => { done(); };
  return h('div', {}, ta, cSelect('الخط', FONTS.map(f => [f, f]), () => t.font, v => { t.font = v; loadFont(v); }), cSlider('حجم الخط', 20, 400, 1, () => t.size, v => t.size = v), cSlider('عرض الصندوق', 20, 100, 1, () => t.w * 100, v => t.w = v / 100, '%'),
    cColor('لون النص', () => t.color, v => t.color = v), cSlider('سمك الحدود', 0, 30, 1, () => t.sw, v => t.sw = v), cColor('لون الحدود', () => t.stroke, v => t.stroke = v), cColor('لون الخلفية', () => t.bg, v => t.bg = v), cSlider('شفافية الخلفية', 0, 100, 1, () => t.bgop * 100, v => t.bgop = v / 100, '%'),
    cSelect('المحاذاة', [['center', 'وسط'], ['right', 'يمين'], ['left', 'يسار']], () => t.align, v => t.align = v), cCheck('عريض', () => t.bold, v => t.bold = v), cCheck('مائل', () => t.italic, v => t.italic = v), cCheck('ظل', () => t.shadow, v => t.shadow = v));
}
function shapeCtl(c) {
  const s = c.shp; return h('div', {}, cSelect('الشكل', [['rect', 'مستطيل'], ['round', 'مستطيل دائري'], ['circle', 'دائرة'], ['triangle', 'مثلث'], ['star', 'نجمة'], ['heart', 'قلب'], ['arrow', 'سهم'], ['line', 'خط']], () => s.kind, v => s.kind = v), cColor('لون التعبئة', () => s.fill, v => s.fill = v), cSlider('سمك الإطار', 0, 40, 1, () => s.sw, v => s.sw = v), cColor('لون الإطار', () => s.stroke, v => s.stroke = v), cSlider('العرض', 2, 100, 1, () => s.w * 100, v => s.w = v / 100, '%'), cSlider('الارتفاع', 2, 100, 1, () => s.h * 100, v => s.h = v / 100, '%'));
}
/* ---------- stage selection ---------- */
function activeVisual(c) { return c && VISUAL.includes(c.type) && V.t >= c.start && V.t < c.start + c.dur && c._box; }
function updateSelBox() {
  const box = $('#selBox'); if (!box) return; const c = selClip(); const cv = $('#cv');
  if (!activeVisual(c) || Player.exporting) { box.style.display = 'none'; return; } const k = cv.clientWidth / cv.width, b = c._box;
  box.style.display = 'block'; box.style.left = b.cx * k + 'px'; box.style.top = b.cy * k + 'px'; box.style.width = b.w * k + 'px'; box.style.height = b.h * k + 'px'; box.style.transform = `translate(-50%,-50%) rotate(${b.rot}rad)`; box.classList.toggle('norot', c.type === 'blur');
}
function initStage() {
  const layer = $('#selLayer'), cv = $('#cv'); let g = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
  layer.addEventListener('pointerdown', e => {
    const hd = e.target.dataset.h; const p = pt(e); let c = selClip();
    if (!hd) { const hit = hitTest(p.x, p.y); if (hit) { c = hit; if (V.sel !== hit.id) { V.sel = hit.id; renderTimeline(); renderInspector(); updateSelBox(); } } else { V.sel = null; renderTimeline(); renderInspector(); updateSelBox(); return; } }
    if (!c || !c._box) return; if (c.mo && c.mo.on) { toast('عطّل «تفعيل الحركة» من الخصائص لتحريك العنصر بالسحب'); return; } e.preventDefault(); layer.setPointerCapture(e.pointerId);
    g = { mode: hd || 'move', c, p0: p, x0: c.x, y0: c.y, sc0: c.sc, b0: { ...c._box }, w0: c.type === 'blur' ? c.blr.w : 0, h0: c.type === 'blur' ? c.blr.h : 0, moved: false };
    g.d0 = Math.hypot(p.x - g.b0.cx, p.y - g.b0.cy) || 1;
  });
  layer.addEventListener('pointermove', e => {
    if (!g) return; const p = pt(e), c = g.c; if (!g.moved) { if (Math.hypot(p.x - g.p0.x, p.y - g.p0.y) < 3) return; g.moved = true; pushUndo(); }
    if (g.mode === 'move') { let nx = g.x0 + (p.x - g.p0.x) / cv.width, ny = g.y0 + (p.y - g.p0.y) / cv.height; if (Math.abs(nx - .5) < .012) nx = .5; if (Math.abs(ny - .5) < .012) ny = .5; c.x = nx; c.y = ny; }
    else if (g.mode === 'rot') { c.rot = Math.round((Math.atan2(p.y - g.b0.cy, p.x - g.b0.cx) * 180 / Math.PI + 90) / 1) ; if (c.rot > 180) c.rot -= 360; if (Math.abs(c.rot) < 3) c.rot = 0; }
    else if (c.type === 'blur') { const dx = Math.abs(p.x - g.b0.cx), dy = Math.abs(p.y - g.b0.cy); c.blr.w = clamp(dx * 2 / cv.width, .02, 1); c.blr.h = clamp(dy * 2 / cv.height, .02, 1); }
    else { c.sc = clamp(g.sc0 * Math.hypot(p.x - g.b0.cx, p.y - g.b0.cy) / g.d0, .05, 6); }
    Player.draw();
  });
  const end = () => { if (!g) return; const m = g.moved; g = null; if (m) { afterEdit(); } };
  layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end);
}

function applyTransitions(k) {
  const list = V.P.clips.filter(c => c.track === 2 && (c.type === 'video' || c.type === 'image')).sort((a, b) => a.start - b.start); if (list.length < 2) { toast('أضف مقطعين على الأقل في المسار الأول'); return; }
  pushUndo(); list.forEach((c, i) => { if (i) { c.ai = k; c.ad = .6; } }); afterEdit(); toast('تم تطبيق الانتقال على ' + (list.length - 1) + ' قطع');
}
const TEMPLATES = [
  { n: 'ريلز عمودي', f() { pushUndo(); setAspect('9:16', true); afterEdit(); toast('تم ضبط الأبعاد 9:16 لتيك توك وريلز'); } },
  { n: 'شريط تعريف', f() { loadFont('Almarai'); const c = addOverlay('text', { track: 0, y: .82, x: .5 }); Object.assign(c.txt, { s: 'الاسم هنا\nالوظيفة', font: 'Almarai', size: 64, color: '#fff', bg: '#e11d48', bgop: .95, w: .6, sw: 0, align: 'center' }); c.ai = 'slideL'; afterEdit(); } },
  { n: 'عنوان افتتاحي', f() { loadFont('Lalezar'); const c = addOverlay('text', { track: 0, dur: 3 }); Object.assign(c.txt, { s: 'عنوان الفيديو', font: 'Lalezar', size: 170, color: '#ffe14d', sw: 10, stroke: '#000' }); c.ai = 'pop'; c.ao = 'fade'; afterEdit(); } },
  { n: 'اشترك الآن', f() { loadFont('Changa'); const s = addOverlay('shape', { track: 1, dur: 4, y: .85, shp: { kind: 'round', fill: '#ff0033', stroke: '#fff', sw: 0, w: .34, h: .11 } }); s.ai = 'pop'; afterEdit(); const c = addOverlay('text', { track: 0, dur: 4, y: .85, start: s.start }); Object.assign(c.txt, { s: 'اشترك الآن 🔔', font: 'Changa', size: 70, color: '#fff', sw: 0 }); c.ai = 'pop'; c.start = s.start; afterEdit(); } },
  { n: 'ترجمة سفلية', f() { loadFont('Tajawal'); const c = addOverlay('text', { track: 0, y: .86 }); Object.assign(c.txt, { s: 'نص الترجمة', font: 'Tajawal', size: 64, color: '#fff', bg: '#000', bgop: .6, w: .86, sw: 0 }); afterEdit(); } },
  { n: '📘 بطاقة عنوان الدرس', f() { teach([['shape', 1, { y: .5, shp: { kind: 'rect', fill: '#0b3d91', stroke: '#fff', sw: 0, w: 1.05, h: .42 }, ai: 'fade' }], ['text', 0, { y: .47, txt: { s: 'عنوان الدرس', font: 'Cairo', size: 120, color: '#fff', sw: 0 }, ai: 'pop' }], ['text', 0, { y: .6, txt: { s: 'اسم المدرس | المادة', font: 'Tajawal', size: 56, color: '#ffd54a', sw: 0 }, ai: 'fade' }]], 5); } },
  { n: '📝 ورقة ملاحظة (نقطة مهمة)', f() { teach([['shape', 1, { y: .45, shp: { kind: 'rect', fill: '#fff176', stroke: '#c9a800', sw: 4, w: .62, h: .26 }, rot: -3, ai: 'pop' }], ['text', 0, { y: .45, rot: -3, txt: { s: 'نقطة مهمة: اكتب الفكرة هنا', font: 'Mada', size: 62, color: '#222', sw: 0, shadow: false, w: .55 }, ai: 'pop' }]], 6); } },
  { n: '🏷️ شريط اسم (Lower third)', f() { teach([['shape', 1, { y: .84, x: .4, shp: { kind: 'rect', fill: '#d81b60', stroke: '#fff', sw: 0, w: .7, h: .14 }, ai: 'slideL' }], ['text', 0, { y: .82, x: .4, txt: { s: 'اسم المتحدث', font: 'Cairo', size: 64, color: '#fff', sw: 0, w: .66 }, ai: 'slideL' }], ['text', 0, { y: .88, x: .4, txt: { s: 'الوظيفة أو العنوان', font: 'Tajawal', size: 38, color: '#ffe0ec', sw: 0, shadow: false, w: .66 }, ai: 'slideL' }]], 5); } },
  { n: '➜ سهم تأشير', f() { teach([['shape', 1, { y: .5, x: .6, rot: 180, shp: { kind: 'arrow', fill: '#ff1744', stroke: '#fff', sw: 5, w: .22, h: .14 }, ai: 'pop' }]], 4); } },
  { n: '🔆 تمييز مستطيل (إطار)', f() { teach([['shape', 1, { y: .5, shp: { kind: 'rect', fill: 'rgba(255,235,59,0.28)', stroke: '#ffeb3b', sw: 6, w: .4, h: .18 }, ai: 'fade' }]], 4); } },
  { n: '🔢 رقم خطوة', f() { teach([['shape', 1, { y: .18, x: .1, shp: { kind: 'circle', fill: '#00897b', stroke: '#fff', sw: 6, w: .14, h: .14 }, ai: 'pop' }], ['text', 0, { y: .18, x: .1, txt: { s: '1', font: 'Cairo', size: 110, color: '#fff', sw: 0, w: .14 }, ai: 'pop' }]], 5); } },
  { n: '❓ سؤال للطلاب', f() { teach([['shape', 1, { y: .5, shp: { kind: 'round', fill: '#6a1b9a', stroke: '#fff', sw: 5, w: .8, h: .24 }, ai: 'pop' }], ['text', 0, { y: .5, txt: { s: 'سؤال: اكتب السؤال هنا؟', font: 'Cairo', size: 80, color: '#fff', sw: 0, w: .74 }, ai: 'pop' }]], 6); } },
  { n: 'حدود سينمائية', f() { pushUndo(); [.06, .94].forEach(y => { const b = makeClip('shape', { track: 1, start: 0, dur: Math.max(3, projDur()), y, shp: { kind: 'rect', fill: '#000', stroke: '#fff', sw: 0, w: 1.05, h: .13 } }); V.P.clips.push(b); }); afterEdit(); toast('تمت إضافة حدود سينمائية'); } }
];

function teach(items, dur) {
  pushUndo(); const st = freeSpot(1, V.t, dur); let last;
  items.forEach(([type, tr, o]) => { if (o.txt) loadFont(o.txt.font); const c = makeClip(type, { track: tr, start: st, dur }); if (o.txt) Object.assign(c.txt, o.txt); if (o.shp) Object.assign(c.shp, o.shp); ['x', 'y', 'rot', 'ai'].forEach(k => { if (o[k] != null) c[k] = o[k]; }); V.P.clips.push(c); last = c; });
  V.sel = last.id; afterEdit(); seek(st); toast('تمت إضافة القالب، عدّل النص من تبويب خصائص');
}
function crossfadePrev(c) {
  const prev = V.P.clips.filter(x => x.id !== c.id && VISUAL.includes(x.type) && (x.type === 'video' || x.type === 'image') && x.start + x.dur <= c.start + .05 && x.track >= 0).sort((a, b) => (b.start + b.dur) - (a.start + a.dur))[0];
  if (!prev) { toast('لا يوجد مقطع قبل هذا المقطع'); return; }
  const ov = Math.min(.8, prev.dur * .5, c.dur * .5); pushUndo(); const tr = prev.track === 1 ? 0 : 1; c.track = tr; c.start = Math.max(0, prev.start + prev.dur - ov); c.start = freeSpot(tr, c.start, c.dur, c.id); c.ai = 'fade'; c.ad = ov; afterEdit(); toast('تم التقاطع السلس بين المقطعين (انتقل المقطع إلى مسار أعلى)');
}
