/* ===================== 🎤 الإدخال الصوتي: الكتابة بالصوت في كل الخانات + الأوامر الصوتية ===================== */
const VN = s => Q.norm(String(s || '')).replace(/[^ء-ي0-9a-z\s]/gi, ' ').replace(/\s+/g, ' ').trim();
function voiceOn() { return features().voice !== false && speechSupported(); }

/* ——— مطابقة تقريبية للنصوص العربية ——— */
function vScore(said, label) {
  const a = VN(said), b = VN(label); if (!a || !b) return 0;
  if (a === b) return 1;
  if ((' ' + b + ' ').includes(' ' + a + ' ')) return 0.62 + 0.38 * a.length / b.length;
  if (b.includes(a) || a.includes(b)) return 0.85 * Math.min(a.length, b.length) / Math.max(a.length, b.length) + 0.15;
  const wa = a.split(' ').filter(w => w.length > 1), wb = b.split(' ').filter(w => w.length > 1); if (!wa.length || !wb.length) return 0;
  const strip = w => w.replace(/^(ال|و|ب|ل|ف)/, '').replace(/^ال/, '');
  const hit = wb.filter(w => wa.some(x => x === w || strip(x) === strip(w) || (strip(w).length > 2 && (strip(x).startsWith(strip(w)) || strip(w).startsWith(strip(x)))))).length;
  return hit / Math.max(wb.length, 1) * 0.8 + hit / Math.max(wa.length, 1) * 0.2;
}
function vBest(said, items, key = x => x) { let best = null, sc = 0; items.forEach(it => { const s = vScore(said, key(it)); if (s > sc) { sc = s; best = it; } }); return sc >= 0.5 ? best : null; }
function findStudentByVoice(said, list) {
  list = list || activeStudents(); const a = VN(said).split(' ').filter(w => w.length > 1); if (!a.length) return null;
  let best = null, sc = 0;
  list.forEach(s => { const w = VN(s.name).split(' '); let hit = 0; a.forEach((x, i) => { if (w[i] === x) hit += 1.2; else if (w.includes(x)) hit += 1; }); const v = hit / a.length + (w[0] === a[0] ? 0.3 : 0); if (v > sc) { sc = v; best = s; } });
  return sc >= 0.9 ? best : null;
}
/* ——— التقدير من الكلام ——— */
function parseGradeSpeech(t) {
  const n = ' ' + VN(t) + ' ';
  const syn = [[5, ['ممتاز', 'ممتازه', 'متقن', 'ممتاز جدا']], [4, ['جيد جدا', 'جيدجدا', 'جيد جيد']], [3, ['جيد']], [2, ['مقبول']], [1, ['يحتاج متابعه', 'يعاد', 'ضعيف', 'يحتاج اعاده', 'لم يحفظ']]];
  const labels = [5, 4, 3, 2, 1].map(g => [g, VN(gradeLabel(g))]).sort((x, y) => y[1].length - x[1].length);
  for (const [g, l] of labels) if (l && n.includes(' ' + l + ' ')) return g;
  for (const [g, ws] of syn) for (const w of ws) if (n.includes(' ' + w + ' ')) return g;
  return 0;
}
function parseAttSpeech(t) { const n = VN(t); return /غايب|غائب/.test(n) ? 'a' : /مستاذن|استاذن|معذور/.test(n) ? 'e' : /متاخر|تاخر/.test(n) ? 'l' : /حاضر/.test(n) ? 'p' : ''; }
function lessonNums(t) { const c = AR_NUM.convert(t); return (c.match(/\d+/g) || []).map(Number); }

