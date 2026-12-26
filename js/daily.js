/* ===================== المتابعة اليومية ===================== */
const ATT = { p: ['حاضر', 'p'], a: ['غائب', 'a'], l: ['متأخر', 'l'], e: ['مستأذن', 'e'] };
const ERR_TYPES = ['نسيان', 'خطأ في الحركة', 'خطأ في الحرف', 'تجويد', 'تردد', 'تلقين', 'خلط بين الآيات'];
let DAY = { cls: '', date: '' };

function classSubjects(c) { const f = features(); return (c && c.subjects || ['quran', 'noor', 'zad']).filter(s => isCur(s) || f[s]); }
function lastRec(sid, before, key) { const rs = S.data.records.filter(r => r.studentId === sid && r.date < before && r[key] && (key !== 'noor' ? r[key].s1 : r[key].lesson)).sort((a, b) => a.date < b.date ? 1 : -1); return rs[0]; }

/* علامات ملونة لكل مادة سُجّلت للطالب في هذا اليوم (الباهتة = لم تُسجَّل بعد) */
function subjDone(r, sj) { if (!r) return false; if (sj === 'quran') return hasSeg(r.hifz) || hasSeg(r.review) || hasSeg(r.far); if (sj === 'noor') return !!((r.noor && r.noor.lesson) || (r.noorRev && (r.noorRev.lessons || []).length)); if (sj === 'zad') return !!((r.zad || []).length || (r.zadRev && (r.zadRev.items || []).length)); const x = (r.cur || {})[sj]; return !!((x && x.lesson) || (((r.curRev || {})[sj] || {}).lessons || []).length); }
function subjMeta(sj) { if (sj === 'quran') return ['📖', '#2c8a4b', 'القرآن']; if (sj === 'noor') return ['🔤', '#d9a21b', 'النورانية']; if (sj === 'zad') return ['🌸', '#d1567a', 'زاد الطفل']; const c = curById(sj) || {}; return [c.icon || '📘', c.color || '#4a6fd1', c.name || '']; }
function subjBadges(r, subj) { if (r && (r.att === 'a' || r.att === 'e')) return ''; return `<span class="sj-bd">${subj.map(sj => { const [ic, col, nm] = subjMeta(sj); const d = subjDone(r, sj); return `<i class="${d ? 'on' : ''}" style="${d ? `background:${col};border-color:${col}` : ''}" title="${esc(nm)}${d ? ' — سُجّل' : ' — لم يُسجَّل'}">${d ? '✓' : ''}${ic}</i>`; }).join('')}</span>`; }
const allSubjDone = (r, subj) => !!r && r.att !== 'a' && r.att !== 'e' && subj.length > 0 && subj.every(sj => subjDone(r, sj));
function recSummary(r, subj) {
  if (!r) return '<span class="chip gray">لم يُسجَّل</span>';
  if (r.att === 'a') return '<span class="chip red">غائب</span>';
  if (r.att === 'e') return '<span class="chip blue">مستأذن</span>';
  const out = [];
  if (subj.includes('quran') && hasSeg(r.hifz)) out.push(`<span class="chip">📖 ${segText(r.hifz)} · ${num(r.hifz.pages)}و</span>${gradeChip(r.hifz.grade)}`);
  if (subj.includes('quran') && hasSeg(r.review)) out.push(`<span class="chip blue">🔁 ${segText(r.review)} · ${num(r.review.pages)}و</span>${gradeChip(r.review.grade)}`);
  if (subj.includes('quran') && hasSeg(r.far)) out.push(`<span class="chip" style="background:#efe7fb;color:#5b3fb0">🕰️ ${segText(r.far)} · ${num(r.far.pages)}و</span>${gradeChip(r.far.grade)}`);
  subj.filter(isCur).forEach(cid => { const x = (r.cur || {})[cid]; if (x && x.lesson) out.push(curChip(cid, x)); });
  if (subj.includes('noor') && r.noor && r.noor.lesson) out.push(`<span class="chip gold">🔤 ${noorText(r.noor)}</span>${gradeChip(r.noor.grade)}`);
  if (subj.includes('noor') && r.noorRev && ((r.noorRev.lessons || []).length || r.noorRev.grade)) out.push(`<span class="chip gold">🔁🔤 مراجعة ${(r.noorRev.lessons || []).length} درس</span>${gradeChip(r.noorRev.grade)}`);
  if (subj.includes('zad') && r.zadRev && (r.zadRev.items || []).length) out.push(`<span class="chip" style="background:#fbe7ee;color:#a3325a">🔁🌸 مراجعة ${(r.zadRev.items || []).length}</span>`);
  Object.keys(r.curRev || {}).forEach(cid => { const c = curById(cid); if (c && subj.includes(cid) && ((r.curRev[cid].lessons || []).length || r.curRev[cid].grade)) out.push(`<span class="chip" style="background:${c.color}22;color:${c.color}">🔁${c.icon} مراجعة ${(r.curRev[cid].lessons || []).length}</span>`); });
  if (subj.includes('zad') && r.zad && r.zad.length) out.push(`<span class="chip" style="background:#fbe7ee;color:#a3325a">🌸 ${r.zad.length} من زاد الطفل</span>`);
  if (r.errors && r.errors.length) out.push(`<span class="chip red">✏️ ${r.errors.filter(e => !e.fixed).length}/${r.errors.length} خطأ</span>`);
  if (r.behavior) out.push(stars(r.behavior));
  if (r.note) out.push('<span class="chip gray">📝 ملاحظة</span>');
  return out.join(' ') || '<span class="chip green">حاضر</span>';
}
function dailySummaryText(r) {
  if (!r) return '';
  if (r.att === 'a' || r.att === 'e') return (r.att === 'a' ? 'غائب' : 'مستأذن') + (r.absNote ? '\n📚 ما فاته اليوم: ' + r.absNote : '');
  const L = [];
  if (r.att === 'l') L.push('⏰ متأخر');
  if (hasSeg(r.hifz)) L.push('📖 الحفظ: ' + segText(r.hifz) + (r.hifz.grade ? ' — ' + gradeLabel(r.hifz.grade) : ''));
  if (hasSeg(r.review)) L.push('🔁 المراجعة: ' + segText(r.review) + (r.review.grade ? ' — ' + gradeLabel(r.review.grade) : ''));
  if (hasSeg(r.far)) L.push('🕰️ المراجعة البعيدة: ' + segText(r.far) + (r.far.grade ? ' — ' + gradeLabel(r.far.grade) : ''));
  Object.keys(r.cur || {}).forEach(cid => { const t = curLine(cid, r.cur[cid]); if (t) L.push(t); });
  if (r.noor && r.noor.lesson) L.push('🔤 النورانية: ' + noorText(r.noor, true) + (r.noor.grade ? ' — ' + gradeLabel(r.noor.grade) : ''));
  if (r.noorRev && noorRevText(r.noorRev)) L.push('🔁 مراجعة النورانية: ' + noorRevText(r.noorRev) + (r.noorRev.grade ? ' — ' + gradeLabel(r.noorRev.grade) : ''));
  if (r.zadRev && zadRevText(r.zadRev)) L.push('🔁 مراجعة زاد الطفل: ' + zadRevText(r.zadRev) + (r.zadRev.grade ? ' — ' + gradeLabel(r.zadRev.grade) : ''));
  Object.keys(r.curRev || {}).forEach(cid => { const c = curById(cid); if (c && curRevText(cid, r.curRev[cid])) L.push('🔁 مراجعة ' + c.name + ': ' + curRevText(cid, r.curRev[cid]) + (r.curRev[cid].grade ? ' — ' + gradeLabel(r.curRev[cid].grade) : '')); });
  (r.zad || []).forEach(z => { const c = zadCurriculum().find(c => c.id === z.cat); L.push('🌸 ' + (c ? c.name : '') + ': ' + z.item + (z.grade ? ' — ' + gradeLabel(z.grade) : '')); });
  const errs = (r.errors || []).filter(e => !e.fixed); if (errs.length) L.push('✏️ أخطاء تحتاج مراجعة: ' + errs.length);
  Object.entries(r.tnotes || {}).forEach(([k, t]) => { if (t) L.push('📝 ملاحظة ' + (SEC_LBL[k] ? SEC_LBL[k].replace(/^\S+\s/, '') : k.startsWith('cur:') ? ((curById(k.slice(4)) || {}).name || '') : k) + ': ' + t); });
  if (r.note) L.push('📝 ' + r.note);
  return L.join('\n');
}