/* ——— تقسيم جملة المتابعة الكاملة على المواد ——— */
function splitDailySpeech(text, subj) {
  const t = ' ' + VN(AR_NUM.convert(text)) + ' ';
  const marks = [];
  const add = (re, k) => { let m; const g = new RegExp(re, 'g'); while ((m = g.exec(t))) marks.push({ i: m.index, len: m[0].length, k }); };
  add(' مراجع\\S* (ال)?بعيد\\S*', 'far');
  add(' مراجع\\S* (ال)?(قاعد\\S* )?نوران\\S*', 'noorRev');
  add(' مراجع\\S* (ال)?زاد', 'zadRev');
  curricula().filter(c => subj.includes(c.id)).forEach(c => { const w = VN(c.name).split(' ').filter(x => x.length > 2).slice(0, 2).join(' '); if (w) { add(' مراجع\\S* ' + w, 'crev:' + c.id); add(' (منهج )?' + w, 'cur:' + c.id); } });
  add(' مراجع\\S*', 'review'); add(' (ال)?حفظ', 'hifz'); add(' (ال)?(قاعد\\S* )?نوران\\S*', 'noor'); add(' (ال)?زاد( الطفل)?', 'zad'); add(' ملاحظ\\S*', 'note');
  marks.sort((a, b) => a.i - b.i || b.len - a.len);
  const kept = []; marks.forEach(m => { const last = kept[kept.length - 1]; if (!last || m.i >= last.i + last.len) kept.push(m); });
  const out = [{ k: 'head', text: t.slice(0, kept.length ? kept[0].i : t.length) }];
  kept.forEach((m, i) => out.push({ k: m.k, text: t.slice(m.i, i + 1 < kept.length ? kept[i + 1].i : t.length) }));
  if (kept.some(m => m.k === 'note')) { const ni = out.findIndex(x => x.k === 'note'); const raw = text.split(/ملاحظ\S*/).slice(1).join(' ').trim(); out.splice(ni + 1); out[ni].raw = raw; }
  return out.filter(x => x.text.trim());
}

/* ——— 🖊️ الكتابة بالصوت في أي خانة نصية (يظهر 🎤 عند الضغط على الخانة) ——— */
(function dictation() {
  let btn = null, field = null, hideT = null;
  const ok = el => el && ((el.tagName === 'TEXTAREA') || (el.tagName === 'INPUT' && /^(text|search|tel|number|)$/i.test(el.type || ''))) && !el.disabled && !el.readOnly && !el.closest('.no-voice');
  const place = () => { if (!btn || !field) return; const r = field.getBoundingClientRect(); if (!r.width) return hide(); btn.style.top = (r.top + Math.min(r.height, 44) / 2 - 17 + window.scrollY) + 'px'; btn.style.left = (r.left + 4 + window.scrollX) + 'px'; };
  const hide = () => { if (btn && !btn._rec) btn.hidden = true; };
  const make = () => { btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dict-mic'; btn.textContent = '🎤'; btn.title = 'اكتب بالصوت'; btn.hidden = true; document.body.appendChild(btn);
    btn.addEventListener('mousedown', e => e.preventDefault()); btn.addEventListener('touchstart', e => { e.preventDefault(); btn.click(); }, { passive: false });
    btn.onclick = () => { const f = field; if (!f) return; const start = f.value; const isNum = f.type === 'number' || f.type === 'tel';
      listen(btn, (txt, fin) => { let v = txt; if (isNum) v = (AR_NUM.convert(txt).match(/\d+/g) || []).join(f.type === 'tel' ? '' : ' ').split(' ')[0] || ''; else if (/^(بحث|ابحث)/.test(f.placeholder || '') || f.closest('.search')) v = txt; else v = (start && !/\s$/.test(start) ? start + ' ' : start) + txt;
        f.value = v.replace(/\s+/g, ' '); f.dispatchEvent(new Event('input', { bubbles: true })); if (fin) { f.dispatchEvent(new Event('change', { bubbles: true })); f.focus(); } }); };
  };
  document.addEventListener('focusin', e => { if (!voiceOn() || !ok(e.target)) return; if (!btn) make(); clearTimeout(hideT); field = e.target; btn.hidden = false; place(); });
  document.addEventListener('focusout', () => { hideT = setTimeout(hide, 250); });
  window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
})();

/* ——— 🎙️ الأوامر الصوتية العامة (زر عائم في كل الشاشات) ——— */
const VOICE_HELP = `<div class="small" style="line-height:2">
  <b>أمثلة لما تقوله:</b><br>
  • «افتح التقارير» ، «الرسوم» ، «المتابعة اليومية» ، «الطلاب»<br>
  • «ابحث عن محمد الغامدي» — يبحث عن الطالب<br>
  • «سجّل لأنس» أو «متابعة أنس» — يفتح متابعة الطالب اليوم<br>
  • «افتح الطالب فيصل» — يفتح قائمة الطالب (الملف، الرسوم، الرسائل…)<br>
  • «طباعة» ، «تصدير» ، «حفظ» ، «حفظ والتالي» ، «تقرير الحضور» ، «كل الفصول» — يضغط الزر أو يختار الخيار المطابق<br>
  • في نافذة متابعة الطالب: «حاضر، حفظ سورة النبأ من ١ إلى ١٠ ممتاز، مراجعة سورة عبس جيد جداً، النورانية الدرس الرابع من ١ إلى ٢٠، ملاحظة أحسنت»
</div>`;
function voiceCommand(btn) {
  listen(btn, (txt, fin) => { voiceBubble('🎤 ' + txt); if (fin) runVoiceCommand(txt); });
}
function voiceBubble(msg, ms = 4000) {
  let b = $('#vbubble'); if (!b) { b = document.createElement('div'); b.id = 'vbubble'; document.body.appendChild(b); }
  b.innerHTML = msg; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => b.hidden = true, ms);
}
function visibleEls(sel, root = document) { return $$(sel, root).filter(el => el.offsetParent !== null && !el.closest('[hidden]') && !el.disabled); }
function runVoiceCommand(raw) {
  const t = VN(AR_NUM.convert(raw)); if (!t) return;
  const top = $$('#modal-root > .modal-bg').pop();
  // داخل نافذة متابعة الطالب: إدخال كل المواد
  if (top && top._voiceApply) {
    if (/^(اغلق|اغلاق|الغاء|سكر)/.test(t)) { top.querySelector('[data-close]').click(); return voiceBubble('✔️ أُغلقت النافذة'); }
    const fb = vBest(t, visibleEls('.modal-f button', top), b => b.textContent);
    if (fb && vScore(t, fb.textContent) >= 0.8 && !/حذف|🗑/.test(fb.textContent)) { fb.click(); return voiceBubble('✔️ ' + esc(fb.textContent.trim())); }
    top._voiceApply(raw); return;
  }
  const root = top || document;
  if (top) top.style.zIndex = top.style.zIndex;
  let m;
  if (/^(مساعده|ماذا اقول|الاوامر|المساعده)$/.test(t)) return modal({ title: '🎙️ الأوامر الصوتية', body: VOICE_HELP });
  if (/^(اغلق|اغلاق|رجوع|الغاء|سكر)/.test(t) && top) { const x = $('.x,[data-close],.close', top); if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return voiceBubble('✔️ أُغلقت النافذة'); }
  // البحث عن طالب
  if ((m = t.match(/^(ابحث|بحث|دور|فتش)( عن)?( الطالب)? (.+)/))) {
    const q = m[4]; const box = visibleEls('.search input, input[placeholder*="بحث"]', root)[0];
    const put = el => { el.value = raw.replace(/^\s*(ابحث|بحث|دور|فتش)\s*(عن)?\s*(الطالب)?\s*/, ''); el.dispatchEvent(new Event('input', { bubbles: true })); el.focus(); };
    if (box) { put(box); return voiceBubble('🔎 ' + esc(q)); }
    location.hash = '#/students'; setTimeout(() => { const b2 = visibleEls('#q, .search input')[0]; if (b2) put(b2); }, 400); return voiceBubble('🔎 ' + esc(q));
  }
  // متابعة طالب أو فتح قائمته
  if ((m = t.match(/^(سجل|سجلي|تابع|متابعه|تسميع|سمع)( ل| للطالب| الطالب)? ?(.+)/))) {
    const s = findStudentByVoice(m[3], studentsVisibleToMe()); if (s) { recordEditor(s, (typeof DAY !== 'undefined' && DAY.date) || todayISO()); return voiceBubble('📖 متابعة: ' + esc(s.name)); }
  }
  if ((m = t.match(/^(افتح|اعرض|ملف)( الطالب| ملف الطالب| ملف)? (.+)/))) {
    const s = findStudentByVoice(m[3], studentsVisibleToMe()); if (s) { studentMenu(s); return voiceBubble('👦 ' + esc(s.name)); }
  }
  const cmd = t.replace(/^(افتح|اذهب الي|روح|انتقل الي|اعرض|اختر|اضغط|اضغط علي|صفحه|شاشه)\s+/, '');
  // التنقل بين الشاشات
  const links = visibleEls('nav.nav a[href^="#/"], nav.bottom-nav a[href^="#/"]').concat($$('nav.nav a[href^="#/"]'));
  const ln = !top && vBest(cmd, links, a => a.textContent.replace(/\d+/g, ''));
  if (ln && vScore(cmd, ln.textContent.replace(/\d+/g, '')) >= 0.6) { location.hash = ln.getAttribute('href'); return voiceBubble('✔️ ' + esc(ln.textContent.replace(/\d+/g, '').trim())); }
  // الأزرار الظاهرة
  const btns = visibleEls('button, a.btn, .tabs button, label.btn, label.chip', root).filter(b => b.textContent.trim() && !b.classList.contains('dict-mic') && b.id !== 'vfab');
  const bb = vBest(cmd, btns, b => b.textContent);
  // الخيارات في القوائم المنسدلة
  let so = null, ss = 0; visibleEls('select', root).forEach(sel => [...sel.options].forEach(o => { const s2 = vScore(cmd, o.textContent); if (s2 > ss && o.value !== sel.value) { ss = s2; so = [sel, o]; } }));
  const bs = bb ? vScore(cmd, bb.textContent) : 0;
  if (so && ss >= 0.6 && ss > bs) { so[0].value = so[1].value; so[0].dispatchEvent(new Event('change', { bubbles: true })); so[0].dispatchEvent(new Event('input', { bubbles: true })); return voiceBubble('✔️ ' + esc(so[1].textContent.trim())); }
  if (bb && bs >= 0.55) { if (/حذف|🗑/.test(bb.textContent) && !/حذف|امسح/.test(t)) return voiceBubble('⚠️ للحذف قل «حذف» صراحة'); bb.click(); return voiceBubble('✔️ ' + esc(bb.textContent.trim().slice(0, 40))); }
  // اسم طالب فقط
  const s = findStudentByVoice(t, studentsVisibleToMe());
  if (s) { if (location.hash.startsWith('#/daily')) recordEditor(s, DAY.date); else studentMenu(s); return voiceBubble('👦 ' + esc(s.name)); }
  voiceBubble('🤔 لم أفهم «' + esc(raw) + '» — قل «مساعدة» لمعرفة الأوامر', 5000);
}
function studentsVisibleToMe() { try { const ids = myClasses().map(c => c.id); const l = activeStudents().filter(s => ids.includes(s.classId)); return l.length ? l : activeStudents(); } catch (e) { return activeStudents(); } }
function voiceFab() {
  if (!voiceOn() || $('#vfab') || !S.me) return;
  const b = document.createElement('button'); b.id = 'vfab'; b.type = 'button'; b.title = 'أوامر صوتية (اضغط مطولاً للمساعدة)'; b.textContent = '🎙️';
  let lp = null; b.addEventListener('pointerdown', () => { lp = setTimeout(() => { lp = 'x'; modal({ title: '🎙️ الأوامر الصوتية', body: VOICE_HELP }); }, 700); });
  b.addEventListener('pointerup', () => { if (lp === 'x') { lp = null; return; } clearTimeout(lp); lp = null; voiceCommand(b); });
  document.body.appendChild(b);
}
setInterval(voiceFab, 1500);