function viewDaily(v, sub) {
  const classes = myClasses();
  if (sub && byId('classes', sub)) DAY.cls = sub;
  if (!DAY.cls || !classes.some(c => c.id === DAY.cls)) DAY.cls = (classes[0] || {}).id || '';
  if (!DAY.date || (!can('dailyPast') && DAY.date !== todayISO())) DAY.date = todayISO();
  if (!classes.length) { v.innerHTML = `<div class="card empty"><span class="e">🏫</span>${canAdmin() ? 'أنشئ فصلاً ووزّع الطلاب عليه أولاً<br><br><a class="btn" href="#/classes">🏫 الفصول</a>' : 'لم يُسند إليك فصل بعد — راجع إدارة المجمع'}</div>`; return; }
  const c = byId('classes', DAY.cls); const subj = classSubjects(c);
  const list = studentsOfClass(DAY.cls);
  const recs = list.map(s => getRec(s.id, DAY.date));
  const pres = recs.filter(r => r && (r.att === 'p' || r.att === 'l')).length, abs = recs.filter(r => r && r.att === 'a').length;
  const pages = recs.reduce((a, r) => a + (r ? (+(r.hifz || {}).pages || 0) + (+(r.review || {}).pages || 0) + (+(r.far || {}).pages || 0) : 0), 0);
  const isWork = (S.settings.workDays || []).includes(parseISO(DAY.date).getDay());
  v.innerHTML = `
    <div class="daybar">
      <select class="inp" id="dcls" style="width:auto;font-weight:700">${classes.map(x => `<option value="${x.id}" ${x.id === DAY.cls ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      <button class="btn sm light" id="dprev">▶</button><input type="date" class="inp" id="ddate" value="${DAY.date}" style="width:auto"><button class="btn sm light" id="dnext">◀</button>
      <span class="small muted">${dayName(DAY.date)} · ${hijri(DAY.date)}</span>${DAY.date !== todayISO() ? '<button class="btn sm ghost" id="dtoday">اليوم</button>' : ''}
      ${canEditClassSubjects(c) ? `<button class="btn sm light" id="dsubj" title="اختر المناهج التي تدرّسها في هذا الفصل">📚 مناهج فصلي <span class="chip" style="padding:0 7px">${subj.length}</span></button>` : ''}
      <span style="flex:1"></span><span class="chip green">حاضر ${pres}</span><span class="chip red">غائب ${abs}</span><span class="chip">${num(pages, 1)} وجه</span>
    </div>
    ${c && !c.subjSet && canEditClassSubjects(c) && S.me && S.me.role === 'teacher' ? `<div class="card" style="background:#eef8f5;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:26px">📚</span><div style="flex:1;min-width:200px"><b>اختر مناهج فصلك</b><div class="small muted">حدد المواد والمناهج التي تدرّسها في «${esc(c.name)}» لتظهر وحدها في المتابعة والتقارير والاختبارات وصفحة ولي الأمر.</div></div><button class="btn" id="dsubjhint">📚 اختيار المناهج</button></div>` : ''}
    ${!isWork ? '<div class="card small" style="background:#fff8e1">ℹ️ هذا اليوم ليس من أيام الدراسة المحددة في الإعدادات — يمكنك التسجيل مع ذلك.</div>' : ''}
    <div class="row" style="margin-bottom:10px"><button class="btn sm gold" id="rollc">📋 أخذ الحضور</button><button class="btn sm" id="allp">✅ الكل حاضر</button><button class="btn sm light" id="absWa">💬 إشعار الغائبين</button><button class="btn sm light" id="dailyWa">📤 إرسال تقارير اليوم</button><a class="btn sm light" href="#/reports/week/${DAY.cls}">🗓️ جدول الأسبوع</a><button class="btn sm light" id="exRep">📝 تقرير الاختبارات</button></div>
    ${(() => { const offs = list.filter(x => isOff(x.id, DAY.date)); const need = offs.filter(x => !(getRec(x.id, DAY.date) || {}).absNote); const presDone = list.filter(x => !isOff(x.id, DAY.date)).every(x => { const rr = getRec(x.id, DAY.date); return rr && dailySummaryText(rr).trim(); });
      return offs.length && need.length ? `<div class="card abs-hint" style="background:${presDone ? '#fff4e5' : '#f5f8ff'};display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:24px">📚</span><div style="flex:1;min-width:200px"><b>ملاحظات الغائبين (${need.length})</b><div class="small muted">${presDone ? 'انتهيت من تسجيل الحاضرين — اكتب لكل غائب ما فاته اليوم ليصل إلى صفحة ولي أمره.' : 'بعد تسجيل الحاضرين اكتب لكل غائب ما فاته اليوم، ويقترح التطبيق النص مما دُرس في الحلقة.'}</div></div><button class="btn sm ${presDone ? 'gold' : 'light'}" id="absNotes">📝 كتابة الملاحظات</button></div>` : ''; })()}
    <div id="dlist">${list.map((s, i) => ({ s, i })).sort((a, b) => isOff(a.s.id, DAY.date) - isOff(b.s.id, DAY.date)).map(({ s, i }, k, arr) => { const r = recs[i]; const off = isOff(s.id, DAY.date); const firstOff = off && (k === 0 || !isOff(arr[k - 1].s.id, DAY.date)); return (firstOff ? `<div class="sec-t" style="margin:14px 4px 6px">🚫 الغائبون والمستأذنون اليوم <span class="chip red">${arr.filter(x => isOff(x.s.id, DAY.date)).length}</span> <span class="small muted">— لا يظهرون في التسجيل</span></div>` : '') + `<div class="stu-card ${r && r.att === 'a' ? 'absent' : ''} ${allSubjDone(r, subj) ? 'all-done' : ''}" data-id="${s.id}">
      <div class="top"><div class="avatar" style="background:${colorOf(s.name)};width:38px;height:38px;font-size:16px">${initials(s.name)}</div><div class="nm" data-open>${esc(s.name)}${off ? '' : subjBadges(r, subj)}${r && typeof cmtsOf === 'function' && cmtsOf('rec:' + r.id).length ? ' ' + cmtBtn('rec:' + r.id, { classId: s.classId, to: ((teacherOf(classOf(s)) || {}).id) || '', label: s.name + ' — ' + fmtDate(r.date, false) }) : ''}</div>
      <div class="att">${Object.entries(ATT).map(([k, [t, cl]]) => `<button class="${cl} ${r && r.att === k ? 'on' : ''}" data-att="${k}">${t}</button>`).join('')}</div></div>
      ${off ? `<div class="sum abs-sum"><span class="small" style="flex:1;white-space:pre-line">${r && r.absNote ? '📚 ' + esc(r.absNote) : '<span class="muted">لا توجد ملاحظة لما فاته اليوم</span>'}</span><button type="button" class="btn sm light" data-absnote>📝 ${r && r.absNote ? 'تعديل' : 'ملاحظة'}</button><button type="button" class="btn sm gold" data-late="${s.id}" title="حضر بعد أخذ الغياب">⏰ حضر متأخراً</button></div>` : ''}
      <div class="sum" data-open ${off ? 'hidden' : ''}>${recSummary(r, subj)} <span style="margin-inline-start:auto;display:inline-flex;gap:4px"><button type="button" class="btn sm ghost" data-slog title="سجل الطالب">📒</button><button class="btn sm light">✏️ تسجيل</button></span></div></div>`; }).join('') || '<div class="card empty"><span class="e">👦</span>لا يوجد طلاب في هذا الفصل<br><br>' + (canAdmin() ? '<a class="btn" href="#/classes">إضافة طلاب للفصل</a>' : '') + '</div>'}</div>`;
  $('#dcls').onchange = e => { DAY.cls = e.target.value; render(); };
  const dsb = $('#dsubj'); if (dsb) dsb.onclick = () => classSubjectsDialog(DAY.cls);
  const dsh = $('#dsubjhint'); if (dsh) dsh.onclick = () => classSubjectsDialog(DAY.cls);
  $('#ddate').onchange = e => { DAY.date = e.target.value || todayISO(); render(); };
  const step = d => { let x = DAY.date; for (let k = 0; k < 7; k++) { x = addDays(x, d); if ((S.settings.workDays || []).includes(parseISO(x).getDay())) break; } DAY.date = x; render(); };
  $('#dprev').onclick = () => step(-1); $('#dnext').onclick = () => step(1);
  const dt = $('#dtoday'); if (dt) dt.onclick = () => { DAY.date = todayISO(); render(); };
  $('#allp').onclick = () => { list.forEach(s => { const r = getRec(s.id, DAY.date) || newRec(s); if (!r.att) { r.att = 'p'; save('records', r); } }); render(); };
  $('#dlist').onclick = e => {
    const card = e.target.closest('.stu-card'); if (!card) return; const s = byId('students', card.dataset.id);
    const ab = e.target.closest('[data-att]');
    if (ab) { const r = getRec(s.id, DAY.date) || newRec(s); r.att = r.att === ab.dataset.att ? '' : ab.dataset.att; save('records', r); render(); return; }
    if (e.target.closest('[data-late]')) { markLate(s.id, DAY.date); render(); return recordEditor(s, DAY.date); }
    if (e.target.closest('[data-absnote]')) return absentNotesDialog(DAY.cls, DAY.date, s.id);
    if (e.target.closest('[data-slog]')) return studentLog(s, { date: DAY.date });
    if (e.target.closest('[data-open]')) recordEditor(s, DAY.date);
  };
  const an = $('#absNotes'); if (an) an.onclick = () => absentNotesDialog(DAY.cls, DAY.date);
  const rc = $('#rollc'); if (rc) rc.onclick = () => rollCall(DAY.cls, DAY.date);
  $('#exRep').onclick = () => examsQuickReport(DAY.cls);
  $('#absWa').onclick = () => waCompose('absent', list.filter(s => (getRec(s.id, DAY.date) || {}).att === 'a'), { date: DAY.date });
  $('#dailyWa').onclick = () => waCompose('daily', list.filter(s => { const r = getRec(s.id, DAY.date); return r && r.att && r.att !== 'a'; }), { date: DAY.date }, '📤 تقارير يوم ' + fmtDate(DAY.date));
  // الجوال والتابلت: قائمة الطلاب الجانبية تظهر من بداية فتح المتابعة اليومية
  // 📋 شاشة أخذ الحضور أولاً (مرة لكل فصل ويوم) إذا لم يُسجَّل حضور أحد بعد
  const rcKey = DAY.cls + '|' + DAY.date; DAY._rc = DAY._rc || {};
  if (list.length && !DAY._rc[rcKey] && !recs.some(r => r && r.att) && !$('#modal-root .modal-bg') && (DAY.date === todayISO())) { DAY._rc[rcKey] = 1; setTimeout(() => rollCall(DAY.cls, DAY.date), 60); return; }
  if (isSwipe() && !DAY._dr && list.length && !$('#modal-root .modal-bg')) { DAY._dr = true; setTimeout(() => dailyDrawer(classes), 60); }
}
function newRec(s, date) { return { id: recId(s.id, date || DAY.date), studentId: s.id, classId: s.classId, date: date || DAY.date }; }

/* ——— محرر سجل الطالب اليومي ——— */
function recordEditor(s, date, opt) {
  PICK.mode = {}; PICK.und = {}; PICK.allLines = false;
  if (!opt && date !== todayISO() && !can('dailyPast')) { toast('🔒 صلاحيتك التسجيل لليوم فقط'); date = todayISO(); }
  const c = classOf(s); const subj = opt && opt.subj && opt.subj.length ? opt.subj : classSubjects(c); const f = features();
  const orig = opt ? opt.rec : getRec(s.id, date);
  const r = JSON.parse(JSON.stringify(orig || newRec(s, date)));
  r.classId = s.classId; r.errors = r.errors || []; r.zad = r.zad || []; r.cur = r.cur || {}; r.media = r.media || []; r.curRev = r.curRev || {};
  if (!r.att) r.att = 'p';
  const body = document.createElement('div');
  const list = opt && opt.list ? opt.list : studentsOfClass(s.classId).filter(x => x.id === s.id || !isOff(x.id, date)); const idx = list.findIndex(x => x.id === s.id); const next = list[idx + 1];
  const m = modal({ title: `${opt ? '🔍 متابعة داخلية — ' : ''}${esc(s.name)} <span class="small muted">— ${fmtDate(date)}${opt && opt.by ? ' · المتابِع: ' + esc(opt.by) : ''}</span>`, body, wide: true,
    foot: `<button class="btn" data-save>💾 حفظ</button>${next ? `<button class="btn gold" data-next>💾 حفظ والتالي ◀</button>` : ''}<button class="btn light" data-saveexit>✔️ حفظ وخروج</button>${opt ? '' : '<button class="btn wa" data-wa title="إرسال تقرير اليوم">💬</button>'}<button class="btn light" data-log title="سجل الطالب: ما سُجّل له في يوم أو أسبوع أو شهر">📒 السجل</button><span style="flex:1"></span>${orig ? '<button class="btn ghost" data-del>🗑️</button>' : ''}` });

  const RECSUBS = ['hifz', 'review', 'far', 'noor', 'zad'];
  const sec = (id, title, inner, mic) => `<div class="sec" id="sec-${id}"><div class="sec-h">${title}<span class="sp"></span>${RECSUBS.includes(id) ? recButtons(id) : ''}${mic && f.voice && speechSupported() ? `<button type="button" class="mic" data-mic="${id}" title="إدخال صوتي">🎤</button>` : ''}</div>${inner}${RECSUBS.includes(id) ? `<div class="sub-errbox" data-eb="${id}"></div>` : ''}${RECSUBS.includes(id) ? `<div data-mlist="${id}">${mediaListHTML(r.media, true, id)}</div>` : ''}</div>`;
  body.innerHTML = `
    <div class="sec"><div class="sec-h">الحضور<span class="sp"></span>${f.voice && speechSupported() ? `<button type="button" class="btn sm gold" data-mic="all" title="قل متابعة الطالب كاملة: الحضور والحفظ والمراجعة وكل المواد والتقدير والملاحظة">🎤 إدخال صوتي لكل المواد</button>` : ''}</div><div class="voice-text" id="vline" hidden></div><div class="att" id="eatt" style="flex-wrap:wrap">${Object.entries(ATT).map(([k, [t, cl]]) => `<button class="${cl} ${r.att === k ? 'on' : ''}" data-att="${k}" style="padding:8px 16px;font-size:16px">${t}</button>`).join('')}</div></div>
    ${opt ? '' : intStudentNotesHTML(s.id)}
    ${subjBarHTML(subj, c)}
    <div id="eb"></div>`;
  const eb = $('#eb', body);
  bindSubjBar(body, eb, subj, c);
  setupSwipe(body, eb);
  const drawBody = () => {
    syncCurErrs();
    if (r.att === 'a' || r.att === 'e') { eb.innerHTML = `<div class="sec" id="sec-absent">${r.att === 'a' ? '❌ الطالب غائب' : 'ℹ️ الطالب مستأذن'} — <span class="muted">لا يُسجَّل له حفظ أو مراجعة.</span><div class="field" style="margin-top:8px"><label>ملاحظة (اختياري)</label><textarea class="inp" id="enote">${esc(r.note || '')}</textarea></div></div>`; $('#enote', eb).oninput = e => r.note = e.target.value; return; }
    let h = '';
    if (subj.includes('quran')) {
      const lh = lastRec(s.id, date, 'hifz'), lr = lastRec(s.id, date, 'review'), lf = lastRec(s.id, date, 'far');
      const sugH = lh ? suggestNext(lastSeg(lh.hifz), s.direction || S.settings.directionDefault) : null;
      const memo = memorizedSet(allRecsOf(s.id).filter(x => x.date < date)); const prog = surahProgress(memo);
      const memChips = k => { const done = JUZ_LIST.flatMap(j => j.surahs).filter(n => prog[n - 1] > 0); return done.length ? `<div class="small q-mem" style="margin:6px 0"><span class="muted">${k === 'hifz' ? 'السور المحفوظة سابقاً:' : 'اختر من محفوظه:'}</span> ${done.map(n => `<button type="button" class="chip ${prog[n - 1] >= 1 ? '' : 'gold'}" style="border:0;cursor:pointer;margin:2px" data-msur="${k}|${n}" title="${Math.round(prog[n - 1] * 100)}%">${Q.names[n - 1]}${prog[n - 1] < 1 ? ' ½' : ''}</button>`).join('')}</div>` : ''; };
      h += sec('hifz', '📖 الحفظ الجديد', `${lh ? `<div class="small muted q-last" style="margin-bottom:6px">آخر حفظ (${fmtDate(lh.date, false)}): <b>${segText(lh.hifz)}</b> ${gradeChip(lh.hifz.grade)}${sugH && !(hasSeg(r.hifz)) ? ` <button class="btn sm gold" data-sug="hifz">↩️ متابعة: ${Q.rangeText(sugH)}</button>` : ''}</div>` : ''}<div data-rp="hifz"></div>${memChips('hifz')}<div class="voice-text" data-vt="hifz" hidden></div><div style="margin-top:8px">${gradeButtons((r.hifz || {}).grade, 'hifz')}</div><div data-ab="hifz"></div>`, true);
      h += sec('review', '🔁 المراجعة القريبة', `${lr ? `<div class="small muted q-last" style="margin-bottom:6px">آخر مراجعة (${fmtDate(lr.date, false)}): <b>${segText(lr.review)}</b>${!(hasSeg(r.review)) ? ` <button class="btn sm light" data-sug="review">↩️ نفس المقطع</button>` : ''}${lh && !(hasSeg(r.review)) ? ` <button class="btn sm light" data-sug="review-h">📖 مراجعة آخر حفظ</button>` : ''}</div>` : ''}<div data-rp="review"></div>${memChips('review')}<div class="voice-text" data-vt="review" hidden></div><div style="margin-top:8px">${gradeButtons((r.review || {}).grade, 'review')}</div><div data-ab="review"></div>`, true);
      h += sec('far', '🕰️ المراجعة البعيدة', `${lf ? `<div class="small muted q-last" style="margin-bottom:6px">آخر مراجعة بعيدة (${fmtDate(lf.date, false)}): <b>${segText(lf.far)}</b>${!(hasSeg(r.far)) ? ` <button class="btn sm light" data-sug="far">↩️ ما بعدها</button>` : ''}</div>` : ''}<div data-rp="far"></div>${memChips('far')}<div class="voice-text" data-vt="far" hidden></div><div style="margin-top:8px">${gradeButtons((r.far || {}).grade, 'far')}</div><div data-ab="far"></div>`, true);
    }
    if (subj.includes('noor')) {
      const ln = lastRec(s.id, date, 'noor'); r.noor = r.noor || {};
      h += sec('noor', '🔤 القاعدة النورانية', `${ln ? `<div class="small muted" style="margin-bottom:6px">آخر تسجيل: <b>الدرس ${ln.noor.lesson}</b> ${ln.noor.lf ? '(' + noorLinesText(ln.noor) + ')' : ln.noor.from ? '(' + ln.noor.from + '–' + ln.noor.to + ')' : ''} ${gradeChip(ln.noor.grade)}${!r.noor.lesson ? ` <button class="btn sm gold" data-sug="noor">↩️ متابعة</button>` : ''}</div>` : ''}
        <select class="inp" id="nles"><option value="">— اختر الدرس —</option>${NOORANIA.map((l, i) => `<option value="${i + 1}" ${r.noor.lesson == i + 1 ? 'selected' : ''}>${esc(noorLabel(i + 1))}</option>`).join('')}</select>
        ${r.noor.lesson ? noorLinesHTML(r.noor, 'nl') : ''}<div class="voice-text" data-vt="noor" hidden></div><div id="nitems" style="margin-top:8px"></div>${noorExtrasHTML(r.noor)}<div style="margin-top:8px">${gradeButtons(r.noor.grade, 'noor')}</div>`, true);
      r.noorRev = r.noorRev || { lessons: [] };
      h += sec('noorRev', '🔁 مراجعة دروس النورانية', `<div class="small muted" style="margin-bottom:6px">اختر الدروس التي راجعها الطالب اليوم</div><div data-mrev="noor"></div><div id="nrevlines"></div><div style="margin-top:8px">${gradeButtons(r.noorRev.grade, 'noorRev')}</div>`, true);
    }
    if (subj.includes('zad')) {
      h += sec('zad', '🌸 زاد الطفل المسلم', zadCurriculum().map(cat => { const cur = r.zad.filter(z => z.cat === cat.id); return `<div class="zad-cat"><div class="t"><span>${cat.icon}</span>${esc(cat.name)}<span style="flex:1"></span><select class="inp" data-zadd="${cat.id}" style="width:auto;max-width:60%;font-size:15px"><option value="">➕ إضافة بند…</option>${cat.items.map(it => `<option>${esc(it)}</option>`).join('')}</select></div>${cur.map(z => `<div class="row" style="margin:4px 0"><span style="flex:1;min-width:120px">• ${esc(z.item)}</span>${gradeButtons(z.grade, 'zad|' + cat.id + '|' + z.item).replace('class="grades"', 'class="grades" style="flex:2"')}<button class="btn sm ghost" data-zdel="${cat.id}|${esc(z.item)}">✕</button></div>`).join('')}</div>`; }).join(''), true);
      r.zadRev = r.zadRev || { items: [] };
      h += sec('zadRev', '🔁 مراجعة زاد الطفل', `<div class="small muted" style="margin-bottom:6px">اختر ما راجعه الطالب من الآداب والأذكار والأحاديث…</div><div data-mrev="zad"></div><div style="margin-top:8px">${gradeButtons(r.zadRev.grade, 'zadRev')}</div>`, true);
    }
    r.curRev = r.curRev || {}; r.cur = r.cur || {};
    window.DAILY_MEDIA = r.media; window.DAILY_REV = r.curRev; subj.filter(isCur).forEach(cid => { h += curEditorHTML(cid, r.cur[cid], s.id, date); });
    h += `<div class="sec" id="sec-media"><div class="sec-h">🎙️ تسجيل عام<span class="sp"></span>${recButtons('')}</div><div id="emedia">${mediaListHTML(r.media, true, '') || '<div class="small muted">لكل مادة زرّا 🎙️ و🎥 في رأسها لتسجيل تسميعها، وهنا تسجيل عام لليوم. اختر «إرسال لولي الأمر» ليظهر في صفحة ابنه تحت المادة.</div>'}</div></div>`;
    h += sec('note', '📝 ملاحظات المعلم', `${f.behavior ? `<div class="row" style="margin-bottom:8px"><span>السلوك والانضباط:</span><span id="beh">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-b="${n}" style="border:0;background:none;font-size:30px;cursor:pointer;color:${(r.behavior || 0) >= n ? '#e2b93b' : '#ddd'}">★</button>`).join('')}</span></div>` : ''}<textarea class="inp" id="enote" placeholder="ملاحظة تظهر لولي الأمر في صفحة الطالب">${esc(r.note || '')}</textarea>
      <div class="row small" style="margin-top:6px">${['أحسنت، ممتاز 👏', 'يحتاج مراجعة في البيت', 'تحسن ملحوظ', 'يحتاج تركيزاً أكثر', 'نرجو الحرص على الحضور مبكراً'].map(t => `<button type="button" class="chip" data-qn="${t}" style="border:0;cursor:pointer">${t}</button>`).join('')}</div>`, true);
    eb.innerHTML = h;
    // مكونات اختيار المقطع
    ['hifz', 'review', 'far'].forEach(k => {
      const host = $(`[data-rp="${k}"]`, eb); if (!host) return;
      r[k] = r[k] || {};
      const rp = rangePicker(r[k], rr => { r[k] = Object.assign(r[k], rr); drawAyahs(k); updTotal(k); });
      host.appendChild(rp); host._rp = rp;
      const ex = document.createElement('div'); ex.dataset.extra = k; host.after(ex); drawExtras(k); drawAyahs(k);
    });
    drawNoor(); drawErrs();
    const mR = (key, groups, cur, onCh) => { const hh = $(`[data-mrev="${key}"]`, eb); if (hh) hh.appendChild(multiDrop(groups, cur, 'الدروس', onCh)); };
    if (r.noorRev) mR('noor', [{ name: '', items: NOORANIA.map((l, i) => ({ key: String(i + 1), t: noorLabel(i + 1) })) }], (r.noorRev.lessons || []).map(String), k => { r.noorRev.lessons = k.map(Number); drawRevLines(); }); drawRevLines();
    if (r.zadRev) mR('zad', zadCurriculum().map(c => ({ name: c.icon + ' ' + c.name, items: c.items.map(it => ({ key: c.id + '|' + it, t: it })) })), r.zadRev.items || [], k => r.zadRev.items = k);
    r.curRev = r.curRev || {}; r.cur = r.cur || {}; r.zad = r.zad || [];
    subj.filter(isCur).forEach(cid => { r.curRev[cid] = r.curRev[cid] || { lessons: [] }; mR(cid, [{ name: '', items: curById(cid).lessons.map((l, i) => ({ key: String(i + 1), t: (i + 1) + '. ' + l.t })) }], (r.curRev[cid].lessons || []).map(String), k => r.curRev[cid].lessons = k.map(Number)); });
    bindGrades(eb, (name, g) => {
      if (name === 'noorRev') { r.noorRev.grade = g; return; }
      if (name === 'zadRev') { r.zadRev.grade = g; return; }
      if (name.startsWith('crev|')) { const cid = name.slice(5); r.curRev[cid] = r.curRev[cid] || { lessons: [] }; r.curRev[cid].grade = g; return; }
      if (name === 'hifz' || name === 'review' || name === 'far') { r[name] = r[name] || {}; r[name].grade = g; }
      else if (name.startsWith('cur|')) { const cid = name.slice(4); r.cur[cid] = r.cur[cid] || {}; r.cur[cid].grade = g; }
      else if (name === 'noor') r.noor.grade = g;
      else if (name.startsWith('zad|')) { const [, cat, item] = name.split('|'); const z = r.zad.find(z => z.cat === cat && z.item === item); if (z) z.grade = g; }
    });
    afterDraw();
  };
  /* ——— 🎤 تطبيق الكلام على المواد ——— */
  /* ——— بعد رسم الصفحات: ملاحظة المعلم لكل مادة، وطي اختيار الآيات بعد تحديدها ——— */
  const qOpen = new Set();
  function afterDraw() {
    r.tnotes = r.tnotes || {};
    $$('#eb > .sec', body).forEach(sc => { const k = sc.id ? sc.id.replace(/^sec-/, '') : sc.dataset.cur ? 'cur:' + sc.dataset.cur : '';
      if (!k || ['media', 'note', 'absent'].includes(k) || $('.tnote', sc)) return;
      const lbl = (SEC_LBL[k] || (sc.dataset.cur ? ((curById(sc.dataset.cur) || {}).name || '') : '')).replace(/^\S+\s/, '');
      const d = document.createElement('div'); d.className = 'tnote'; d.innerHTML = `<textarea class="inp" rows="2" data-tn="${k}" placeholder="📝 ملاحظة المعلم على ${esc(lbl)}…">${esc(r.tnotes[k] || '')}</textarea>`; sc.appendChild(d); });
    ['hifz', 'review', 'far'].forEach(k => {
      const sc = $('#sec-' + k, body); if (!sc) return; const host = $(`[data-rp="${k}"]`, sc);
      const picked = hasSeg(r[k]) && !qOpen.has(k); sc.classList.toggle('qs-picked', picked);
      let sm = $('.qs-sum', sc); if (!sm) { sm = document.createElement('div'); sm.className = 'qs-sum'; (host || sc.firstElementChild).before(sm); }
      sm.innerHTML = picked ? `<span class="qs-t">${esc(segText(r[k]))}</span>${r[k].pages ? `<span class="pages-badge">${num(Math.round((+r[k].pages + (r[k].extra || []).reduce((a, g) => a + (+g.pages || 0), 0)) * 100) / 100)} وجه</span>` : ''}<button type="button" class="qs-edit" data-qedit="${k}">✏️ تعديل الآيات</button>` : '';
      if (host && !host._qs) { host._qs = 1;
        host.addEventListener('change', e => { const kk = e.target.dataset && e.target.dataset.k; if (kk === 'a2') { qOpen.delete(k); setTimeout(afterDraw, 0); } else if (kk) qOpen.add(k); });
        host.addEventListener('click', e => { if (e.target.closest('[data-whole]')) { qOpen.delete(k); setTimeout(afterDraw, 0); } else if (e.target.closest('[data-juz],[data-clear]')) { qOpen.add(k); } }); }
    });
  }
  body.addEventListener('click', e => { const b = e.target.closest('[data-qedit]'); if (b) { qOpen.add(b.dataset.qedit); afterDraw(); } });
  body.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.tn) { r.tnotes = r.tnotes || {}; r.tnotes[t.dataset.tn] = t.value; } });
  function syncAtt() { $$('#eatt button', body).forEach(x => x.classList.toggle('on', x.dataset.att === r.att)); }
  function voiceApply(k, txt) {
    const g = parseGradeSpeech(txt); const nums = lessonNums(txt); const n = VN(txt); const out = [];
    if (k === 'hifz' || k === 'review' || k === 'far') {
      const p = parseQuranSpeech(txt);
      if (p) { const tk = p.kind && p.kind !== k && k !== 'auto' ? p.kind : k; delete p.kind; r[tk] = Object.assign(r[tk] || {}, p, g ? { grade: g } : {}); out.push(Q.rangeText(p)); }
      else if (g && hasSeg(r[k])) r[k].grade = g; else if (!g) return { ok: false, msg: 'لم أتعرف على اسم السورة' };
      if (g) out.push(gradeLabel(g)); return { ok: true, msg: out.join(' — ') };
    }
    if (k === 'noor') { const p = parseNoorSpeech(txt); r.noor = r.noor || {}; if (p) { if (p.lesson && p.lesson != r.noor.lesson) { delete r.noor.items; delete r.noor.from; delete r.noor.to; delete r.noor.lf; delete r.noor.lt; } Object.assign(r.noor, p); if (p.from) delete r.noor.items; if (r.noor.lf && r.noor.lesson) { const [N0, N] = noorLineRange(r.noor.lesson); r.noor.lf = Math.max(N0, Math.min(r.noor.lf, N)); r.noor.lt = Math.min(r.noor.lt || r.noor.lf, N); } if (r.noor.lf && r.noor.lesson) { r.noor.items = noorLineItems(r.noor.lesson, r.noor.lf, r.noor.lt); PICK.allLines = false; noorRange(); } if (p.lesson && !p.from && !p.lf && !(r.noor.items || []).length) { r.noor.from = 1; r.noor.to = NOORANIA[p.lesson - 1].items.length; delete r.noor.items; } out.push((NOORANIA[r.noor.lesson - 1] || {}).title + (r.noor.lf ? ' — ' + noorLinesText(r.noor) : '')); } if (g) { r.noor.grade = g; out.push(gradeLabel(g)); } return p || g ? { ok: true, msg: out.join(' — ') } : { ok: false, msg: 'قل مثلاً: الدرس الرابع من السطر الأول إلى السطر الخامس ممتاز' }; }
    if (k === 'noorRev') { r.noorRev = r.noorRev || { lessons: [] }; const pv = parseNoorSpeech(txt);
      if (pv && pv.lesson && pv.lf) { const [N0, N1] = noorLineRange(pv.lesson); const f = Math.max(N0, Math.min(pv.lf, N1)), l = Math.max(f, Math.min(pv.lt || pv.lf, N1)); r.noorRev.lessons = [...new Set((r.noorRev.lessons || []).concat([pv.lesson]))]; r.noorRev.ln = r.noorRev.ln || {}; r.noorRev.ln[pv.lesson] = [f, l]; if (g) r.noorRev.grade = g; return { ok: true, msg: noorRevText({ lessons: [pv.lesson], ln: r.noorRev.ln }) + (g ? ' — ' + gradeLabel(g) : '') }; }
 const ls = nums.filter(x => x >= 1 && x <= NOORANIA.length); if (ls.length) r.noorRev.lessons = [...new Set((r.noorRev.lessons || []).concat(ls))]; if (g) r.noorRev.grade = g; return ls.length || g ? { ok: true, msg: (ls.length ? 'الدروس: ' + ls.join('، ') : '') + (g ? ' — ' + gradeLabel(g) : '') } : { ok: false, msg: 'قل أرقام الدروس' }; }
    if (k === 'zad' || k === 'zadRev') {
      const all = zadCurriculum().flatMap(c => c.items.map(it => ({ cat: c.id, item: it })));
      const found = all.filter(x => { const w = VN(x.item); return w.length > 2 && (n.includes(w) || vScore(n, x.item) >= 0.75); });
      if (k === 'zad') found.forEach(x => { const z = r.zad.find(z => z.cat === x.cat && z.item === x.item); if (z) { if (g) z.grade = g; } else r.zad.push({ cat: x.cat, item: x.item, grade: g || 0 }); });
      else { r.zadRev = r.zadRev || { items: [] }; r.zadRev.items = [...new Set((r.zadRev.items || []).concat(found.map(x => x.cat + '|' + x.item)))]; if (g) r.zadRev.grade = g; }
      if (!found.length && g && k === 'zad' && r.zad.length) r.zad[r.zad.length - 1].grade = g;
      return found.length || g ? { ok: true, msg: found.map(x => x.item).join('، ') + (g ? ' — ' + gradeLabel(g) : '') } : { ok: false, msg: 'لم أجد البند — قل اسمه كما في القائمة' };
    }
    if (k.startsWith('cur:') || k.startsWith('crev:')) {
      const cid = k.split(':')[1]; const c = curById(cid); if (!c) return { ok: false };
      if (k.startsWith('crev:')) { r.curRev[cid] = r.curRev[cid] || { lessons: [] }; const ls = nums.filter(x => x >= 1 && x <= c.lessons.length); r.curRev[cid].lessons = [...new Set((r.curRev[cid].lessons || []).concat(ls))]; if (g) r.curRev[cid].grade = g; return { ok: !!(ls.length || g), msg: 'مراجعة ' + c.name + (ls.length ? ': ' + ls.join('، ') : '') }; }
      let les = 0; const mm = AR_NUM.convert(txt).match(/(درس|الدرس|رقم)\s*(\d+)/); if (mm) les = +mm[2];
      if (!les) { const b = vBest(txt.replace(/^.*?(درس|الدرس)/, ''), c.lessons.map((l, i) => ({ l, i })), x => x.l.t); if (b) les = b.i + 1; }
      if (!les && nums.length === 1 && nums[0] <= c.lessons.length) les = nums[0];
      const x = r.cur[cid] = r.cur[cid] || {};
      if (les && les <= c.lessons.length) { if (x.lesson !== les) { x.lesson = les; x.items = []; x.errs = []; } }
      if (x.lesson && /الكل|كله|جميع|كامل|اتقن/.test(n)) { x.items = c.lessons[x.lesson - 1].items.map((_, i) => i); x.errs = []; }
      if (g) x.grade = g;
      return les || g ? { ok: true, msg: (x.lesson ? (c.lessons[x.lesson - 1] || {}).t : '') + (g ? ' — ' + gradeLabel(g) : '') } : { ok: false, msg: 'قل رقم الدرس أو اسمه' };
    }
    if (k === 'note') { const tx = txt.trim(); r.note = (r.note ? r.note.trim() + ' ' : '') + tx; return { ok: true, msg: 'أضيفت للملاحظات' }; }
    return { ok: false };
  }
  function voiceAll(txt) {
    const parts = splitDailySpeech(txt, subj); const msgs = []; let ok = false;
    parts.forEach(p => {
      if (p.k === 'head') { const a = parseAttSpeech(p.text); if (a) { r.att = a; ok = true; msgs.push(ATT[a][0]); } if (subj.includes('quran') && parseQuranSpeech(p.text)) { const x = voiceApply('hifz', p.text); if (x.ok) { ok = true; msgs.push('حفظ: ' + x.msg); } } return; }
      if (p.k === 'note') { voiceApply('note', p.raw || p.text); ok = true; msgs.push('ملاحظة'); return; }
      if (['hifz', 'review', 'far'].includes(p.k) && !subj.includes('quran')) return;
      const x = voiceApply(p.k, p.text); if (x.ok) { ok = true; msgs.push({ hifz: 'حفظ', review: 'مراجعة', far: 'بعيدة', noor: 'نورانية', noorRev: 'مراجعة النورانية', zad: 'زاد', zadRev: 'مراجعة الزاد' }[p.k] ? ({ hifz: 'حفظ', review: 'مراجعة', far: 'بعيدة', noor: 'نورانية', noorRev: 'مراجعة النورانية', zad: 'زاد', zadRev: 'مراجعة الزاد' }[p.k] + ': ' + x.msg) : x.msg); }
    });
    if (!ok) return { ok: false, msg: 'لم أفهم — مثال: «حاضر، حفظ سورة النبأ من ١ إلى ١٠ ممتاز، مراجعة سورة عبس جيد جداً، ملاحظة أحسنت»' };
    return { ok: true, msg: msgs.join(' • ') };
  }
  m.el._voiceApply = raw => { const res = voiceAll(raw); drawBody(); syncAtt(); const v = $('#vline', body); v.hidden = false; v.innerHTML = (res.ok ? '✔️ ' : '⚠️ ') + esc(raw) + ' <span class="muted">← ' + esc(res.msg || '') + '</span>'; if (res.ok) return; };
  function updTotal(k) { const el = $(`[data-segtot="${k}"]`, eb); if (el) { const n = segs(r[k]).length; el.innerHTML = n > 1 ? `<span class="pages-badge">المجموع: ${num(segPages(r[k]))} وجه</span> <span class="small muted">${esc(segText(r[k]))}</span>` : ''; } }
  function drawExtras(k) {
    const host = $(`[data-extra="${k}"]`, eb); if (!host) return; host.innerHTML = '';
    r[k].extra = r[k].extra || [];
    r[k].extra.forEach((seg, i) => {
      const box = document.createElement('div'); box.className = 'seg-box';
      box.innerHTML = `<div class="row small" style="margin-bottom:4px"><b>➕ مقطع ${i + 2}</b><span style="flex:1"></span><button type="button" class="btn sm ghost" data-rmseg="${i}">✕ حذف المقطع</button></div>`;
      box.appendChild(rangePicker(seg, rr => { Object.assign(seg, rr); drawAyahs(k); updTotal(k); }));
      $('[data-rmseg]', box).onclick = () => { r[k].extra.splice(i, 1); drawExtras(k); drawAyahs(k); updTotal(k); };
      host.appendChild(box);
    });
    const add = document.createElement('div'); add.className = 'row'; add.style.margin = '6px 0';
    add.innerHTML = `<button type="button" class="btn sm light">➕ إضافة سورة / مقطع آخر</button><span data-segtot="${k}"></span>`;
    $('button', add).onclick = () => { r[k].extra.push({}); drawExtras(k); };
    host.appendChild(add); updTotal(k);
  }
  function drawAyahs(k) {
    const host = $(`[data-ab="${k}"]`, eb); if (!host) return;
    const errs = r.errors.filter(e => e.sub === k);
    host.innerHTML = segAyahBoxes(r[k], errs);
    $$('.ayah-box', host).forEach(box => box.onclick = e => { const w = e.target.closest('.w'); if (!w) return; const s1 = +w.dataset.s, a1 = +w.dataset.a, wi = +w.dataset.w; const ex = r.errors.find(x => x.sub === k && x.s == s1 && x.a == a1 && x.w == wi); if (ex) { if (!ex.fixed) ex.fixed = true; else r.errors = r.errors.filter(x => x !== ex); } else r.errors.push({ id: uid('e'), sub: k, s: s1, a: a1, w: wi, word: wordOf(s1, a1, wi), type: 'نسيان', note: '' }); drawAyahs(k); drawErrs(); });
  }
  function drawNoor() {
    const host = $('#nitems', eb); if (!host) return;
    const L = r.noor.lesson ? NOORANIA[r.noor.lesson - 1] : null;
    if (!L) { host.innerHTML = '<span class="small muted">اختر الدرس ثم السطور (مثل الآيات في القرآن)، أو اضغط على البنود التي درسها الطالب ✔️، وبدّل إلى «الأخطاء» لتحديد ما أخطأ فيه ✖️.</span>'; return; }
    if (!r.noor.items) { const a = Math.min(r.noor.from || 0, r.noor.to || 0), b = Math.max(r.noor.from || 0, r.noor.to || 0); r.noor.items = a ? Array.from({ length: b - a + 1 }, (_, k) => a + k) : []; }
    const items = new Set(r.noor.items); const errs = r.errors.filter(e => e.sub === 'noor' && e.lesson == r.noor.lesson && e.item != null);
    const mode = PICK.mode.noor || 'study';
    const only = r.noor.lf && !PICK.allLines; const a0 = L.l0 || 1; let n = 0;
    const rows = (L.lines || [L.items.length]).map((c, i) => { const ln = a0 + i; const cells = []; for (let k = 0; k < c; k++) { n++; const er = errs.some(e => e.item === n); cells.push(`<button type="button" data-n="${n}" class="${er ? 'err' : items.has(n) ? 'in' : ''}" title="البند ${n}">${esc(L.items[n - 1])}</button>`); }
      if (only && (ln < r.noor.lf || ln > (r.noor.lt || r.noor.lf))) return '';
      return `<div class="noor-line${(L.lines ? '' : ' nl-flat')}"><button type="button" class="ln-no" data-lnsel="${ln}" title="تحديد السطر ${ln} كاملاً">${ln}</button><div class="noor-items pk-${mode}">${cells.join('')}</div></div>`; }).join('');
    host.innerHTML = `<div class="row small" style="margin-bottom:6px;justify-content:space-between"><span class="chip gold">${esc(L.title)}</span>${r.noor.lf ? `<button type="button" class="btn sm ghost" data-allln>${only ? '📄 عرض كل السطور' : '🎯 السطور المختارة فقط'}</button>` : ''}</div>${pickBarHTML('noor', [...items].filter(x => !errs.some(e => e.item === x)).length, errs.length, L.items.length, mode)}
      <div class="noor-page">${rows}</div>`;
    host.onclick = e => {
      if (e.target.closest('[data-allln]')) { PICK.allLines = !PICK.allLines; return drawNoor(); }
      const lb = e.target.closest('[data-lnsel]'); if (lb) { const ln = +lb.dataset.lnsel; const its = noorLineItems(r.noor.lesson, ln, ln); pickSnap('noor'); const all = its.every(x => r.noor.items.includes(x));
        r.noor.items = all ? r.noor.items.filter(x => !its.includes(x)) : [...new Set(r.noor.items.concat(its))]; noorRange(); drawNoor(); return; }
      const b = e.target.closest('button[data-n]'); if (!b) return; const n = +b.dataset.n; pickSnap('noor');
      const ex = r.errors.find(x => x.sub === 'noor' && x.lesson == r.noor.lesson && x.item === n);
      if (mode === 'err') { if (ex) r.errors = r.errors.filter(x => x !== ex); else { r.errors.push({ id: uid('e'), sub: 'noor', lesson: r.noor.lesson, item: n, word: L.items[n - 1], type: 'خطأ في الحرف', note: '' }); if (!r.noor.items.includes(n)) r.noor.items.push(n); } }
      else if (ex) r.errors = r.errors.filter(x => x !== ex);
      else r.noor.items = r.noor.items.includes(n) ? r.noor.items.filter(v => v !== n) : r.noor.items.concat([n]);
      noorRange(); drawNoor(); drawErrs(); };
  }
  /* 🔁 مراجعة النورانية: لكل درس مختار سطوره (من … إلى …) وتظهر السطور كما في الكتاب */
  function drawRevLines() { const hh = $('#nrevlines', eb); if (!hh || !r.noorRev) return; const ln = r.noorRev.ln = r.noorRev.ln || {};
    Object.keys(ln).forEach(k => { if (!(r.noorRev.lessons || []).includes(+k)) delete ln[k]; });
    hh.innerHTML = (r.noorRev.lessons || []).slice().sort((a, b) => a - b).map(n => { const g = { lesson: n, lf: (ln[n] || [])[0], lt: (ln[n] || [])[1] }; const L = NOORANIA[n - 1]; if (!L) return '';
      return `<div class="nrev-l" style="margin-top:8px"><div class="small"><b>${esc(L.title)}</b></div>${noorLinesHTML(g, 'rv' + n)}${noorLinesPreview(n, g.lf, g.lt)}</div>`; }).join(''); }
  function noorRange() { const it = (r.noor.items || []).slice().sort((a, b) => a - b); r.noor.items = it; if (it.length) { r.noor.from = it[0]; r.noor.to = it[it.length - 1]; } else { delete r.noor.from; delete r.noor.to; } }
  /* لقطات للتراجع عن آخر تحديد (لكل مادة على حدة) */
  function pickSnap(key) { const st = PICK.und[key] = PICK.und[key] || [];
    if (key === 'noor') st.push(JSON.stringify({ items: r.noor.items || [], errs: r.errors.filter(e => e.sub === 'noor' && e.lesson == r.noor.lesson) }));
    else { const x = r.cur[key.slice(4)] || {}; st.push(JSON.stringify({ items: x.items || [], errs: x.errs || [] })); }
    if (st.length > 40) st.shift(); }
  function pickAction(key, a) {
    if (a === 'study' || a === 'err') { PICK.mode[key] = a; return drawBody(); }
    if (a === 'undo') { const st = PICK.und[key] || []; const sp = st.pop(); if (!sp) return; const v = JSON.parse(sp);
      if (key === 'noor') { r.noor.items = v.items; r.errors = r.errors.filter(e => !(e.sub === 'noor' && e.lesson == r.noor.lesson)).concat(v.errs); noorRange(); }
      else { const x = r.cur[key.slice(4)]; x.items = v.items; x.errs = v.errs; }
      return drawBody(); }
    pickSnap(key);
    if (key === 'noor') { const N = NOORANIA[r.noor.lesson - 1].items.length;
      if (a === 'all') r.noor.items = r.noor.lf ? noorLineItems(r.noor.lesson, r.noor.lf, r.noor.lt) : Array.from({ length: N }, (_, k) => k + 1);
      if (a === 'clr') { r.noor.items = []; r.errors = r.errors.filter(e => !(e.sub === 'noor' && e.lesson == r.noor.lesson)); }
      if (a === 'between') { const it = r.noor.items; const lo = Math.min(...it), hi = Math.max(...it); r.noor.items = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k); }
      noorRange();
    } else { const cid = key.slice(4); const x = r.cur[cid]; const N = curById(cid).lessons[x.lesson - 1].items.length; x.items = x.items || []; x.errs = x.errs || [];
      if (a === 'all') x.items = Array.from({ length: N }, (_, k) => k).filter(k => !x.errs.includes(k));
      if (a === 'clr') { x.items = []; x.errs = []; }
      if (a === 'between') { const all = x.items.concat(x.errs); const lo = Math.min(...all), hi = Math.max(...all); x.items = Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).filter(k => !x.errs.includes(k)); }
    }
    drawBody();
  }
  function syncCurErrs() {
    r.errors = r.errors || [];
    Object.keys(r.cur || {}).forEach(cid => {
      const x = r.cur[cid], c = curById(cid); if (!c) return; const L = x && x.lesson ? c.lessons[x.lesson - 1] : null;
      r.errors = r.errors.filter(e => !(e.sub === cid && e.item != null && !(L && e.lesson == x.lesson && (x.errs || []).includes(e.item))));
      if (L) (x.errs || []).forEach(i => { if (!r.errors.some(e => e.sub === cid && e.lesson == x.lesson && e.item === i)) r.errors.push({ id: uid('e'), sub: cid, lesson: x.lesson, item: i, word: L.items[i], type: 'يحتاج تدريباً', note: '' }); });
    });
    r.errors = r.errors.filter(e => !(isCur(e.sub) && e.item != null && !(r.cur[e.sub] && r.cur[e.sub].lesson)));
  }
  const typesFor = sub => ['hifz', 'review', 'far'].includes(sub) ? ERR_TYPES : sub === 'noor' ? ['خطأ في الحرف', 'خطأ في الحركة', 'خطأ في المد', 'نسيان', 'تردد', 'تلقين'] : ['يحتاج تدريباً', 'نسيان', 'خطأ في النطق', 'خطأ في الكتابة', 'خطأ في الحفظ', 'تردد', 'تلقين'];
  const HINT = { hifz: 'اضغط على الكلمة الخاطئة في نص الآيات أعلاه، أو أضف الخطأ يدوياً.', review: 'اضغط على الكلمة الخاطئة في نص الآيات أعلاه، أو أضف الخطأ يدوياً.', far: 'اضغط على الكلمة الخاطئة في نص الآيات أعلاه، أو أضف الخطأ يدوياً.', noor: 'اضغط مرتين على البند الخاطئ (أو فعّل وضع تحديد الأخطاء)، أو أضف الخطأ يدوياً.' };
  function drawErrs() {
    $$('[data-eb]', eb).forEach(host => {
      const sub = host.dataset.eb; const list = r.errors.map((e, i) => [e, i]).filter(([e]) => e.sub === sub);
      const T = typesFor(sub);
      host.innerHTML = `<div class="sub-errs-ed"><div class="row small" style="margin-bottom:4px"><b style="color:#b4232f">✏️ الأخطاء والتصويب${list.length ? ` (${list.filter(([e]) => !e.fixed).length}/${list.length})` : ''}</b><span style="flex:1"></span><button type="button" class="btn sm light" data-eadd="${sub}">➕ إضافة خطأ</button></div>
        ${list.length ? `<div class="err-list">${list.map(([e, i]) => `<div class="e ${e.fixed ? 'fixed' : ''}"><div style="flex:1"><div class="small"><b>${errPlace(e) || '—'}</b></div><div class="row" style="margin-top:4px"><select class="inp" data-et="${i}" style="width:auto;font-size:14px;padding:5px">${(T.includes(e.type) || !e.type ? T : [e.type].concat(T)).map(t => `<option ${e.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select><input class="inp grow" data-en="${i}" placeholder="التصويب / ملاحظة" value="${esc(e.note || '')}" style="font-size:15px;padding:6px"></div></div><label class="small row" style="white-space:nowrap"><input type="checkbox" data-ef="${i}" ${e.fixed ? 'checked' : ''}> صُوِّب</label><button type="button" class="btn sm ghost" data-ed="${i}">✕</button></div>`).join('')}</div>` : `<div class="small muted">${HINT[sub] || (isCur(sub) ? 'اضغط مرتين على البند الذي أخطأ فيه (أو فعّل وضع تحديد الأخطاء)، أو أضف الخطأ يدوياً.' : 'لا توجد أخطاء — أضف الخطأ يدوياً إن وُجد.')}</div>`}</div>`;
      host.oninput = e => { const t = e.target; if (t.dataset.et) r.errors[+t.dataset.et].type = t.value; if (t.dataset.en) r.errors[+t.dataset.en].note = t.value; };
      host.onchange = e => { const t = e.target; if (t.dataset.ef) { r.errors[+t.dataset.ef].fixed = t.checked; redrawErrs(); } };
      host.onclick = e => {
        const d = e.target.closest('[data-ed]'); if (d) { const er = r.errors[+d.dataset.ed]; if (isCur(er.sub) && er.item != null && r.cur[er.sub]) r.cur[er.sub].errs = (r.cur[er.sub].errs || []).filter(v => v !== er.item); r.errors.splice(+d.dataset.ed, 1); if (isCur(er.sub)) drawBody(); else redrawErrs(); return; }
        const ad = e.target.closest('[data-eadd]'); if (ad) addErrorManual(ad.dataset.eadd);
      };
    });
  }
  function redrawErrs() { drawErrs(); ['hifz', 'review', 'far'].forEach(drawAyahs); drawNoor(); }
  function addErrorManual(k) {
    let pick = '';
    if (['hifz', 'review', 'far'].includes(k) && hasSeg(r[k])) { const set = segAyahs(r[k]); pick = `<div class="field"><label>الآية</label><select class="inp" id="xa">${set.map(kk => { const [ss, aa] = Q.absToSA(kk); return `<option value="${ss}|${aa}">${Q.names[ss - 1]} ${aa}</option>`; }).join('')}</select></div>`; }
    else if (k === 'noor' && r.noor && r.noor.lesson) { const segsN = noorSegs(r.noor); pick = `<div class="field"><label>البند</label><select class="inp" id="xi"><option value="">— عام —</option>${segsN.map(g => { const N = NOORANIA[g.lesson - 1]; return N.items.map((it, j) => `<option value="${g.lesson}|${j + 1}">د${g.lesson}: ${esc(it)}</option>`).join(''); }).join('')}</select></div>`; }
    else if (k === 'zad' && (r.zad || []).length) pick = `<div class="field"><label>البند</label><select class="inp" id="xz">${r.zad.map(z => `<option>${esc(z.item)}</option>`).join('')}</select></div>`;
    else if (isCur(k) && r.cur[k] && r.cur[k].lesson) { const c = curById(k); const ls = curSegs(r.cur[k]); pick = `<div class="field"><label>البند</label><select class="inp" id="xc"><option value="">— عام —</option>${ls.map(g => { const L = c.lessons[g.lesson - 1] || { items: [] }; return L.items.map((it, j) => `<option value="${g.lesson}|${j}">${esc(curShort(L.t))}: ${esc(it)}</option>`).join(''); }).join('')}</select></div>`; }
    const T = typesFor(k);
    const mm = modal({ title: '✏️ إضافة خطأ — ' + esc(errSubName(k)), body: `${pick}<div class="field"><label>نوع الخطأ</label><select class="inp" id="xt">${T.map(t => `<option>${t}</option>`).join('')}</select></div><div class="field"><label>الخطأ والتصويب</label><input class="inp" id="xn" placeholder="${['hifz', 'review', 'far'].includes(k) ? 'مثال: قرأ «الرحيم» بدل «الرحمن»' : 'مثال: نطق الحرف خطأ، والصواب…'}"></div>`, foot: '<button class="btn" data-ok>إضافة</button>' });
    $('[data-ok]', mm.el).onclick = () => {
      const e = { id: uid('e'), sub: k, type: $('#xt', mm.el).value, note: $('#xn', mm.el).value };
      const xa = $('#xa', mm.el); if (xa) { const [ss, aa] = xa.value.split('|').map(Number); e.s = ss; e.a = aa; }
      const xi = $('#xi', mm.el); if (k === 'noor') { e.lesson = r.noor.lesson; if (xi && xi.value) { const [l, n] = xi.value.split('|').map(Number); e.lesson = l; e.item = n; e.word = NOORANIA[l - 1].items[n - 1]; } }
      const xz = $('#xz', mm.el); if (xz) e.word = xz.value;
      const xc = $('#xc', mm.el); if (isCur(k) && r.cur[k]) { e.lesson = r.cur[k].lesson; if (xc && xc.value) { const [l, j] = xc.value.split('|').map(Number); e.lesson = l; e.word = curById(k).lessons[l - 1].items[j]; if (l == r.cur[k].lesson) { const x = r.cur[k]; x.errs = (x.errs || []).filter(v => v !== j).concat([j]); x.items = (x.items || []).filter(v => v !== j); e.item = j; } } }
      r.errors.push(e); mm.close(); if (isCur(k)) drawBody(); else redrawErrs();
    };
  }
  drawBody();
  // أحداث
  const allMic = $('[data-mic="all"]', body); if (allMic) allMic.onclick = () => { const vt = $('#vline', body); listen(allMic, (txt, fin) => { vt.hidden = false; vt.textContent = '🎤 ' + txt; if (fin) m.el._voiceApply(txt); }); };
  $('#eatt', body).onclick = e => { const b = e.target.closest('[data-att]'); if (!b) return; r.att = b.dataset.att; $$('#eatt button', body).forEach(x => x.classList.toggle('on', x === b)); drawBody(); };
  eb.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.nxl != null) { const e = r.noor.extra[+t.dataset.nxl]; e.lesson = +t.value || null; e.from = null; e.to = null; e.items = []; drawBody(); return; }
    if (t.dataset.nxf != null) { r.noor.extra[+t.dataset.nxf].from = +t.value; return; }
    if (t.dataset.nxt != null) { r.noor.extra[+t.dataset.nxt].to = +t.value; return; }
    if (t.dataset.cxl) { const [cid, i] = t.dataset.cxl.split('|'); const e = r.cur[cid].extra[+i]; e.lesson = +t.value || null; e.items = []; drawBody(); return; }
    if (t.dataset && t.dataset.nln && t.dataset.nln.startsWith('rv')) { const [key, w] = t.dataset.nln.split('|'); const n = +key.slice(2); const ln = r.noorRev.ln = r.noorRev.ln || {}; const cur = ln[n] || []; let f = cur[0] || null, l = cur[1] || null; const v = +t.value || null;
      if (w === 'f') { f = v; if (v && (!l || l < v)) l = v; } else { l = v; if (v && (!f || f > v)) f = v; } if (f) ln[n] = [f, l]; else delete ln[n]; drawRevLines(); return; }
    if (t.dataset && t.dataset.nln) { const [key, w] = t.dataset.nln.split('|'); const g = key === 'nl' ? r.noor : (r.noor.extra || [])[+key.slice(3)]; if (g) { const v = +t.value || null; if (w === 'f') { g.lf = v; if (v && (!g.lt || g.lt < v)) g.lt = v; } else { g.lt = v; if (v && (!g.lf || g.lf > v)) g.lf = v; } if (!g.lf) { delete g.lf; delete g.lt; } if (key === 'nl') { pickSnap('noor'); r.noor.items = (r.noor.items || []).filter(x => g.lf && noorLineItems(r.noor.lesson, g.lf, g.lt).includes(x)); PICK.allLines = false; noorRange(); } drawBody(); } return; }
    if (t.id === 'nles') { r.noor = { lesson: +t.value || null, grade: r.noor.grade, extra: r.noor.extra }; if (!r.noor.extra) delete r.noor.extra; drawBody(); }
    if (t.dataset.cles) { r.cur[t.dataset.cles] = { lesson: +t.value || null, items: [], errs: [], grade: (r.cur[t.dataset.cles] || {}).grade }; drawBody(); }
    if (t.dataset.zadd) { if (t.value && !r.zad.some(z => z.cat === t.dataset.zadd && z.item === t.value)) r.zad.push({ cat: t.dataset.zadd, item: t.value, grade: 0 }); drawBody(); }
  });
  eb.addEventListener('input', e => { if (e.target.id === 'enote') r.note = e.target.value; });
  eb.addEventListener('click', e => {
    const t = e.target;
    const sg = t.closest('[data-sug]');
    if (sg) {
      const k = sg.dataset.sug;
      if (k === 'hifz') { const lh = lastRec(s.id, date, 'hifz'); const sug = suggestNext(lastSeg(lh.hifz), s.direction || S.settings.directionDefault); if (sug) $('[data-rp="hifz"]', eb)._rp.set(sug); sg.remove(); }
      if (k === 'review') { const lr = lastRec(s.id, date, 'review'); $('[data-rp="review"]', eb)._rp.set({ s1: lr.review.s1, a1: lr.review.a1, s2: lr.review.s2, a2: lr.review.a2 }); sg.remove(); }
      if (k === 'far') { const lf = lastRec(s.id, date, 'far'); const nx = suggestNext(lastSeg(lf.far), s.direction || S.settings.directionDefault); if (nx) $('[data-rp="far"]', eb)._rp.set(nx); sg.remove(); }
      if (k === 'review-h') { const lh = lastRec(s.id, date, 'hifz'); $('[data-rp="review"]', eb)._rp.set({ s1: lh.hifz.s1, a1: lh.hifz.a1, s2: lh.hifz.s2, a2: lh.hifz.a2 }); sg.remove(); }
      if (k === 'noor') { const ln = lastRec(s.id, date, 'noor'); const L = NOORANIA[ln.noor.lesson - 1]; let les = ln.noor.lesson, fr = (Math.max(ln.noor.from || 0, ln.noor.to || 0)) + 1; if (fr > L.items.length) { les = Math.min(NOORANIA.length, les + 1); fr = 1; } const len = Math.max(5, Math.abs((ln.noor.to || 0) - (ln.noor.from || 0)) + 1); r.noor = { lesson: les, items: [], grade: 0 }; drawBody(); }
      return;
    }
    const mic = t.closest('[data-mic]');
    if (mic) {
      const k = mic.dataset.mic; const vt = $(`[data-vt="${k}"]`, eb) || $('#vline', body);
      listen(mic, (txt, fin) => {
        vt.hidden = false; vt.textContent = '🎤 ' + txt;
        if (!fin) return;
        const res = k === 'all' ? voiceAll(txt) : voiceApply(k, txt);
        drawBody(); syncAtt(); const v2 = $(`[data-vt="${k}"]`, eb) || $('#vline', body); v2.hidden = false; v2.innerHTML = (res.ok ? '✔️ ' : '⚠️ ') + esc(txt) + (res.msg ? ' <span class="muted">← ' + esc(res.msg) + '</span>' : ''); voiceBubble((res.ok ? '✔️ ' : '⚠️ ') + esc(res.msg || txt), 4500);
      });
      return;
    }
    const rb = t.closest('[data-rec]'); if (rb) { const sub = rb.dataset.rsub || ''; const NM = { hifz: 'حفظ', review: 'مراجعة', far: 'مراجعة بعيدة', noor: 'النورانية', zad: 'زاد الطفل' }; const rngs = { hifz: r.hifz, review: r.review, far: r.far }; let what = NM[sub] || (curById(sub) ? curById(sub).name : 'تسميع'); if (hasSeg(rngs[sub])) what += ' ' + segText(rngs[sub]); if (sub === 'noor' && r.noor && r.noor.lesson) what += ' — الدرس ' + r.noor.lesson; if (curById(sub) && r.cur[sub] && r.cur[sub].lesson) what += ' — ' + curShort(curById(sub).lessons[r.cur[sub].lesson - 1].t); recordMedia(rb.dataset.rec, s.name.split(' ')[0] + ': ' + what + ' (' + fmtDate(date, false) + ')').then(x => { if (x) { x.sub = sub; r.media.push(x); save('records', Object.assign({}, r)); drawBody(); } }); return; }
    const msh = t.closest('[data-mshare]'), mdl = t.closest('[data-mdel]'); if (msh || mdl) { if (msh) r.media[+msh.dataset.mshare].share = !r.media[+msh.dataset.mshare].share; else r.media.splice(+mdl.dataset.mdel, 1); drawBody(); return; }
    if (t.closest('[data-nxadd]')) { r.noor.extra = r.noor.extra || []; r.noor.extra.push({}); drawBody(); return; }
    const nxr = t.closest('[data-nxr]'); if (nxr) { r.noor.extra.splice(+nxr.dataset.nxr, 1); drawBody(); return; }
    const cxa = t.closest('[data-cxadd]'); if (cxa) { const x = r.cur[cxa.dataset.cxadd] = r.cur[cxa.dataset.cxadd] || {}; x.extra = x.extra || []; x.extra.push({ items: [] }); drawBody(); return; }
    const cxr = t.closest('[data-cxr]'); if (cxr) { const [cid, i] = cxr.dataset.cxr.split('|'); r.cur[cid].extra.splice(+i, 1); drawBody(); return; }
    const cxi = t.closest('[data-cxi]'); if (cxi) { const [cid, i, j] = cxi.dataset.cxi.split('|'); const e = r.cur[cid].extra[+i]; const jj = +j; e.items = e.items.includes(jj) ? e.items.filter(v => v !== jj) : e.items.concat([jj]); drawBody(); return; }
    const ms = t.closest('[data-msur]'); if (ms) { const [k, n] = ms.dataset.msur.split('|'); const sn = +n; $(`[data-rp="${k}"]`, eb)._rp.set({ s1: sn, a1: 1, s2: sn, a2: Q.count(sn) }); return; }
    const cs = t.closest('[data-csug]'); if (cs) { r.cur[cs.dataset.csug] = curSuggest(s.id, date, cs.dataset.csug); drawBody(); return; }
    const pa = t.closest('[data-pa]'); if (pa) { pickAction(pa.dataset.pk, pa.dataset.pa); return; }
    const ci = t.closest('[data-citem]'); if (ci) { const [cid, i] = ci.dataset.citem.split('|'); const idx = +i; const x = r.cur[cid]; x.items = x.items || []; x.errs = x.errs || []; pickSnap('cur:' + cid);
      if ((PICK.mode['cur:' + cid] || 'study') === 'err') { if (x.errs.includes(idx)) x.errs = x.errs.filter(v => v !== idx); else { x.errs = x.errs.concat([idx]); x.items = x.items.filter(v => v !== idx); } }
      else if (x.errs.includes(idx)) x.errs = x.errs.filter(v => v !== idx);
      else x.items = x.items.includes(idx) ? x.items.filter(v => v !== idx) : x.items.concat([idx]);
      drawBody(); return; }
    const zd = t.closest('[data-zdel]'); if (zd) { const [cat, ...it] = zd.dataset.zdel.split('|'); r.zad = r.zad.filter(z => !(z.cat === cat && z.item === it.join('|'))); drawBody(); return; }
    const bh = t.closest('[data-b]'); if (bh) { r.behavior = r.behavior == +bh.dataset.b ? 0 : +bh.dataset.b; $$('#beh button', eb).forEach(b => b.style.color = (r.behavior || 0) >= +b.dataset.b ? '#e2b93b' : '#ddd'); return; }
    const qn = t.closest('[data-qn]'); if (qn) { r.note = (r.note ? r.note + ' — ' : '') + qn.dataset.qn; $('#enote', eb).value = r.note; return; }
    
  });
  const doSave = () => {
    syncCurErrs();
    ['hifz', 'review', 'far'].forEach(k => { const x = r[k]; if (!x) return; x.extra = (x.extra || []).filter(g => g && g.s1); x.extra.forEach(g => { g.s2 = g.s2 || g.s1; g.pages = +Q.pagesBetween(g.s1, g.a1, g.s2, g.a2).toFixed(3); }); if (!x.s1 && x.extra.length) { const f0 = x.extra.shift(); Object.assign(x, { s1: f0.s1, a1: f0.a1, s2: f0.s2, a2: f0.a2 }); } if (!x.extra.length) delete x.extra; if (hasSeg(x)) { x.s2 = x.s2 || x.s1; x.pages = +segPages(x).toFixed(3); } else delete r[k]; });
    if (r.noor) { r.noor.extra = (r.noor.extra || []).filter(e => e.lesson); if (!r.noor.lesson && r.noor.extra.length) Object.assign(r.noor, r.noor.extra.shift()); if (!r.noor.extra.length) delete r.noor.extra; }
    if (r.noor && !r.noor.lesson) delete r.noor; if (r.noor) delete r.noor._picked;
    if (r.noorRev && !(r.noorRev.lessons || []).length) delete r.noorRev;
    if (r.zadRev && !(r.zadRev.items || []).length) delete r.zadRev;
    Object.keys(r.curRev || {}).forEach(k => { if (!(r.curRev[k].lessons || []).length) delete r.curRev[k]; }); if (r.curRev && !Object.keys(r.curRev).length) delete r.curRev;
    Object.values(r.cur || {}).forEach(x => { if (x && x.extra) { x.extra = x.extra.filter(e => e.lesson); if (!x.lesson && x.extra.length) Object.assign(x, x.extra.shift()); if (!x.extra.length) delete x.extra; } });
    if (r.att === 'a' || r.att === 'e') { delete r.hifz; delete r.review; delete r.far; delete r.noor; delete r.noorRev; delete r.zadRev; delete r.curRev; r.zad = []; r.cur = {}; }
    Object.keys(r.cur || {}).forEach(k => { if (!r.cur[k] || !r.cur[k].lesson) delete r.cur[k]; });
    if (r.tnotes) { Object.keys(r.tnotes).forEach(k => { if (!String(r.tnotes[k] || '').trim()) delete r.tnotes[k]; }); if (!Object.keys(r.tnotes).length) delete r.tnotes; }
    if (opt) { opt.onSave(r); return; }
    save('records', r); toast('✔️ تم الحفظ');
  };
  /* البقاء في صفحة الطالب بعد الحفظ — يخرج المعلم بنفسه (وينبَّه إن كانت هناك تغييرات لم تُحفظ) */
  let snap = JSON.stringify(r), savedAny = false;
  const dirty = () => JSON.stringify(r) !== snap;
  const saveStay = () => { doSave(); snap = JSON.stringify(r); savedAny = true; drawBody(); syncAtt && syncAtt(); snap = JSON.stringify(r);
    const b = $('[data-save]', m.el); if (b) { b.textContent = '✔️ تم الحفظ'; clearTimeout(b._t); b._t = setTimeout(() => b.textContent = '💾 حفظ', 1600); } };
  const realClose = m.close.bind(m);
  document.body.classList.add('rec-open');
  const finish = () => { realClose(); if (!$('#modal-root #eb')) document.body.classList.remove('rec-open'); if (savedAny && !opt) render(); };
  m.close = async force => {
    if (force !== true && dirty()) {
      const ans = await new Promise(res => { const q = modal({ title: '⚠️ تغييرات لم تُحفظ', body: '<p style="font-size:18px">سجّلت بيانات لم تُحفظ بعد لهذا الطالب. ماذا تريد؟</p>', foot: '<button class="btn" data-a="save">💾 حفظ وخروج</button><button class="btn ghost" data-a="drop" style="color:var(--red)">خروج بدون حفظ</button><button class="btn light" data-a="back">↩️ رجوع للطالب</button>', onClose: () => res('back') });
        q.el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { const v = b.dataset.a; q.el.remove(); res(v); } }); });
      if (ans === 'back') return;
      if (ans === 'save') { doSave(); savedAny = true; }
    }
    finish();
  };
  $('[data-save]', m.el).onclick = () => saveStay();
  const nx = $('[data-next]', m.el); if (nx) nx.onclick = () => { doSave(); savedAny = true; m.close(true); if (opt) opt.openNext && opt.openNext(next); else recordEditor(next, date); };
  const sx = $('[data-saveexit]', m.el); if (sx) sx.onclick = () => { doSave(); savedAny = true; m.close(true); };
  if (isSwipe()) setTimeout(() => focusUI({ m, body, list, s, date, opt, dirty, doSave: () => { doSave(); savedAny = true; } }), 0);
  if (opt) { // وضع المتابعة الداخلية: يُحفظ في المتابعة الداخلية لا في سجل الطالب
    const dl2 = $('[data-del]', m.el); if (dl2) dl2.onclick = () => { opt.onDelete && opt.onDelete(); m.close(true); };
    return;
  }
  $('[data-log]', m.el).onclick = () => studentLog(s, { fromEditor: true, date, closeEditor: () => m.close() });
  $('[data-wa]', m.el).onclick = () => { saveStay(); waCompose(r.att === 'a' ? 'absent' : 'daily', [s], { date }); };
  const dl = $('[data-del]', m.el); if (dl) dl.onclick = async () => { if (await confirmBox('حذف تسجيل هذا اليوم للطالب؟')) { remove('records', r.id); savedAny = true; m.close(true); } };
}

/* ——— دروس إضافية للنورانية ——— */
/* 📏 سطور القاعدة النورانية: من السطر … إلى السطر … (مثل الآيات في القرآن) — مع بقاء تحديد الكلمات */
const NOOR_MAX_LINES = 60;
/* عدد سطور كل درس في كتاب القاعدة النورانية (بترتيب الدروس في التطبيق؛ الدرس الثامن قسمان: المد واللين ويشتركان في سطوره) */
/* سطور كل درس مأخوذة من بيانات الكتاب (data/noorania.js: lines = عدد خانات كل سطر، l0 = رقم أول سطر) */
const noorLineRange = lesson => { const L = NOORANIA[lesson - 1]; if (!L || !L.lines) return [1, NOOR_MAX_LINES]; const a = L.l0 || 1; return [a, a + L.lines.length - 1]; };
/* أرقام البنود (تبدأ من 1) الموجودة في السطور من lf إلى lt */
function noorLineItems(lesson, lf, lt) { const L = NOORANIA[lesson - 1]; if (!L || !L.lines || !lf) return []; const a = L.l0 || 1; const out = []; let n = 0;
  L.lines.forEach((c, i) => { const ln = a + i; for (let k = 0; k < c; k++) { n++; if (ln >= lf && ln <= (lt || lf)) out.push(n); } }); return out; }
function noorItemLine(lesson, n) { const L = NOORANIA[lesson - 1]; if (!L || !L.lines) return null; let c = 0; for (let i = 0; i < L.lines.length; i++) { c += L.lines[i]; if (n <= c) return (L.l0 || 1) + i; } return null; }
const noorLineCount = lesson => noorLineRange(lesson)[1];
/* نص السطور المختارة كما في الكتاب (للعرض فقط) */
function noorLinesPreview(lesson, lf, lt) { const L = NOORANIA[lesson - 1]; if (!L || !L.lines || !lf) return ''; const a = L.l0 || 1; let n = 0; const out = [];
  L.lines.forEach((c, i) => { const ln = a + i; const w = L.items.slice(n, n + c); n += c; if (ln >= lf && ln <= (lt || lf)) out.push(`<span class="pl"><b>${ln}</b>${w.map(esc).join(' &nbsp; ')}</span>`); });
  return out.length ? `<div class="noor-prev">${out.join('')}</div>` : ''; }
function noorLinesHTML(g, key) {
  const opts = sel => `<option value="">—</option>` + (() => { const [a, b] = noorLineRange(g.lesson); const lo = Math.min(a, g.lf || a), hi = Math.max(b, g.lt || 0); return Array.from({ length: hi - lo + 1 }, (_, k) => k + lo); })().map(n => `<option value="${n}" ${sel == n ? 'selected' : ''}>${n}</option>`).join('');
  return `<div class="noor-lines"><b>📏 السطور</b><span class="small muted">(${noorLineRange(g.lesson).join('–')})</span><span>من</span><select class="inp" data-nln="${key}|f" >${opts(g.lf)}</select><span>إلى</span><select class="inp" data-nln="${key}|t" >${opts(g.lt)}</select></div>`;
}
function noorLinesText(g) { return g && g.lf ? (g.lt && g.lt !== g.lf ? 'السطر ' + g.lf + '–' + g.lt : 'السطر ' + g.lf) : ''; }
function noorExtrasHTML(n) {
  const ex = (n && n.extra) || [];
  return `<div style="margin-top:6px">${ex.map((e, i) => { const L = e.lesson ? NOORANIA[e.lesson - 1] : null; return `<div class="seg-box"><div class="row small"><b>➕ درس ${i + 2}</b><span style="flex:1"></span><button type="button" class="btn sm ghost" data-nxr="${i}">✕ حذف</button></div>
    <select class="inp" data-nxl="${i}"><option value="">— اختر الدرس —</option>${NOORANIA.map((l, j) => `<option value="${j + 1}" ${e.lesson == j + 1 ? 'selected' : ''}>${esc(noorLabel(j + 1))}</option>`).join('')}</select>
    ${L ? noorLinesHTML(e, 'nxl' + i) + noorLinesPreview(e.lesson, e.lf, e.lt) : ''}
    ${L ? `<div class="row" style="margin-top:6px"><span class="small">من</span><select class="inp" data-nxf="${i}" style="width:auto;font-family:var(--quran)">${L.items.map((it, j) => `<option value="${j + 1}" ${e.from == j + 1 ? 'selected' : ''}>${j + 1}. ${esc(it)}</option>`).join('')}</select><span class="small">إلى</span><select class="inp" data-nxt="${i}" style="width:auto;font-family:var(--quran)">${L.items.map((it, j) => `<option value="${j + 1}" ${e.to == j + 1 ? 'selected' : ''}>${j + 1}. ${esc(it)}</option>`).join('')}</select></div>` : ''}</div>`; }).join('')}
    <button type="button" class="btn sm light" data-nxadd>➕ إضافة درس آخر</button></div>`;
}

/* ——— 📚 قائمة المواد في نافذة المتابعة: عرض مادة واحدة لتقصير الصفحة (لا يُحذف شيء) ——— */
const SUBJ_SECS = { quran: ['hifz', 'review', 'far'], noor: ['noor', 'noorRev'], zad: ['zad', 'zadRev'], note: ['note', 'media'] };
function subjBarOptions(subj) {
  const o = [['all', '📚 جميع المواد']];
  if (subj.includes('quran')) o.push(['quran', '📖 القرآن الكريم (الحفظ والمراجعة)']);
  if (subj.includes('noor')) o.push(['noor', '🔤 القاعدة النورانية']);
  if (subj.includes('zad')) o.push(['zad', '🌸 زاد الطفل المسلم']);
  subj.filter(isCur).forEach(cid => { const c = curById(cid); if (c) o.push([cid, c.icon + ' ' + c.name]); });
  o.push(['note', '📝 الملاحظات والسلوك']);
  return o;
}
function subjBarHTML(subj, c) {
  const o = subjBarOptions(subj); if (o.length <= 3) return '';
  let cur = 'all'; try { cur = localStorage.getItem('tz_dsubj_' + (c ? c.id : '')) || 'all'; } catch (e) {}
  if (!o.some(x => x[0] === cur)) cur = 'all';
  return `<div class="subj-bar"><button type="button" class="subj-mini" data-subjmini>📚 <b></b> <span class="small">▾ تغيير المادة</span></button><label>المادة:</label><select class="inp" id="rsubjsel">${o.map(([k, t]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <div class="subj-chips">${o.map(([k, t]) => `<button type="button" class="chip ${k === cur ? 'on' : ''}" data-ds="${k}" title="${esc(t.split(' ').slice(1).join(' '))}" aria-label="${esc(t.split(' ').slice(1).join(' '))}" data-tip="${esc(t.split(' ').slice(1).join(' '))}">${t.split(' ')[0]}</button>`).join('')}</div><style id="rsubj-css"></style></div>`;
}
function bindSubjBar(body, eb, subj, c) {
  const sel = $('#rsubjsel', body); if (!sel) return;
  const apply = k => {
    sel.value = k; $$('[data-ds]', body).forEach(b => b.classList.toggle('on', b.dataset.ds === k));
    try { localStorage.setItem('tz_dsubj_' + (c ? c.id : ''), k); } catch (e) {}
    const keep = k === 'all' ? null : (SUBJ_SECS[k] ? SUBJ_SECS[k].map(x => '#sec-' + x) : [`[data-cur="${k}"]`]);
    $('#rsubj-css', body).textContent = keep ? `#eb > .sec${keep.concat(['#sec-absent']).map(x => `:not(${x})`).join('')}{display:none}` : '';
    const first = keep && $(keep.join(','), eb); if (first && !isSwipe()) first.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const bar = sel.closest('.subj-bar'); const mb = $('[data-subjmini] b', bar); if (mb) mb.textContent = sel.options[sel.selectedIndex].text;
    if (isSwipe()) { bar.classList.add('mini'); eb._cur = null; setTimeout(() => { const f = visSecs(eb)[0]; if (f) { f.scrollIntoView({ inline: 'start', block: 'nearest' }); f.scrollTop = 0; } swipeStrip(body, eb, true); }, 30); }
  };
  const mini = $('[data-subjmini]', body); if (mini) mini.onclick = () => mini.closest('.subj-bar').classList.remove('mini');
  sel.onchange = () => apply(sel.value);
  $$('[data-ds]', body).forEach(b => b.onclick = () => { apply(b.dataset.ds); $$('[data-ds].tip', body).forEach(x => x.classList.remove('tip')); b.classList.add('tip'); clearTimeout(b._tt); b._tt = setTimeout(() => b.classList.remove('tip'), 1600); });
  setTimeout(() => apply(sel.value), 0);
}

/* ===================== 📱 الجوال: كل بند صفحة كاملة والتنقل بالتمرير الجانبي =====================
   الحفظ ← المراجعة القريبة ← البعيدة ← النورانية ← … ← الملاحظات، مع شريط عناوين أعلى الصفحات.
   لا يُحذف شيء: كل البنود موجودة، والصفحة الحالية تبقى كما هي بعد أي تعديل. */
const SWIPE_MQ = '(max-width: 760px), (pointer: coarse) and (max-width: 1400px), (hover: none) and (max-width: 1400px)'; // الجوال والتابلت
const isSwipe = () => window.matchMedia(SWIPE_MQ).matches;
const SEC_LBL = { hifz: '📖 الحفظ', review: '🔁 المراجعة القريبة', far: '🕰️ المراجعة البعيدة', noor: '🔤 النورانية', noorRev: '🔁 مراجعة النورانية', zad: '🌸 زاد الطفل', zadRev: '🔁 مراجعة الزاد', media: '🎙️ تسجيل عام', note: '📝 الملاحظات', absent: '📋 الحضور' };
const secKey = el => el.id ? el.id.replace(/^sec-/, '') : el.dataset.cur ? 'cur-' + el.dataset.cur : '';
const secLabel = el => { const k = secKey(el); if (SEC_LBL[k]) return SEC_LBL[k]; if (el.dataset.cur) { const c = curById(el.dataset.cur); return c ? c.icon + ' ' + c.name : '📚'; } return (($('.sec-h', el) || el).textContent || '').trim().slice(0, 16); };
const visSecs = eb => [...eb.children].filter(x => x.classList.contains('sec') && getComputedStyle(x).display !== 'none');
function setupSwipe(body, eb) {
  if (!isSwipe()) return;
  const strip = document.createElement('div'); strip.className = 'pg-strip'; eb.before(strip);
  requestAnimationFrame(() => { const bg = body.closest('.modal-bg'); if (!bg) return; bg.classList.add('rec-swipe');
    // ارتفاع ثابت بقدر الشاشة (لأجهزة لا تدعم وحدات dvh) حتى تظهر صفحات المواد دائماً
    const md = $('.modal', bg); const fit = () => { if (md && document.body.contains(md)) md.style.height = window.innerHeight + 'px'; }; fit();
    window.addEventListener('resize', fit); if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    swipeStrip(body, eb); });
  eb._tops = {};
  const curIdx = () => { const L = visSecs(eb); if (!L.length) return -1; const r0 = eb.getBoundingClientRect(); let best = 0, bd = 1e9; L.forEach((x, i) => { const d = Math.abs(x.getBoundingClientRect().left - r0.left); if (d < bd) { bd = d; best = i; } }); return best; };
  let t = null;
  eb.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { const L = visSecs(eb); const i = curIdx(); if (i >= 0) { eb._cur = secKey(L[i]); markStrip(body, eb, i); } }, 60); });
  eb.addEventListener('scroll', e => { if (e.target !== eb && e.target.classList && e.target.classList.contains('sec')) eb._tops[secKey(e.target)] = e.target.scrollTop; }, true);
  // بعد أي إعادة رسم: ارجع لنفس الصفحة ونفس الموضع فيها
  new MutationObserver(() => requestAnimationFrame(() => { swipeStrip(body, eb); const L = visSecs(eb); const el = L.find(x => secKey(x) === eb._cur); if (el) { el.scrollIntoView({ inline: 'start', block: 'nearest' }); el.scrollTop = eb._tops[eb._cur] || 0; } })).observe(eb, { childList: true });
}
function swipeStrip(body, eb, reset) {
  const strip = $('.pg-strip', body); if (!strip) return; const L = visSecs(eb);
  const sb = $('.subj-bar', body) ? '<button type="button" class="pg-subj" title="اختيار المادة">📚</button>' : '';
  if (L.length <= 1) { strip.innerHTML = sb; strip.style.display = sb ? '' : 'none'; strip.onclick = e => { if (e.target.closest('.pg-subj')) $('.subj-bar', body).classList.toggle('mini'); }; return; } strip.style.display = '';
  strip.innerHTML = `${sb}<button type="button" class="pg-nav" data-pgo="-1" title="السابق">▶</button><div class="pg-tabs">${L.map((x, i) => `<button type="button" data-pg="${i}">${esc(secLabel(x))}</button>`).join('')}</div><span class="pg-n"></span><button type="button" class="pg-nav" data-pgo="1" title="التالي">◀</button>`;
  const go = i => { const L2 = visSecs(eb); i = Math.max(0, Math.min(L2.length - 1, i)); L2[i].scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' }); eb._cur = secKey(L2[i]); markStrip(body, eb, i); };
  strip.onclick = e => { if (e.target.closest('.pg-subj')) return $('.subj-bar', body).classList.toggle('mini'); const b = e.target.closest('[data-pg],[data-pgo]'); if (!b) return; if (b.dataset.pg) go(+b.dataset.pg); else { const L2 = visSecs(eb); const i = Math.max(0, L2.findIndex(x => secKey(x) === eb._cur)); go(i + +b.dataset.pgo); } };
  const i = reset ? 0 : Math.max(0, L.findIndex(x => secKey(x) === eb._cur)); if (reset) eb._cur = secKey(L[0]); markStrip(body, eb, i);
}
function markStrip(body, eb, i) {
  const strip = $('.pg-strip', body); if (!strip) return; const L = visSecs(eb);
  $$('[data-pg]', strip).forEach(b => b.classList.toggle('on', +b.dataset.pg === i));
  const on = $(`[data-pg="${i}"]`, strip); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  const n = $('.pg-n', strip); if (n) n.textContent = (i + 1) + '/' + L.length;
}

/* ——— وضع التركيز على الجوال والتابلت: رأس من سطر واحد، الحضور والإدخال الصوتي في صف واحد،
   زر المواد داخل شريط الصفحات، وأزرار الحفظ في صف واحد — لتبقى صفحة المادة بأكبر مساحة ——— */
function recFocus(bg, body) {
  const att = $('#eatt', body), mic = $('[data-mic="all"]', body);
  if (att && mic) { mic.classList.add('mic-all-ic'); mic.innerHTML = '🎤'; mic.title = 'إدخال صوتي لكل المواد'; att.appendChild(mic); att.closest('.sec').classList.add('att-row'); }
  const strip = $('.pg-strip', body), bar = $('.subj-bar', body);
  if (strip && bar) swipeStrip(body, $('#eb', body));
  const lbl = { save: '💾 حفظ', next: '◀ التالي', saveexit: '✔️ خروج', wa: '💬', del: '🗑️' };
  Object.keys(lbl).forEach(k => { const x = $(`.modal-f [data-${k}]`, bg); if (x) { x.title = x.textContent.trim(); x.textContent = lbl[k]; x.classList.add('f-' + k); } });
  const f = $('.modal-f', bg); if (f) f.classList.add('rec-foot');
}

/* ===================== ✨ واجهة التسجيل المركّزة (الجوال والتابلت) =====================
   ☰ قائمة الطلاب جانبية تختفي بعد الاختيار · اسم الطالب في الأعلى · الحضور قائمة منسدلة
   · كل ما سوى ذلك في قائمة ⋯ · أسفل الشاشة: حفظ والتالي فقط. */
function focusUI(o) {
  const { m, body, list, s, date, opt } = o; const bg = m.el; if (!bg.classList.contains('rec-swipe')) bg.classList.add('rec-swipe');
  bg.classList.add('fx');
  const head = $('.modal-h', bg), h3 = $('h3', head);
  // ☰ الطلاب
  const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'fx-hb'; sb.innerHTML = '☰'; sb.title = 'الطلاب'; head.prepend(sb);
  const more = document.createElement('button'); more.type = 'button'; more.className = 'fx-hb'; more.innerHTML = '⋯'; more.title = 'المزيد'; const x = $('[data-close]', head); head.insertBefore(more, x);
  h3.classList.add('fx-name'); h3.title = 'تغيير الطالب';
  const dr = document.createElement('div'); dr.className = 'stu-drawer'; dr.innerHTML = `<div class="sd-panel"><div class="sd-h"><b>👦 الطلاب</b><span class="small muted">${list.length}</span><button type="button" class="fx-hb" data-sdx>✕</button></div><input class="inp sd-q" placeholder="🔎 بحث…"><div class="sd-list"></div></div>`;
  bg.appendChild(dr);
  const stat = st => { if (opt) return ''; const rr = getRec(st.id, date); if (!rr) return '<span class="sd-st">○</span>'; return rr.att === 'a' ? '<span class="sd-st a">غ</span>' : rr.att === 'e' ? '<span class="sd-st e">م</span>' : '<span class="sd-st ok">✓</span>'; };
  const drawList = q => { $('.sd-list', dr).innerHTML = list.filter(st => !q || VN(st.name).includes(VN(q))).map(st => `<button type="button" class="sd-it ${st.id === s.id ? 'on' : ''}" data-sid="${st.id}">${stat(st)}<span>${esc(st.name)}</span>${opt ? '' : subjBadges(getRec(st.id, date), classSubjects(classOf(st)))}</button>`).join('') + (opt ? '' : offListHTML(s.classId, date)); };
  drawList('');
  const openDr = () => { dr.classList.add('open'); const on = $('.sd-it.on', dr); if (on) on.scrollIntoView({ block: 'center' }); };
  sb.onclick = openDr; h3.onclick = openDr;
  $('.sd-q', dr).oninput = e => drawList(e.target.value);
  dr.onclick = e => { if (e.target === dr || e.target.closest('[data-sdx]')) return dr.classList.remove('open');
    const lt = e.target.closest('[data-late]'); if (lt) { dr.classList.remove('open'); if (o.dirty()) o.doSave(); const st = markLate(lt.dataset.late, date); m.close(true); recordEditor(st, date); return; }
    const it = e.target.closest('[data-sid]'); if (!it) return; dr.classList.remove('open'); if (it.dataset.sid === s.id) return;
    const st = list.find(z => z.id === it.dataset.sid); if (o.dirty()) o.doSave(); m.close(true);
    if (opt) opt.openNext && opt.openNext(st); else recordEditor(st, date); };
  // الحضور: قائمة منسدلة
  const att = $('#eatt', body); const row = att && att.closest('.sec');
  if (att && row) { row.classList.add('att-row', 'fx-att');
    const sum = document.createElement('button'); sum.type = 'button'; sum.className = 'att-sum'; row.prepend(sum);
    const ATTL = { p: '✅ حاضر', a: '❌ غائب', l: '⏰ متأخر', e: 'ℹ️ مستأذن' };
    const upd = () => { const on = $('button.on', att); sum.innerHTML = `${ATTL[on ? on.dataset.att : 'p'] || 'الحضور'} <span class="muted">▾</span>`; };
    upd(); sum.onclick = () => row.classList.toggle('open');
    att.addEventListener('click', e => { if (e.target.closest('[data-att]')) setTimeout(() => { row.classList.remove('open'); upd(); }, 30); });
    const mic = $('[data-mic="all"]', body); if (mic) mic.classList.add('fx-hide'); }
  // ⋯ المزيد: كل الأزرار الأخرى
  const acts = [['🎤', 'إدخال صوتي لكل المواد', () => { const b = $('[data-mic="all"]', body); b && b.click(); }],
    ['📚', 'اختيار المادة', () => { const b = $('.subj-bar', body); if (b) b.classList.remove('mini'); }],
    ['🎙️', 'تسجيل صوتي لهذه الصفحة', () => recCur('audio')], ['🎥', 'تسجيل فيديو لهذه الصفحة', () => recCur('video')],
    ['📒', 'سجل الطالب (يوم · أسبوع · شهر)', () => { const b = $('.modal-f [data-log]', bg); b && b.click(); }],
    ['✔️', 'حفظ وخروج', () => { const b = $('.modal-f [data-saveexit]', bg); b && b.click(); }],
    ...(opt ? [] : [['💬', 'إرسال تقرير اليوم لولي الأمر', () => { const b = $('.modal-f [data-wa]', bg); b && b.click(); }]]),
    ...($('.modal-f [data-del]', bg) ? [['🗑️', 'حذف تسجيل اليوم', () => $('.modal-f [data-del]', bg).click()]] : [])];
  const recCur = kind => { const eb = $('#eb', body); const L = visSecs(eb); const cur = L.find(z => secKey(z) === eb._cur) || L[0]; const b = cur && $(`[data-rec="${kind}"]`, cur); if (b) b.click(); else toast('لا يوجد تسجيل لهذه الصفحة — استخدم «تسجيل عام» في صفحة التسجيل'); };
  more.onclick = () => { const mm = modal({ title: 'المزيد', body: `<div class="fx-acts">${acts.map((a, i) => `<button type="button" class="fx-act" data-i="${i}"><span>${a[0]}</span>${a[1]}</button>`).join('')}</div>`, foot: false });
    mm.el.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; mm.close(); acts[+b.dataset.i][2](); }); };
  // أسفل الشاشة: حفظ والتالي فقط
  $$('.modal-f [data-saveexit], .modal-f [data-wa], .modal-f [data-del], .modal-f [data-log]', bg).forEach(b => b.classList.add('fx-hide'));
  const sv = $('.modal-f [data-save]', bg); if (sv) sv.textContent = '💾 حفظ';
  const nx = $('.modal-f [data-next]', bg); if (nx) nx.textContent = 'التالي ◀';
  $('.modal-f', bg).classList.add('rec-foot');
}

/* ——— قائمة الطلاب الجانبية لصفحة المتابعة اليومية ——— */
function dailyDrawer(classes) {
  $$('.stu-drawer.daily-dr').forEach(x => x.remove());
  const dr = document.createElement('div'); dr.className = 'stu-drawer daily-dr'; dr.style.position = 'fixed'; dr.style.zIndex = '90';
  const draw = q => {
    const all = studentsOfClass(DAY.cls); const list = all.filter(x => !isOff(x.id, DAY.date)); const offN = all.length - list.length;
    const st = x => { const rr = getRec(x.id, DAY.date); if (!rr) return '<span class="sd-st">○</span>'; return rr.att === 'a' ? '<span class="sd-st a">غ</span>' : rr.att === 'e' ? '<span class="sd-st e">م</span>' : '<span class="sd-st ok">✓</span>'; };
    const done = list.filter(x => getRec(x.id, DAY.date)).length;
    dr.innerHTML = `<div class="sd-panel"><div class="sd-h"><b>📖 المتابعة اليومية</b><button type="button" class="fx-hb" data-sdx>✕</button></div>
      <div class="sd-sub">${classes.length > 1 ? `<select class="inp" data-sdc>${classes.map(c => `<option value="${c.id}" ${c.id === DAY.cls ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>` : `<b>${esc((byId('classes', DAY.cls) || {}).name || '')}</b>`}
        <div class="small muted">${fmtDate(DAY.date)} · سُجّل ${done} من ${list.length} حاضر${offN ? ` · <span style="color:#c62828">غائب ${offN}</span>` : ''}</div></div>
      <input class="inp sd-q" placeholder="🔎 بحث…" value="${esc(q || '')}"><div class="sd-list">${list.filter(x => !q || VN(x.name).includes(VN(q))).map(x => `<button type="button" class="sd-it" data-sid="${x.id}">${st(x)}<span>${esc(x.name)}</span>${subjBadges(getRec(x.id, DAY.date), classSubjects(classOf(x)))}</button>`).join('') || '<div class="small muted" style="padding:12px">لا يوجد طلاب</div>'}${offListHTML(DAY.cls, DAY.date)}</div></div>`;
    const qi = $('.sd-q', dr); qi.oninput = e => { draw(e.target.value); const n = $('.sd-q', dr); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
    const cs = $('[data-sdc]', dr); if (cs) cs.onchange = e => { DAY.cls = e.target.value; render(); draw(''); };
  };
  draw('');
  document.body.appendChild(dr); requestAnimationFrame(() => dr.classList.add('open'));
  const close = () => { dr.classList.remove('open'); setTimeout(() => dr.remove(), 250); };
  dr.addEventListener('click', e => { if (e.target === dr || e.target.closest('[data-sdx]')) return close();
    const lt = e.target.closest('[data-late]'); if (lt) { close(); const st = markLate(lt.dataset.late, DAY.date); render(); recordEditor(st, DAY.date); return; }
    const it = e.target.closest('[data-sid]'); if (!it) return; close(); const st = byId('students', it.dataset.sid); if (st) recordEditor(st, DAY.date); });
}

/* ===================== ✔️ أداة تحديد ما درسه الطالب (النورانية والمناهج) =====================
   وضعان واضحان: «✔️ ما درسه» و«✖️ الأخطاء» — الضغط مرة يحدد والضغط مرة أخرى يلغي التحديد،
   مع: تحديد الكل، ما بينها (يملأ الفراغ بين أول وآخر بند)، مسح، و↶ تراجع عن آخر خطوة. */
const PICK = { mode: {}, und: {} };
function pickBarHTML(key, nIn, nErr, total, mode) {
  const und = (PICK.und[key] || []).length;
  return `<div class="pick-bar">
    <div class="pk-seg"><button type="button" class="${mode !== 'err' ? 'on' : ''}" data-pk="${key}" data-pa="study">✔️ ما درسه</button><button type="button" class="${mode === 'err' ? 'on err' : ''}" data-pk="${key}" data-pa="err">✖️ الأخطاء</button></div>
    <div class="pk-acts"><button type="button" data-pk="${key}" data-pa="all" title="تحديد كل البنود">الكل</button>${nIn + nErr >= 2 ? `<button type="button" data-pk="${key}" data-pa="between" title="تحديد ما بين أول بند وآخر بند">↔️ ما بينها</button>` : ''}<button type="button" data-pk="${key}" data-pa="clr" title="إلغاء كل التحديد" ${nIn + nErr ? '' : 'disabled'}>مسح</button><button type="button" data-pk="${key}" data-pa="undo" title="تراجع عن آخر خطوة" ${und ? '' : 'disabled'}>↶ تراجع</button></div>
    <div class="pk-count">✔️ ${nIn}${total ? ' من ' + total : ''}${nErr ? ` · <span style="color:#c62828">✖️ ${nErr}</span>` : ''}</div>
    <div class="pk-hint small muted">${mode === 'err' ? 'اضغط على البند الذي أخطأ فيه الطالب، واضغط مرة أخرى للإلغاء.' : 'اضغط على البند الذي درسه الطالب، واضغط مرة أخرى للإلغاء.'}</div></div>`;
}

/* ===================== 📋 أخذ الحضور ثم تسجيل الحاضرين فقط =====================
   الغائب والمستأذن لا يظهران في التسجيل، ويُكتب لهما «ما فاته اليوم» فيصل إلى صفحة ولي الأمر. */
function isOff(sid, date) { const r = getRec(sid, date); return !!(r && (r.att === 'a' || r.att === 'e')); }
function rollCall(cls, date) {
  const list = studentsOfClass(cls); const c = byId('classes', cls);
  const att = {}; list.forEach(s => { const r = getRec(s.id, date); att[s.id] = r && r.att ? r.att : ''; });
  const m = modal({ title: '📋 أخذ الحضور — ' + esc((c || {}).name || '') + ' <span class="small muted">' + fmtDate(date) + '</span>', wide: true, body: `<div class="small muted" style="margin-bottom:8px">اختر حالة كل طالب، أو اضغط «✅ الكل حاضر» ثم عدّل الغائب والمستأذن والمتأخر، ثم «حفظ وبدء التسجيل». الغائبون لن يظهروا في التسجيل.</div><div class="row" style="margin-bottom:6px"><button type="button" class="btn sm" data-rcall>✅ الكل حاضر</button><button type="button" class="btn sm ghost" data-rcclr>↺ مسح</button></div><div class="rc-sum"></div><div class="rc-list"></div>`,
    foot: `<button class="btn" data-rcsave>💾 حفظ وبدء التسجيل</button><button class="btn ghost" data-close>لاحقاً</button>` });
  const draw = () => {
    const n = k => list.filter(s => att[s.id] === k).length;
    $('.rc-sum', m.el).innerHTML = `${n('') ? `<span class="chip gray">لم يُحدَّد ${n('')}</span> ` : ''}<span class="chip green">حاضر ${n('p') + n('l')}</span> <span class="chip red">غائب ${n('a')}</span> <span class="chip blue">مستأذن ${n('e')}</span> <span class="chip gold">متأخر ${n('l')}</span>`;
    $('.rc-list', m.el).innerHTML = list.map((s, i) => `<div class="rc-row ${att[s.id] === 'a' ? 'a' : att[s.id] === 'e' ? 'e' : ''}" data-id="${s.id}"><span class="rc-n">${i + 1}</span><b class="rc-nm">${esc(s.name)}</b><div class="rc-b">${[['p', '✓ حاضر'], ['a', '✗ غائب'], ['e', 'مستأذن'], ['l', '⏰ متأخر']].map(([k, t]) => `<button type="button" data-k="${k}" class="${att[s.id] === k ? 'on k' + k : ''}">${t}</button>`).join('')}</div></div>`).join('');
  };
  draw();
  $('.rc-list', m.el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const id = b.closest('.rc-row').dataset.id; att[id] = att[id] === b.dataset.k ? '' : b.dataset.k; draw(); };
  $('[data-rcall]', m.el).onclick = () => { list.forEach(s => { if (!att[s.id]) att[s.id] = 'p'; }); draw(); };
  $('[data-rcclr]', m.el).onclick = () => { list.forEach(s => att[s.id] = ''); draw(); };
  $('[data-rcsave]', m.el).onclick = () => {
    list.forEach(s => { const ex0 = getRec(s.id, date); if (!att[s.id] && !ex0) return; const r = ex0 || newRec(s, date); if ((r.att || '') !== att[s.id]) { r.att = att[s.id]; save('records', r); } });
    m.close(); toast('✅ حُفظ الحضور — يظهر في التسجيل الحاضرون فقط'); DAY._dr = false; render();
  };
}
/* ما دُرس في الحلقة اليوم (من تسجيلات الحاضرين) — لاقتراح ملاحظة الغائب */
function classDayStudied(cls, date, sid) {
  const recs = studentsOfClass(cls).map(s => getRec(s.id, date)).filter(r => r && r.att !== 'a' && r.att !== 'e');
  const cnt = {}, order = [];
  recs.forEach(r => dailySummaryText(r).split('\n').forEach(l => { l = l.replace(/\s—\s[^—]*$/, '').trim(); if (!l || /^(⏰|✏️|📝)/.test(l) || !l.split(':').slice(1).join(':').trim()) return; const k = l.split(':')[0]; cnt[k] = cnt[k] || {}; if (!order.includes(k)) order.push(k); cnt[k][l] = (cnt[k][l] || 0) + 1; }));
  const L = order.map(k => Object.entries(cnt[k]).sort((a, b) => b[1] - a[1])[0][0]).filter(l => !/^📖|^🔁 المراجعة|^🕰️/.test(l));
  // القرآن فردي لكل طالب: نذكّر بآخر ما حفظه الطالب نفسه
  const lh = sid && lastRec(sid, date, 'hifz'); if (lh && recs.some(r => hasSeg(r.hifz))) L.unshift('📖 مراجعة آخر حفظ له: ' + segText(lh.hifz));
  return L;
}
function absentNotesDialog(cls, date, onlyId) {
  const offs = studentsOfClass(cls).filter(s => isOff(s.id, date) && (!onlyId || s.id === onlyId));
  if (!offs.length) return toast('لا يوجد غائبون في هذا اليوم');
  const sug = s => { const L = classDayStudied(cls, date, s.id); return L.length ? 'ما دُرس في الحلقة اليوم:\n' + L.map(x => '• ' + x).join('\n') + '\nنأمل مراجعته مع ابنكم في المنزل.' : ''; };
  const m = modal({ title: '📚 ما فات الغائبين اليوم — ' + fmtDate(date), wide: true, body: `<div class="small muted" style="margin-bottom:8px">يقترح التطبيق النص مما سجّلته للحاضرين اليوم — عدّله كما تريد. تظهر الملاحظة في صفحة ولي الأمر وفي رسالة إشعار الغياب.</div>
    ${offs.map(s => { const r = getRec(s.id, date) || {}; return `<div class="card" style="padding:10px;margin-bottom:8px"><div class="row" style="justify-content:space-between;align-items:center"><b>${esc(s.name)} <span class="chip ${r.att === 'e' ? 'blue' : 'red'}">${r.att === 'e' ? 'مستأذن' : 'غائب'}</span></b><button type="button" class="btn sm ghost" data-sug="${s.id}">✨ اقتراح مما دُرس اليوم</button></div>
      <textarea class="inp" rows="5" data-an="${s.id}" placeholder="ما فاته اليوم وما نأمل مراجعته في المنزل…">${esc(r.absNote || sug(s))}</textarea></div>`; }).join('')}`,
    foot: `<button class="btn" data-ansave>💾 حفظ الملاحظات</button><button class="btn light" data-anwa>💾 حفظ وإرسال لأولياء الأمور 💬</button><button class="btn ghost" data-close>إلغاء</button>` });
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-sug]'); if (!b) return; const s = byId('students', b.dataset.sug); $(`[data-an="${b.dataset.sug}"]`, m.el).value = sug(s) || ''; if (!sug(s)) toast('لم يُسجَّل شيء للحاضرين بعد'); });
  const doSave = () => { offs.forEach(s => { const r = getRec(s.id, date) || newRec(s, date); const v = $(`[data-an="${s.id}"]`, m.el).value.trim(); if ((r.absNote || '') !== v) { if (v) r.absNote = v; else delete r.absNote; save('records', r); } }); };
  $('[data-ansave]', m.el).onclick = () => { doSave(); m.close(); toast('✅ حُفظت ملاحظات الغائبين — تظهر في صفحة ولي الأمر'); render(); };
  $('[data-anwa]', m.el).onclick = () => { doSave(); m.close(); render(); waCompose('absent', offs.filter(s => (getRec(s.id, date) || {}).att === 'a'), { date }); };
}

/* الغائبون في القائمة الجانبية: «حضر متأخراً» يعيده للتسجيل */
function offListHTML(cls, date) { const offs = studentsOfClass(cls).filter(x => isOff(x.id, date)); if (!offs.length) return '';
  return `<div class="sd-off"><div class="small muted" style="margin:8px 4px 4px">🚫 الغائبون والمستأذنون (${offs.length})</div>${offs.map(x => `<div class="sd-offit"><span class="sd-st ${getRec(x.id, date).att === 'e' ? 'e' : 'a'}">${getRec(x.id, date).att === 'e' ? 'م' : 'غ'}</span><span style="flex:1">${esc(x.name)}</span><button type="button" class="btn sm light" data-late="${x.id}" title="سجّل حضوره متأخراً وافتح تسجيله">⏰ حضر</button></div>`).join('')}</div>`; }
function markLate(sid, date) { const st = byId('students', sid); const r = getRec(sid, date) || newRec(st, date); r.att = 'l'; save('records', r); toast('⏰ سُجّل حضور ' + st.name.split(' ')[0] + ' متأخراً'); return st; }
