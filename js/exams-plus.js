/* ===================== إضافات الاختبارات: نطاق الاختبار حسب متابعة الطالب، ورقة شخصية لكل طالب،
   اختيار الطالب المختبَر، إظهار الورقة لولي الأمر، قفل اختبارات الإدارة، تقرير الاختبارات السريع ===================== */
const SCOPE_MODES = [['pick', '📌 دروس / سور أختارها'], ['progress', '📈 من البداية إلى آخر ما درسه الطالب'], ['fromProgress', '📍 من موضع أحدده إلى آخر ما درسه الطالب'], ['range', '↔️ من … إلى … (أحدده)']];
const isProgScope = s => !!(s && s.scope && (['progress', 'fromProgress'].includes(s.scope.mode) || s.itemsMode || s.perStudent));
const isPersonal = ex => (ex.subjects || []).some(isProgScope);
/* الفصول التي يختبر طلابها: المدير والمشرف كل الفصول، ومعلم المتابعة الداخلية فصوله التي يتابعها، والمعلم فصوله */
function examClasses() { if (canAdmin()) return T('classes').slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar')); const m = myClasses().slice(); if (can('follower') && typeof intClasses === 'function') intClasses().forEach(c => { if (!m.some(x => x.id === c.id)) m.push(c); }); return m; }
function canEditExam(ex) { return canEditExams() && (canAdmin() || !(ex && ex.locked)); }

/* ما درسه الطالب من كتاب معيّن حسب سجل المتابعة اليومية */
function studiedKeys(sid, b, upto, from) {
  const keys = new Set();
  S.data.records.filter(r => r.studentId === sid && (!upto || r.date <= upto) && (!from || r.date >= from)).forEach(r => {
    if (b.kind === 'quran') ['hifz', 'review', 'far'].forEach(k => segs(r[k]).forEach(g => { const a = +g.s1, z = +(g.s2 || g.s1); for (let n = Math.min(a, z); n <= Math.max(a, z); n++) keys.add('s' + n); }));
    else if (b.id === 'noor') { noorSegs(r.noor).forEach(g => keys.add('n' + g.lesson)); ((r.noorRev || {}).lessons || []).forEach(n => keys.add('n' + n)); }
    else if (b.id === 'zad') (r.zad || []).forEach(z => keys.add(z.cat + '_' + z.item));
    else { const x = (r.cur || {})[b.id]; if (x && x.lesson) keys.add('l' + x.lesson); ((((r.curRev || {})[b.id]) || {}).lessons || []).forEach(n => keys.add('l' + n)); }
  });
  return keys;
}
/* الدروس المشمولة حسب نطاق المادة (ولطالب معيّن إن كان النطاق مرتبطاً بمتابعته) */
function scopeKeys(sub, b, sid, upto) { const R = scopeKeys0(sub, b, sid, upto); const X = ((sub.scope || {}).extra || []).filter(k => !R.includes(k)); return X.concat(R); }
function scopeKeys0(sub, b, sid, upto) {
  const L = bookLessons(b).map(l => l.key); const sc = sub.scope || {}; const ix = k => L.indexOf(k);
  if (!sc.mode || sc.mode === 'pick') return sub.lessons || [];
  if (sc.mode === 'range') { const a = Math.max(0, ix(sc.from)), z = ix(sc.to) < 0 ? L.length - 1 : ix(sc.to); return L.slice(Math.min(a, z), Math.max(a, z) + 1); }
  if (isProgScope(sub)) {
    const start = sc.mode === 'fromProgress' ? Math.max(0, ix(sc.from)) : 0;
    if (!sid) return L.slice(start);
    if (sc.recent) { const from = new Date(new Date(upto || todayISO()).getTime() - sc.recent * 864e5).toISOString().slice(0, 10); const rk = studiedKeys(sid, b, upto, from); return L.filter(k => rk.has(k)); }
    const st = studiedKeys(sid, b, upto); let last = -1; L.forEach((k, i) => { if (st.has(k)) last = i; });
    if (sub.itemsMode && sc.only) return L.filter((k, i) => i >= start && st.has(k)); // ما سُجّل في متابعته فقط
    return last < start ? [] : L.slice(start, last + 1);
  }
  return sub.lessons || [];
}
function lessonTitle(b, key) { const l = bookLessons(b).find(x => x.key === key); return l ? l.t : ''; }
function scopeLabel(b, keys) { if (!keys || !keys.length) return ''; const a = lessonTitle(b, keys[0]), z = lessonTitle(b, keys[keys.length - 1]); return keys.length === 1 ? a : 'من ' + a + ' إلى ' + z; }

/* ورقة اختبار خاصة بالطالب: تُولَّد مرة واحدة عند اختباره وتُحفظ مع نتيجته */
function personalExam(ex, st, r, noGen) {
  const hasOv = r && r.pq && Object.keys(r.pq).length; if ((!isPersonal(ex) && !hasOv) || !st) return ex;
  const o = JSON.parse(JSON.stringify(ex)); r.pq = r.pq || {}; o._changed = false; o._pers = true;
  o.subjects.forEach(s => {
    if (!isProgScope(s) && !(r.pq && r.pq[s.id])) return; const b = bookById(s.book); if (!b) return;
    if (!r.pq[s.id] && !noGen) {
      const keys = scopeKeys(s, b, st.id, ex.date);
      if (keys.length) { r.pq[s.id] = { lessons: keys, all: keys.slice(), questions: genSubQs(s, b, keys) }; o._changed = true; }
    }
    const p = r.pq[s.id];
    s.lessons = p ? p.lessons : []; s.questions = p ? p.questions : []; s.personal = true; if (s.itemsMode && !(p && p.questions.length)) s.itemsTotal = 0; if (s.genTotal != null && !(p && p.questions.length)) s.genTotal = 0; s.scopeText = p ? scopeLabel(b, p.lessons) : 'لا توجد متابعة مسجلة للطالب في هذه المادة';
  });
  examTotals(o); return o;
}

/* أسئلة مادة لطالب من دروس محددة (بنود أو أسئلة مولّدة) بنفس درجة المادة */
function genSubQs(s, b, keys) {
  if (s.itemsMode) {
    if (s.order === 'rand') keys = shuffle(keys);
    const each = r05((+s.itemsTotal || 0) / keys.length) || .5; const qs = keys.map(k => ({ id: uid('q'), type: 'item', mode: 'oral', text: lessonTitle(b, k), key: k, mark: each }));
    const diff = r05((+s.itemsTotal || 0) - each * qs.length); if (diff && qs.length) qs[qs.length - 1].mark = Math.max(.5, r05(qs[qs.length - 1].mark + diff));
    return qs;
  }
  const tot = s.genTotal != null ? +s.genTotal : s.total;
  const qs = genQuestions(Object.assign({}, s, { lessons: keys }));
  const tm = {}; (s.questions || []).forEach(q => { if (tm[q.type] == null) tm[q.type] = +q.mark; }); qs.forEach(q => { if (tm[q.type] != null) q.mark = tm[q.type]; });
  { const sm = qs.reduce((a, q) => a + (+q.mark || 0), 0); if (sm && tot && Math.abs(sm - tot) > .01) qs.forEach(q => q.mark = Math.max(.5, r05(q.mark * tot / sm))); }
  const sum = qs.reduce((a, q) => a + (+q.mark || 0), 0);
  if (qs.length && tot && Math.abs(sum - tot) > .01) { const q = qs[qs.length - 1]; q.mark = Math.max(.5, r05(q.mark + tot - sum)); }
  return qs;
}

/* تعديل أسئلة مادة دون البدء من جديد: تبقى الأسئلة ودرجاتها، يُحذف سؤال الدرس المحذوف فقط، ويُضاف للدروس الجديدة،
   ثم تُوزَّع درجة المادة على الأسئلة وتُعدَّل الدرجات المرصودة بالنسبة نفسها */
function qLessonKey(q, b, oldLessons) { if (q.key) return q.key; if (b.kind === 'quran' && q.s) return 's' + q.s; if (q._nl) return 'n' + q._nl; if (q._li != null && oldLessons && oldLessons[q._li]) return oldLessons[q._li]; return null; }
function mergeSubQs(sb, b, oldQs, oldLessons, newLessons, total, grades) {
  const ord = bookLessons(b).map(l => l.key); newLessons = ord.filter(k => newLessons.includes(k));
  const added = newLessons.filter(k => !(oldLessons || []).includes(k));
  let keep = (oldQs || []).filter(q => { const k = qLessonKey(q, b, oldLessons); return !k || newLessons.includes(k); }).map(q => Object.assign({}, q, { _om: q.mark }));
  let add = [];
  if (added.length) {
    if (sb.itemsMode) add = added.map(k => ({ id: uid('q'), type: 'item', mode: 'oral', text: lessonTitle(b, k), key: k, mark: 1 }));
    else { const n = Math.max(1, newLessons.length); const types = {}; Object.entries(sb.types || {}).forEach(([t, c]) => { if (!+c.count) return; types[t] = { count: t === 'full' && b.kind === 'quran' ? added.length : Math.max(1, Math.ceil(+c.count * added.length / n)), mark: +c.mark || 1 }; });
      const have = new Set(keep.map(qKey)); add = genQuestions(Object.assign({}, sb, { types, lessons: added, order: 'seq' })).filter(q => !have.has(qKey(q))).map(q => Object.assign(q, { _li: null })); }
  }
  const all = keep.concat(add); if (!all.length) return [];
  // ترتيب حسب الدروس
  if ((sb.order || 'seq') === 'seq') all.sort((a, c) => ord.indexOf(qLessonKey(a, b, oldLessons) || added[0] || '') - ord.indexOf(qLessonKey(c, b, oldLessons) || added[0] || ''));
  // توزيع درجة المادة: الأسئلة القائمة تحتفظ بأوزانها، والجديدة بمتوسطها
  const avg = keep.length ? keep.reduce((a, q) => a + (+q._om || 1), 0) / keep.length : 1; add.forEach(q => q._om = avg);
  const sum = all.reduce((a, q) => a + (+q._om || 1), 0); const T = +total || sum;
  all.forEach(q => { q.mark = Math.max(.25, Math.round((+q._om || 1) * T / sum * 4) / 4); });
  const diff = Math.round((T - all.reduce((a, q) => a + q.mark, 0)) * 4) / 4; if (diff) all[all.length - 1].mark = Math.max(.25, all[all.length - 1].mark + diff);
  if (grades) all.forEach(q => { if (grades[q.id] != null && grades[q.id] !== '' && q._om) grades[q.id] = Math.min(q.mark, Math.round(+grades[q.id] * q.mark / q._om * 4) / 4); });
  all.forEach(q => { q._li = newLessons.indexOf(qLessonKey(q, b, oldLessons)); if (q._li < 0) delete q._li; delete q._om; });
  return all;
}

/* واجهة اختيار نطاق المادة في منشئ الاختبار */
function scopeUI(s, b, host) {
  s.scope = s.scope || { mode: 'pick' };
  const opts = sel => b.groups.map(g => `${g.name ? `<optgroup label="${esc(g.name)}">` : ''}${g.lessons.map(l => `<option value="${l.key}" ${sel === l.key ? 'selected' : ''}>${esc(l.t)}${l.p ? ' (ص ' + l.p + ')' : ''}</option>`).join('')}${g.name ? '</optgroup>' : ''}`).join('');
  const draw = () => {
    const sc = s.scope; const L = bookLessons(b);
    if (sc.mode === 'fromProgress' && !sc.from) sc.from = L[0].key;
    if (sc.mode === 'range') { sc.from = sc.from || L[0].key; sc.to = sc.to || L[L.length - 1].key; }
    if (sc.mode !== 'pick') s.lessons = scopeKeys(s, b);
    host.innerHTML = `<select class="inp" data-scm>${SCOPE_MODES.map(([k, t]) => `<option value="${k}" ${sc.mode === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      ${sc.mode === 'fromProgress' || sc.mode === 'range' ? `<div class="row" style="margin-top:6px"><span class="small">من</span><select class="inp" data-scf style="flex:1">${opts(sc.from)}</select>${sc.mode === 'range' ? `<span class="small">إلى</span><select class="inp" data-sct style="flex:1">${opts(sc.to)}</select>` : '<span class="small">إلى آخر ما درسه</span>'}</div>` : ''}
      ${isProgScope(s) ? `<label class="row small" style="margin-top:6px;background:#fff8e6;border-radius:8px;padding:6px 8px"><input type="checkbox" data-scit ${s.itemsMode ? 'checked' : ''}> 📋 <b>ورقة بنود:</b> كل ما درسه الطالب بنداً بنداً ودرجة أمام كل بند — درجة المادة <input class="inp" type="number" data-scitt value="${s.itemsTotal != null ? s.itemsTotal : 50}" style="width:70px;padding:4px"></label>` : ''}
      ${isProgScope(s) ? '<div class="small" style="background:#eef7ff;border-radius:8px;padding:6px 8px;margin-top:6px">💡 يُربط بمتابعة كل طالب: عند اختباره تُولَّد له ورقة خاصة من دروسه حتى آخر ما سُجّل له، بنفس أنواع الأسئلة ودرجاتها. الأسئلة المولّدة هنا نموذج فقط.</div>' : ''}
      ${sc.mode === 'range' ? `<div class="small muted" style="margin-top:4px">${toAr(s.lessons.length)} ${b.kind === 'quran' ? 'سورة' : 'درساً'}</div>` : ''}<div data-scp style="margin-top:6px"></div>`;
    if (sc.mode === 'pick') $('[data-scp]', host).appendChild(multiDrop(b.groups.map(g => ({ name: g.name, items: g.lessons.map(l => ({ key: l.key, t: l.t + (l.p ? ' (ص ' + l.p + ')' : '') })) })), s.lessons, 'الدروس', k => s.lessons = k));
  };
  host.onchange = e => { const t = e.target; if (t.dataset.scm != null) { s.scope = { mode: t.value }; if (t.value === 'pick') s.lessons = []; if (!isProgScope(s)) s.itemsMode = false; } if (t.dataset.scf != null) s.scope.from = t.value; if (t.dataset.sct != null) s.scope.to = t.value; if (t.dataset.scit != null) { s.itemsMode = t.checked; if (s.itemsMode) { s.itemsTotal = s.itemsTotal != null ? s.itemsTotal : 50; s.questions = []; } } if (t.dataset.scitt != null) { s.itemsTotal = +t.value || 0; e.stopPropagation(); return; } if (t.dataset.scm != null || t.dataset.scf != null || t.dataset.sct != null || t.dataset.scit != null) { e.stopPropagation(); draw(); } };
  draw();
}

/* اختبار طالب: ورقته الخاصة، التصحيح، وإظهارها لولي الأمر */
function examineStudent(ex, st, r, persist) {
  const pex = personalExam(ex, st, r); if (pex._changed) persist(r);
  const hasQuran = pex.subjects.some(s => s.book === 'quran');
  const t = resTotals(pex, r);
  const m = modal({ title: '🎯 اختبار الطالب: ' + esc(st.name), wide: true, body: `
    <div class="row small" style="margin-bottom:8px"><span class="chip">${EXAM_KIND_ICON[ex.kind] || '📝'} ${esc(ex.title)}</span><span class="chip">${fmtDate(ex.date)}</span><span class="chip gold">من ${toAr(pex.total)}</span>${r.examiner ? `<span class="chip">المختبِر: ${esc(r.examiner)}</span>` : ''}${t.pct != null ? `<span class="chip" style="background:${gradeColor(t.pct)}22;color:${gradeColor(t.pct)}">الدرجة ${toAr(t.total)} — ${examGrade(t.pct)}</span>` : '<span class="chip gray">لم يُصحَّح بعد</span>'}</div>
    ${pex.subjects.map(s => `<div class="row small" style="padding:5px 0;border-bottom:1px dashed var(--line)"><b>${s.icon} ${esc(s.name)}</b><span class="muted" style="flex:1">${s.personal ? '📈 ' + esc(s.scopeText || '') : esc(scopeLabel(bookById(s.book) || { groups: [] }, s.lessons) || '')}</span><span>${toAr((s.questions || []).length)} سؤالاً — ${toAr(s.total)} درجة</span></div>`).join('')}
    <div class="row" style="margin-top:12px;flex-wrap:wrap;justify-content:center"><button class="btn light" data-x="paper">📄 ورقة الطالب</button><button class="btn light" data-x="ans">✅ نموذج إجابته</button><button class="btn" data-x="grade">📝 التصحيح ورصد الدرجة</button>${hasQuran ? '<button class="btn light" data-x="quran">📖 القرآن وأخطاؤه السابقة</button>' : ''}${isPersonal(ex) && canEditExam(ex) ? '<button class="btn sm ghost" data-x="regen">🔄 ورقة جديدة للطالب</button>' : ''}</div>
    <div class="toggle-row" style="margin-top:12px"><span>👪 إظهار ورقة الاختبار بدرجته لولي الأمر في صفحة الطالب</span><label class="switch"><input type="checkbox" id="xpp" ${r.paperParent ? 'checked' : ''}><span></span></label></div>`, foot: false });
  $('#xpp', m.el).onchange = e => { r.paperParent = e.target.checked; persist(r); toast(r.paperParent ? '✔️ ستظهر الورقة لولي الأمر' : 'أُخفيت الورقة عن ولي الأمر'); };
  m.body.onclick = async e => {
    const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
    const reopen = () => { persist(r); examineStudent(ex, st, r, persist); };
    if (x === 'paper' || x === 'ans') { const mm = modal({ title: (x === 'ans' ? '✅ نموذج إجابة ' : '📄 ورقة ') + esc(st.name), wide: true, body: `<div style="background:#fff;border-radius:12px;padding:10px">${examPaperHTML(pex, { answers: x === 'ans', student: st, res: x === 'paper' ? r : null })}</div>`, foot: exportBar(() => examPaperHTML(pex, { answers: x === 'ans', student: st, res: x === 'paper' ? r : null }), ex.title + ' - ' + st.name) }); return mm; }
    if (x === 'grade') { m.close(); detailGrade(pex, st, r, reopen); }
    if (x === 'quran') { m.close(); quranCheckDialog(pex, st, r, reopen); }
    if (x === 'regen' && await confirmBox('توليد ورقة جديدة لـ«' + st.name + '» حسب آخر متابعة له؟ ستُمسح درجات أسئلة الورقة الحالية.')) { delete r.pq; r.q = {}; m.close(); reopen(); }
  };
  return m;
}

/* ورقة الاختبار بدرجته في صفحة ولي الأمر */
function parentPaperHTML(ex, st, r) {
  if (!r || !r.paperParent || r.absent) return '';
  const pex = personalExam(ex, st, r, true);
  return `<details class="pexam" style="margin-top:8px"><summary><span style="font-size:22px">📄</span><b style="flex:1">ورقة الاختبار بالدرجات</b></summary><div style="background:#fff;border-radius:12px;padding:8px;overflow:auto">${examPaperHTML(pex, { student: st, res: r })}</div></details>`;
}

/* تقرير الاختبارات السريع للمعلم (بجانب جدول الأسبوع) */
function examsQuickReport(cid) {
  let kind = sessionStorage.getItem('qxk') || '';
  const all = () => T('exams').filter(e => (e.classIds || []).includes(cid)).sort((a, b) => a.date < b.date ? 1 : -1);
  let exId = '';
  const m = modal({ title: '📝 تقرير الاختبارات — ' + esc((byId('classes', cid) || {}).name || ''), wide: true, body: '<div id="qxr"></div>', foot: false });
  const draw = () => {
    const list = all().filter(e => !kind || e.kind === kind); if (!list.some(e => e.id === exId)) exId = (list[0] || {}).id || '';
    const ex = byId('exams', exId); if (ex) examTotals(ex);
    $('#qxr', m.el).innerHTML = `<div class="row" style="margin-bottom:10px;flex-wrap:wrap"><select class="inp" id="qxk" style="width:auto"><option value="">📋 كل الاختبارات</option>${Object.entries(EXAM_KINDS).map(([k, t]) => `<option value="${k}" ${kind === k ? 'selected' : ''}>${EXAM_KIND_ICON[k]} ${t}</option>`).join('')}</select>
      <select class="inp" id="qxe" style="flex:1;min-width:180px">${list.map(e => `<option value="${e.id}" ${e.id === exId ? 'selected' : ''}>${EXAM_KIND_ICON[e.kind] || ''} ${esc(e.title)} (${fmtDate(e.date, false)})</option>`).join('') || '<option value="">لا توجد اختبارات من هذا النوع</option>'}</select>
      ${ex ? `<a class="btn sm gold" href="#/exams/run/${ex.id}" id="qxg">🎯 اختبار الطلاب</a><a class="btn sm" href="#/exams/grade/${ex.id}" id="qxg2">📋 جدول الدرجات</a><button class="btn sm light" id="qxp">🖨️ طباعة</button>` : ''}</div>
      ${ex ? `<div class="report" id="qxs">${examClassSheet(ex, cid, examShowOpts())}</div>` : '<div class="card empty"><span class="e">📝</span>لا توجد اختبارات لهذا الفصل' + (kind ? ' من هذا النوع' : '') + '</div>'}`;
    $('#qxk', m.el).onchange = e => { kind = e.target.value; sessionStorage.setItem('qxk', kind); draw(); };
    $('#qxe', m.el).onchange = e => { exId = e.target.value; draw(); };
    const g = $('#qxg', m.el); if (g) g.onclick = () => { (XRUN[ex.id] = XRUN[ex.id] || {}).cls = cid; m.close(); }; const g2 = $('#qxg2', m.el); if (g2) g2.onclick = () => { GRADE_CLS = cid; m.close(); };
    const p = $('#qxp', m.el); if (p) p.onclick = () => openPrint(`<div class="report">${examClassSheet(ex, cid, examShowOpts())}</div>`, ex.title, true);
  };
  draw(); return m;
}

/* بدء اختبار الطلاب: اختبار سريع حسب ما درسه كل طالب، أو متابعة اختبار موجود */
function examStartDialog(existing) {
  const CL = examClasses(); const canNew = canEditExams() && CL.length;
  let cids = CL.filter(c => myClasses().some(m => m.id === c.id)).map(c => c.id); if (!cids.length && CL[0]) cids = [CL[0].id];
  const m = modal({ title: '🎯 اختبار الطلاب', wide: true, body: `${canNew ? `<div class="card" style="background:#f3faf8"><h3>➕ اختبار جديد حسب ما درسه كل طالب</h3><p class="small muted">تظهر أسماء الطلاب، وعند اختيار الطالب تظهر ورقته وفيها كل ما درسه في كل مادة بنداً بنداً، وتضع الدرجة أمام كل بند.</p>
      <div class="grid g3"><div class="field"><label>نوع الاختبار</label><select class="inp" id="qsk">${Object.entries(EXAM_KINDS).map(([k, t]) => `<option value="${k}" ${k === (EXAM_KINDS[sessionStorage.getItem('exk')] ? sessionStorage.getItem('exk') : 'monthly') ? 'selected' : ''}>${EXAM_KIND_ICON[k]} ${t}</option>`).join('')}</select></div>
      <div class="field"><label>التاريخ</label><input class="inp" type="date" id="qsd" value="${todayISO()}"></div>
      <div class="field"><label>درجة كل مادة</label><input class="inp" type="number" id="qst" value="100"></div></div>
      <div class="field"><label>الفصول</label><div class="row" id="qsc" style="flex-wrap:wrap">${CL.map(c => `<label class="chip"><input type="checkbox" value="${c.id}" ${cids.includes(c.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div></div>
      <div class="field"><label>المواد</label><div class="row" id="qsb" style="flex-wrap:wrap"></div></div>
      <div class="field"><label>نطاق الاختبار (ما يظهر في ورقة كل طالب)</label><div id="qsm" style="display:flex;flex-direction:column;gap:4px">${[['plan', '📈 من بداية الخطة (أول المنهج) إلى آخر ما درسه الطالب'], ['pick', '📌 دروس / سور أختارها لكل مادة'], ['only', '✅ ما درسه الطالب فقط (المسجل في متابعته)'], ['recent', '🗓️ ما درسه في الشهر الأخير فقط'], ['from', '📍 من موضع أحدده إلى آخر ما درسه الطالب'], ['range', '↔️ من … إلى … أحدده (لجميع الطلاب)']].map(([k, t], i) => `<label class="small"><input type="radio" name="qsm" value="${k}" ${i === 0 ? 'checked' : ''}> ${t}</label>`).join('')}</div><div id="qsft" style="margin-top:6px"></div></div>
      <div class="field"><label>ورقة الاختبار</label><div id="qsp" style="display:flex;flex-direction:column;gap:4px"><label class="small"><input type="radio" name="qsp" value="items" checked> 📋 بنود: كل درس / سورة بنداً والدرجة أمام كل بند</label><label class="small"><input type="radio" name="qsp" value="gen"> ⚡ أسئلة مولّدة من دروس الطالب (تسميع، أكمل الآية، اقرأ، ضع دائرة…) والدرجة أمام كل سؤال</label><label class="small"><input type="radio" name="qsp" value="inter"> 📱 <b>ورقة تفاعلية</b> يحلها الطالب بنفسه على الجوال أو التاب أو اللاب (من صفحته أو على جهاز المعلم) وتُصحَّح تلقائياً</label></div><div id="qsty" style="margin-top:6px"></div></div>
      <label class="row small" style="margin:4px 0 8px;background:#fff8e1;border-radius:8px;padding:6px 8px"><input type="checkbox" id="qsprep"> 🛠️ <b>تحضير مسبق:</b> تُجهَّز أوراق الطلاب الآن وتُراجَع وتُعدَّل، ويُفتح الاختبار للرصد في تاريخه</label>
      <div class="field"><label>ترتيب الأسئلة</label><div class="row" style="flex-wrap:wrap"><label class="small"><input type="radio" name="qso" value="seq" checked> 📑 بترتيب الدروس والسور (القرآن: الفاتحة ثم الناس فالفلق…)</label><label class="small"><input type="radio" name="qso" value="rand"> 🔀 عشوائي</label></div></div>
      <div style="text-align:center;margin-top:10px"><button class="btn gold" id="qsgo" style="font-size:17px">🎯 توليد الاختبار وبدء اختبار الطلاب</button></div></div>` : ''}
    ${existing.length ? `<div class="sec"><div class="sec-h">📝 أو تابع اختباراً موجوداً</div>${existing.map(x => `<a class="xr-st" style="text-decoration:none;color:inherit;margin-bottom:6px" href="#/exams/run/${x.id}"><span style="font-size:24px">${EXAM_KIND_ICON[x.kind] || '📝'}</span><span class="nm">${esc(x.title)}<br><small class="muted">${EXAM_KINDS[x.kind] || ''} · ${fmtDate(x.date)}</small></span><span class="chip">${(x.subjects || []).map(s => s.icon).join(' ')}</span></a>`).join('')}</div>` : canNew ? '' : '<div class="card empty">لا توجد اختبارات بعد</div>'}`, foot: '<a class="btn ghost" href="#/exams" data-home>🏠 صفحة الاختبارات الرئيسية</a>' });
  $('[data-home]', m.el).onclick = () => m.close();
  m.body.addEventListener('click', ev => { if (ev.target.closest('a.xr-st')) m.close(); });
  if (!canNew) return m;
  const mode = () => ($('[name="qsm"]:checked', m.el) || {}).value || 'plan';
  const FT = {};
  const paper = () => ($('[name="qsp"]:checked', m.el) || {}).value || 'items';
  const TY = {};
  const drawTY = () => { const box = $('#qsty', m.el); if (paper() === 'items') { box.innerHTML = ''; return; } const inter = paper() === 'inter';
    const books = $$('#qsb input:checked', m.el).map(i => bookById(i.value)).filter(Boolean);
    box.innerHTML = books.map(b => { const QT = (QTYPES[b.kind] || []).filter(x => !inter || x[2] !== 'oral'); const T0 = TY[(inter ? 'i_' : '') + b.id] = TY[(inter ? 'i_' : '') + b.id] || Object.fromEntries(QT.map(([t], i) => [t, i === 0 ? 3 : i === 1 ? 2 : 0])); return `<div class="card" style="padding:8px;margin:4px 0"><b>${b.icon} ${esc(b.name)}</b> <span class="small muted">— عدد الأسئلة من كل نوع</span><div class="row small" style="flex-wrap:wrap;margin-top:4px">${QT.map(([t, nm]) => `<label class="chip">${nm} <select data-ty="${(inter ? 'i_' : '') + b.id}|${t}" style="border:0;background:transparent;font:inherit">${Array.from({ length: 31 }, (_, i) => i).concat([35, 40, 50, 60, 80, 100], +T0[t] || 0).filter((v, i, a) => a.indexOf(v) === i).sort((x, y) => x - y).map(n => `<option ${+T0[t] === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`).join('')}</div></div>`; }).join(''); };
  $('#qsty', m.el).onchange = e => { const t = e.target.dataset.ty; if (t) { const [bid, ty] = t.split('|'); TY[bid][ty] = +e.target.value; } };
  $('#qsp', m.el).onchange = () => { drawTY(); updCount(); };
  const drawFT = () => { drawTY(); const md = mode(); const box = $('#qsft', m.el); if (md !== 'from' && md !== 'range' && md !== 'pick') { box.innerHTML = ''; return; }
    const books = $$('#qsb input:checked', m.el).map(i => bookById(i.value)).filter(Boolean);
    if (md === 'pick') { box.innerHTML = books.map(b => `<div class="row small" style="margin-bottom:4px;flex-wrap:wrap"><b style="min-width:120px">${b.icon} ${esc(b.name)}</b><div data-pk="${b.id}" style="flex:1;min-width:200px"></div></div>`).join('') || '<span class="small muted">اختر المواد</span>';
      books.forEach(b => { const f = FT[b.id] = FT[b.id] || {}; f.lessons = f.lessons || []; const h = $(`[data-pk="${b.id}"]`, box); h.appendChild(multiDrop(b.groups.map(g => ({ name: g.name, items: g.lessons.map(l => ({ key: l.key, t: l.t })) })), f.lessons, 'الدروس', k => { f.lessons = k; updCount(); })); if (b.id === 'quran') h.insertAdjacentHTML('beforeend', '<span class="chip gold" data-qcnt style="margin-top:4px"></span>'); }); updCount(); return; }
    const opts = (b, sel) => b.groups.map(g => `${g.name ? `<optgroup label="${esc(g.name)}">` : ''}${g.lessons.map(l => `<option value="${l.key}" ${sel === l.key ? 'selected' : ''}>${esc(l.t)}</option>`).join('')}${g.name ? '</optgroup>' : ''}`).join('');
    box.innerHTML = books.map(b => { const L = bookLessons(b); const f = FT[b.id] = FT[b.id] || {}; f.from = f.from || L[0].key; f.to = f.to || L[L.length - 1].key; return `<div class="row small" style="margin-bottom:4px;flex-wrap:wrap"><b style="min-width:120px">${b.icon} ${esc(b.name)}</b><span>من</span><select class="inp" data-ff="${b.id}" style="flex:1;min-width:140px">${opts(b, f.from)}</select>${md === 'range' ? `<span>إلى</span><select class="inp" data-ft="${b.id}" style="flex:1;min-width:140px">${opts(b, f.to)}</select>` : '<span>إلى آخر ما درسه</span>'}${b.id === 'quran' ? `<label class="chip"><input type="checkbox" data-fat ${f.fatiha ? 'checked' : ''}> 📖 + سورة الفاتحة</label><span class="chip gold" data-qcnt></span>` : ''}</div>`; }).join('') || '<span class="small muted">اختر المواد</span>'; updCount(); };
  /* عدد السور المختارة يُحسب مباشرة، ويصير عدد أسئلة «تسميع السورة كاملة» مساوياً له */
  const qKeys = () => { const md = mode(), f = FT.quran || {}, b = bookById('quran'); if (!b) return null; const L = bookLessons(b).map(l => l.key);
    if (md === 'pick') return (f.lessons || []).slice(); if (md !== 'range') return null; const a = Math.max(0, L.indexOf(f.from)), z = L.indexOf(f.to) < 0 ? L.length - 1 : L.indexOf(f.to); const R = L.slice(Math.min(a, z), Math.max(a, z) + 1); return f.fatiha && !R.includes('s1') ? ['s1'].concat(R) : R; };
  const updCount = () => { const ks = qKeys(); const el = $('[data-qcnt]', m.el); if (!$('#qsb input[value="quran"]:checked', m.el) || !ks) { if (el) el.textContent = mode() === 'from' ? 'العدد حسب ما درسه كل طالب' : ''; return; }
    if (el) el.textContent = `📖 ${toAr(ks.length)} ${ks.length > 2 && ks.length < 11 ? 'سور' : 'سورة'}`;
    if (paper() === 'gen' && ks.length) { drawTY(); (TY.quran = TY.quran || {}).full = ks.length; drawTY(); } };
  $('#qsft', m.el).onchange = e => { const t = e.target; if (t.dataset.ff) FT[t.dataset.ff].from = t.value; if (t.dataset.ft) FT[t.dataset.ft].to = t.value; if (t.dataset.fat != null) (FT.quran = FT.quran || {}).fatiha = t.checked; updCount(); };
  $('#qsm', m.el).onchange = drawFT;
  const drawBooks = () => { const B = examBooks(cids); $('#qsb', m.el).innerHTML = B.map(b => `<label class="chip"><input type="checkbox" value="${b.id}" > ${b.icon} ${esc(b.name)}</label>`).join('') || '<span class="small muted">اختر فصلاً</span>'; drawFT(); };
  $('#qsb', m.el).onchange = drawFT;
  $('#qsd', m.el).onchange = e => { $('#qsprep', m.el).checked = e.target.value > todayISO(); };
  $('#qsc', m.el).onchange = () => { cids = $$('#qsc input:checked', m.el).map(i => i.value); drawBooks(); };
  drawBooks();
  $('#qsgo', m.el).onclick = () => {
    const books = $$('#qsb input:checked', m.el).map(i => bookById(i.value)).filter(Boolean); if (!cids.length) return toast('اختر الفصل'); if (!books.length) return toast('اختر مادة واحدة على الأقل');
    const kind = $('#qsk', m.el).value, date = $('#qsd', m.el).value || todayISO(), tot = +$('#qst', m.el).value || 100, md = mode();
    if (md === 'pick' && books.some(b => !((FT[b.id] || {}).lessons || []).length)) return toast('اختر الدروس لكل مادة');
    const pp = paper(); const tyOf = b => TY[(pp === 'inter' ? 'i_' : '') + b.id] || {}; if (pp !== 'items' && books.some(b => !Object.values(tyOf(b)).some(n => +n))) return toast('حدد عدد الأسئلة لكل مادة');
    const scopeOf = b => md === 'pick' ? { mode: 'pick' } : md === 'only' ? { mode: 'progress', only: 1 } : md === 'recent' ? { mode: 'progress', recent: 30 } : md === 'from' ? { mode: 'fromProgress', from: (FT[b.id] || {}).from, extra: (FT[b.id] || {}).fatiha ? ['s1'] : [] } : md === 'range' ? { mode: 'range', from: (FT[b.id] || {}).from, to: (FT[b.id] || {}).to, extra: (FT[b.id] || {}).fatiha ? ['s1'] : [] } : { mode: 'progress' };
    const ex = { id: uid('x'), kind, date, year: curYear(), classIds: cids, note: '', total: 0, createdBy: S.me ? S.me.name : '', createdRole: S.me ? S.me.role : '', locked: canAdmin(),
      title: (EXAM_KINDS[kind] || 'اختبار') + (kind === 'monthly' ? ' — ' + hijri(date).replace(/^\S+\s/, '') : ' — ' + curYear() + 'هـ'),
      subjects: books.map(b => ({ id: uid('sb'), book: b.id, name: b.name, icon: b.icon, lessons: [], types: {}, questions: [], scope: scopeOf(b), order: ($('[name="qso"]:checked', m.el) || {}).value || 'seq', perStudent: true, ...(pp !== 'items' ? { types: Object.fromEntries(Object.entries(tyOf(b)).filter(([, n]) => +n).map(([t, n]) => [t, { count: +n, mark: 1 }])), genTotal: tot } : { itemsMode: true, itemsTotal: tot }), ...(md === 'pick' ? { lessons: FT[b.id].lessons.slice() } : {}) })) };
    if (pp === 'inter') ex.interactive = true;
    if ($('#qsprep', m.el).checked || date > todayISO()) ex.status = 'prep';
    examTotals(ex); save('exams', ex); m.close(); location.hash = '#/exams/run/' + ex.id;
  };
  return m;
}

const qSurah = q => q.key && /^s\d+$/.test(q.key) ? +q.key.slice(1) : q.s ? +q.s : 0;
/* مربعات اختيار الدروس: يُختبر الطالب فيما يُحدَّد منها */
/* سور/دروس الطالب ظاهرة دائماً: ✖ للحذف، و«➕ إضافة» من الكتاب كاملاً */
function lessonChipsHTML(s) {
  const b = bookById(s.book); if (!b) return ''; const isQ = b.kind === 'quran'; const cur = s.lessons || [];
  return `<div class="xr-chips"><b class="small">${isQ ? '📖 سور الطالب:' : '📚 دروس الطالب:'}</b>${cur.map(k => `<span class="xr-chip">${esc(lessonTitle(b, k).replace(/^سورة /, ''))}<button type="button" data-lrm="${s.id}|${k}" title="حذف">✖</button></span>`).join('') || '<span class="small muted">لا شيء بعد</span>'}
    <select class="inp xr-add" data-ladd="${s.id}"><option value="">➕ ${isQ ? 'إضافة سورة' : 'إضافة درس'}…</option>${b.groups.map(g => { const ls = g.lessons.filter(l => !cur.includes(l.key)); return ls.length ? `${g.name ? `<optgroup label="${esc(g.name)}">` : ''}${ls.map(l => `<option value="${l.key}">${esc(l.t)}</option>`).join('')}${g.name ? '</optgroup>' : ''}` : ''; }).join('')}</select></div>`;
}
function lessonPickHTML(s, P) {
  const b = bookById(s.book); if (!b) return ''; const isQ = b.kind === 'quran'; const W = isQ ? 'السور' : 'الدروس';
  const cur = P ? P.lessons : (s.lessons || []); const scope = P ? (P.all || P.lessons) : (s.lessons || []);
  const others = b.groups.map(g => ({ name: g.name, ls: g.lessons.filter(l => !scope.includes(l.key)) })).filter(g => g.ls.length);
  const extra = cur.filter(k => !scope.includes(k)).length;
  const cb = k => `<label class="small"><input type="checkbox" data-lpc="${s.id}" value="${k}" ${cur.includes(k) ? 'checked' : ''}> ${esc(lessonTitle(b, k))}</label>`;
  return `<details class="xr-lp"><summary>☑️ تحديد عدة ${W} دفعة واحدة${P && P.custom ? ' <span class="chip gold">مخصّص لهذا الطالب</span>' : ''}</summary>
    <div class="row small" style="margin:6px 0;gap:6px"><button type="button" class="btn sm ghost" onclick="this.closest('details').querySelectorAll('.xr-lpl input').forEach(i=>i.checked=true)">تحديد الكل</button><button type="button" class="btn sm ghost" onclick="this.closest('details').querySelectorAll('input[data-lpc]').forEach(i=>i.checked=false)">إلغاء الكل</button></div>
    ${scope.length ? `<div class="xr-lpl">${scope.map(cb).join('')}</div>` : '<div class="small muted">لا يوجد في النطاق — اختر من القائمة أدناه</div>'}
    ${others.length ? `<details class="xr-lpo"><summary class="small">➕ ${W} أخرى من الكتاب (لطالب مستواه مختلف)</summary>${others.map(g => `${g.name ? `<div class="small muted" style="margin:6px 0 2px;font-weight:700">${esc(g.name)}</div>` : ''}<div class="xr-lpl">${g.ls.map(l => cb(l.key)).join('')}</div>`).join('')}</details>` : ''}
    <div style="margin-top:6px"><button type="button" class="btn sm" data-lpk="${s.id}">🔄 توليد اختبار هذا الطالب من ${W} المحددة</button></div></details>`;
}

/* ——— شاشة اختبار الطلاب طالباً طالباً (كالمتابعة اليومية) ——— */
const XRUN = {};
function examRun(v, id) {
  const ex = byId('exams', id); if (!ex) { v.innerHTML = '<div class="card empty">الاختبار غير موجود</div>'; return; }
  examTotals(ex); CUR_EX = ex;
  const classes = (ex.classIds || []).map(c => byId('classes', c)).filter(c => c && examClasses().some(m => m.id === c.id));
  const st0 = XRUN[id] || (XRUN[id] = {});
  if (!classes.some(c => c.id === st0.cls)) st0.cls = (classes[0] || {}).id || '';
  const studs = examStudents(ex, st0.cls);
  if (!studs.some(s => s.id === st0.sid)) st0.sid = ''; // لا يُفتح طالب تلقائياً: المعلم يختار من يختبره
  const getR = sid => { const st = byId('students', sid); return getRes(ex.id, sid) || { id: resId(ex.id, sid), examId: ex.id, studentId: sid, classId: st.classId, date: ex.date, subj: {}, q: {} }; };
  const PREP = !examOpen(ex);
  const tested = r => !!r && !r.absent && resTotals(ex, r).pct != null; // يتلوّن بالأخضر بعد رصد درجة فقط
  const pres = () => studs.filter(s => !(getRes(ex.id, s.id) || {}).absent);
  const attDone = () => PREP || !studs.length || studs.some(s => (getRes(ex.id, s.id) || {}).attChecked);
  const persist = r => { if (PREP) { r.classId = (byId('students', r.studentId) || {}).classId || r.classId; r.date = ex.date; save('results', r); return; } if (S.me && S.me.name) { r.examiner = S.me.name; r.examinerRole = S.me.role; } r.classId = (byId('students', r.studentId) || {}).classId || r.classId; r.date = ex.date; const t = resTotals(ex, r); r.total = t.total; r.pct = t.pct; r.grade = t.pct != null ? examGrade(t.pct) : ''; save('results', r); };
  const pregen = () => { if (!ex.interactive || !isPersonal(ex)) return; studs.forEach(st => { const r = getR(st.id); const p = personalExam(ex, st, r); if (p._changed) { r.classId = st.classId; r.date = ex.date; save('results', r); } }); };
  pregen(); // الورقة التفاعلية: تُجهَّز ورقة كل طالب ليحلها من صفحته
  const done = pres().filter(s => tested(getRes(ex.id, s.id))).length, presN = pres().length;
  v.innerHTML = `<div class="page-head"><h2>🎯 اختبار الطلاب: ${esc(ex.title)}</h2><span class="sp"></span><button class="btn gold" id="xrfull" title="إخفاء الأشرطة العلوية وعرض الطلاب على كامل الشاشة">⛶ ملء الشاشة</button><a class="btn light" href="#/exams/grade/${ex.id}">📋 جدول الدرجات</a><a class="btn ghost" href="#/exams">🏠 صفحة الاختبارات الرئيسية</a></div>
    <div class="daybar"><select class="inp" id="xrc" style="width:auto;font-weight:700">${classes.map(c => `<option value="${c.id}" ${c.id === st0.cls ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <span class="chip">${EXAM_KIND_ICON[ex.kind] || ''} ${EXAM_KINDS[ex.kind] || ''}</span><span class="chip">${fmtDate(ex.date)}</span>${ex.locked ? '<span class="chip">🔒 من الإدارة</span>' : ''}<span style="flex:1"></span>
      <button type="button" class="btn sm red-l" id="xrabsb" title="الطلاب الغائبون عن الاختبار — اضغط لعرضهم واختبارهم">🚫 الغائبون <b id="xrabsn">٠</b></button><span class="chip" id="xrdone" style="background:#e8f5e9;color:#1b5e20;font-weight:700" title="عدد من اختُبر من الحاضرين">✅ اختُبر <b>${toAr(done)}</b> من ${toAr(presN)} حاضراً</span><div class="prog" style="width:100px"><i id="xrprog" style="width:${presN ? done / presN * 100 : 0}%"></i></div>${PREP ? '' : '<button type="button" class="btn sm light" id="xratt" title="تسجيل الحاضرين والغائبين قبل الاختبار">📋 الحضور</button>'}
      <select class="inp" id="xrgm" style="width:auto" title="طريقة وضع الدرجات لهذا الاختبار" ${canEditExam(ex) ? '' : 'disabled'}><option value="auto" ${autoGrading() ? 'selected' : ''}>🤖 الدرجات آلياً</option><option value="manual" ${autoGrading() ? '' : 'selected'}>✍️ الدرجات يدوياً</option></select>
      ${canEditExam(ex) ? `<label class="chip" title="يظهر الاختبار في صفحة الطالب ليحله بنفسه"><input type="checkbox" id="xrint" ${ex.interactive ? 'checked' : ''}> 📱 تفاعلي في صفحة الطالب</label><a class="btn sm light" href="#/exams/edit/${ex.id}" onclick="sessionStorage.setItem('xret','${ex.id}')" title="تعديل هذا الاختبار (المواد والأسئلة والدرجات) ثم الرجوع إليه">⚙️ تعديل هذا الاختبار</a>` : ''}${PREP ? `<span class="chip gold">🛠️ قيد التحضير — يُفتح ${fmtDate(ex.date)}</span><button class="btn sm" id="xrprepall" title="تجهيز أوراق جميع طلاب الفصل الآن حسب ما درسه كل طالب">⚡ تجهيز أوراق الجميع</button>${canEditExam(ex) ? '<button class="btn sm gold" id="xropen">🔓 فتح الاختبار الآن</button>' : ''}` : ''}<button class="btn sm" id="xrrep">📊 تقرير الفصل</button>${canEditExams() ? '<button class="btn sm gold" id="xrnew" title="إنشاء اختبار آخر جديد (لا يغيّر هذا الاختبار)">➕ اختبار آخر</button>' : ''}</div>
    <div class="xr-grid"><div class="card xr-list"><div class="row" style="padding:2px 4px;gap:6px"><span class="small muted" style="flex:1">👦 ${PREP ? 'طلاب الفصل' : 'الحاضرون'} — اضغط على الطالب لاختباره</span><span class="chip" style="background:#e8f5e9;color:#1b5e20" title="اختُبر من الحاضرين">✅ <b class="xr-donen">${toAr(done)}</b></span><button type="button" class="btn sm red-l xr-absb" id="xrabsb2" title="الغائبون عن الاختبار">🚫 <b class="xr-absn">٠</b></button></div><div id="xrl" class="xr-names"></div></div><div id="xrp"></div></div>`;
  const drawList = () => {
    if (!attDone()) return attPanel();
    const dn = pres().filter(s => tested(getRes(ex.id, s.id))).length, pn = pres().length; $$('.xr-donen').forEach(e => e.textContent = toAr(dn)); const xd = $('#xrdone'); if (xd) xd.innerHTML = `✅ اختُبر <b>${toAr(dn)}</b> من ${toAr(pn)} حاضراً`; const xp = $('#xrprog'); if (xp) xp.style.width = (pn ? dn / pn * 100 : 0) + '%';
    $('#xrl').innerHTML = (PREP ? studs : pres()).map((s, i) => { const r = getRes(ex.id, s.id) || {}; const t = resTotals(ex, r); return `<button type="button" class="xr-st ${s.id === st0.sid ? 'on' : ''} ${PREP ? (r.prep || r.pq ? 'prepd' : '') : r.absent ? 'abs' : tested(r) ? 'done' : (r.q && Object.keys(r.q).length) || r.selfDone ? 'part' : ''}" data-sid="${s.id}"><span class="n">${toAr(i + 1)}</span><span class="nm">${esc(s.name)}</span>${r.absent ? '<span class="chip red">غائب</span>' : t.pct != null ? `<span class="chip" style="background:${gradeColor(t.pct)}22;color:${gradeColor(t.pct)}">${toAr(t.total)}</span>` : '<span class="chip gray">—</span>'}${r.paperParent ? '<span title="تظهر لولي الأمر">👪</span>' : ''}</button>`; }).join('') || '<div class="small muted">لا يوجد طلاب</div>';
  };
  const absList = () => studs.filter(s => { const r = getRes(ex.id, s.id); if (r && r.absent) return true; if (r && (r.attChecked || r.opened || resTotals(ex, r).pct != null)) return false; const rec = getRec(s.id, ex.date); return !!(rec && rec.att === 'a'); });
  /* 📋 تسجيل الحضور قبل الاختبار: يظهر بعده الحاضرون فقط */
  const attPanel = () => {
    const A = st0.attA = st0.attA || {}; studs.filter(s => !(s.id in A)).forEach(s => { const r = getRes(ex.id, s.id); const rec = getRec(s.id, ex.date) || getRec(s.id, todayISO()); A[s.id] = r && r.attChecked ? !!r.absent : !!(r && r.absent) || !!(rec && (rec.att === 'a' || rec.att === 'x')); });
    $('#xrp').innerHTML = ''; const box = $('#xrl');
    const draw = () => { const na = studs.filter(s => A[s.id]).length; box.innerHTML = `<div class="card" style="background:#fffbea;margin:0 0 8px;padding:10px"><b>📋 سجّل الحضور قبل بدء الاختبار</b><div class="small muted">اضغط على الطالب الغائب ليصير «غائب». الحاضرون فقط يظهرون في قائمة الاختبار.</div></div>${studs.map((s, i) => `<button type="button" class="xr-st ${A[s.id] ? 'abs' : ''}" data-att="${s.id}"><span class="n">${toAr(i + 1)}</span><span class="nm">${esc(s.name)}</span>${A[s.id] ? '<span class="chip red">غائب</span>' : '<span class="chip" style="background:#e8f5e9;color:#1b5e20">حاضر</span>'}</button>`).join('')}<div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button type="button" class="btn light" id="xrattall">✅ الكل حاضر</button><span class="chip">حاضر ${toAr(studs.length - na)} · غائب ${toAr(na)}</span><span style="flex:1"></span><button type="button" class="btn" id="xrattok">💾 اعتماد الحضور وبدء الاختبار</button></div>`; };
    draw();
    box.onclick = e => { const b = e.target.closest('[data-att]'); if (b) { A[b.dataset.att] = !A[b.dataset.att]; draw(); return; } if (e.target.closest('#xrattall')) { studs.forEach(s => A[s.id] = false); draw(); return; }
      if (e.target.closest('#xrattok')) { studs.forEach(s => { const r = getR(s.id); r.attChecked = 1; r.absent = !!A[s.id]; persist(r); }); delete st0.attA; box.onclick = null; $('#xrl').onclick = listClick; toast('✅ سُجّل الحضور — حاضر ' + toAr(pres().length) + ' وغائب ' + toAr(studs.length - pres().length)); drawList(); drawAbs(); } };
  };
  const drawAbs = () => { const n = absList().length; $$('#xrabsn,.xr-absn').forEach(el => el.textContent = toAr(n)); $$('#xrabsb,#xrabsb2').forEach(b => b.classList.toggle('has', n > 0)); };
  const openStudent = sid => { st0.sid = sid; st0.list = false; drawList(); drawPanel(); drawAbs(); if (innerWidth < 860) $('#xrp').scrollIntoView({ behavior: 'smooth' }); };
  const absDialog = () => { const L = absList(); const m = modal({ title: '🚫 الغائبون عن الاختبار (' + toAr(L.length) + ')', body: L.length ? `<div class="small muted" style="margin-bottom:8px">اضغط على اسم الطالب لفتح اختباره الآن وإلغاء غيابه.</div><div class="xr-names">${L.map((s, i) => { const r = getRes(ex.id, s.id); return `<button type="button" class="xr-st abs" data-asid="${s.id}"><span class="n">${toAr(i + 1)}</span><span class="nm">${esc(s.name)}</span><span class="chip red">${r && r.absent ? 'غائب عن الاختبار' : 'غائب في الحضور'}</span></button>`; }).join('')}</div>` : '<div class="empty"><span class="e">✅</span>لا يوجد غائبون</div>' });
    m.el.onclick = e => { const b = e.target.closest('[data-asid]'); if (!b) return; const sid = b.dataset.asid; const r = getR(sid); if (r.absent) { r.absent = false; persist(r); } m.close(); openStudent(sid); toast('🎯 اختبار ' + byId('students', sid).name.split(' ')[0]); }; };
  const goList = () => { st0.sid = ''; st0.list = true; drawList(); drawPanel(); const l = $('.xr-list'); if (l) l.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const drawPanel = () => {
    const box = $('#xrp'); const st = byId('students', st0.sid); if (!st) { box.innerHTML = '<div class="card empty"><span class="e">👦</span>اختر الطالب من القائمة لاختباره<br><br><a class="btn ghost" href="#/exams">🏠 صفحة الاختبارات الرئيسية</a></div>'; return; }
    const r = getR(st.id); r.q = r.q || {}; r.subj = r.subj || {};
    if (PREP) { if (!r.prep) { r.prep = 1; persist(r); setTimeout(drawList, 0); } } else if (!r.opened) { r.opened = 1; persist(r); setTimeout(drawList, 0); } // اختيار الطالب = اختُبر، فيتلوّن بالأخضر
    const pex = personalExam(ex, st, r); if (pex._changed) persist(r);
    pex.subjects.forEach(tagNoorLessons); pex.subjects.forEach(sb => { if (sb.book === 'zad') (sb.questions || []).forEach(x => { x._zad = 1; }); });
    const navL = PREP ? studs : pres(); const idx = navL.findIndex(s => s.id === st.id);
    const PROV = {}; // درجات آلية مؤقتة لا تُحفظ حتى يتعامل المعلم مع الطالب
    const live = () => { const hasP = Object.keys(PROV).length; let t; if (hasP) { const tq = Object.assign({}, r.q, PROV), ts = {}; pex.subjects.forEach(sb => { const qs = (sb.questions || []).filter(x => tq[x.id] != null && tq[x.id] !== ''); if (qs.length) ts[sb.id] = qs.reduce((a, x) => a + (+tq[x.id] || 0), 0); }); t = resTotals(ex, Object.assign({}, r, { q: tq, subj: ts })); } else t = resTotals(ex, r); const el = $('#xrt'); if (el) el.innerHTML = r.absent ? '<span class="chip red">غائب عن الاختبار</span>' : t.pct != null ? `<span class="chip gold" style="font-size:17px">${hasP ? '🤖 ' : ''}الدرجة: <b>${toAr(t.total)}</b> من ${toAr(pex.total)}</span><span class="chip" style="background:${gradeColor(t.pct)}22;color:${gradeColor(t.pct)};font-size:17px">${examGrade(t.pct)} ${toAr(Math.round(t.pct * 10) / 10)}٪</span>` : `<span class="chip gray">من ${toAr(pex.total)} — لم يُصحَّح بعد</span>`; pex.subjects.forEach(s => { const e = $(`[data-xst="${s.id}"]`); if (e) e.textContent = (r.subj[s.id] != null && r.subj[s.id] !== '' ? toAr(r.subj[s.id]) : '—') + ' / ' + toAr(s.total); }); };
    let n = 0;
    box.classList.toggle('xr-prep', PREP);
    box.innerHTML = `${PREP ? '<div class="card xr-prepbar">🛠️ <b>وضع التحضير:</b> راجع ورقة الطالب، وعدّل سوره ودروسه، وحدّد كلمات النورانية وزاد الطفل التي يُختبر فيها. الدرجات وتعليم الأخطاء تُفتح يوم الاختبار.</div>' : ''}<div class="card">
      <div class="row" style="justify-content:flex-end;gap:6px;margin-bottom:6px"><button class="btn sm light" data-x="back">↩️ رجوع لقائمة الطلاب</button><a class="btn sm ghost" href="#/exams">🏠 صفحة الاختبارات الرئيسية</a></div>
      <div class="row" style="flex-wrap:wrap"><span style="font-size:30px">👦</span><div style="flex:1;min-width:180px"><b style="font-size:21px">${esc(st.name)}</b><div class="small muted">${cmtBtn('res:' + r.id, { classId: st.classId, to: ((teacherOf(classOf(st)) || {}).id) || '', label: ex.title + ' — ' + st.name })} ${esc((classOf(st) || {}).name || '')}${r.examiner ? ' · المختبِر: ' + esc(r.examiner) : ''}${r.selfDone ? ' · 📱 حلّها تفاعلياً ' + (r.selfAt ? fmtDate(r.selfAt.slice(0, 10)) : '') : ''}</div></div><div class="row" id="xrt"></div></div>
      <div class="row" style="margin-top:8px;flex-wrap:wrap"><label class="chip"><input type="checkbox" id="xrabs" ${r.absent ? 'checked' : ''}> 🚫 غائب عن الاختبار</label><button class="btn sm gold" data-x="play">📱 يحلها الطالب على هذا الجهاز</button><button class="btn sm red" data-x="errs">❌ أخطاء الطالب</button><button class="btn sm light" data-x="hist">📚 كل اختباراته</button><button class="btn sm light" data-x="paper">📄 ورقته</button><button class="btn sm light" data-x="ans">✅ نموذج إجابته</button>${pex.subjects.some(s => s.book === 'quran') ? '<button class="btn sm light" data-x="quran">📖 أخطاؤه السابقة في القرآن</button>' : ''}${isPersonal(ex) && canEditExam(ex) ? '<button class="btn sm ghost" data-x="regen">🔄 ورقة جديدة حسب آخر متابعة</button>' : ''}</div></div>
      <div id="xrq" ${r.absent ? 'style="opacity:.45;pointer-events:none"' : ''}>${pex.subjects.map(s => `<div class="card xr-sub"><div class="row" style="margin-bottom:6px"><span style="font-size:26px">${s.icon}</span><div style="flex:1"><b style="font-size:18.5px">${esc(s.name)}</b>${s.personal || s.scopeText ? `<div class="small muted">📈 ${esc(s.scopeText || '')}</div>` : ''}</div><span class="chip gold" data-xst="${s.id}"></span><button class="btn sm light" data-full="${s.id}" title="الدرجة الكاملة لكل أسئلة المادة">✔️ الكل</button></div>
        <div class="xr-ldrop"><b class="small">${(bookById(s.book) || {}).kind === 'quran' ? '📖 سور الطالب:' : '📚 دروس الطالب:'}</b><div data-mdh="${s.id}" style="flex:1;min-width:220px"></div>${r.pq && r.pq[s.id] && r.pq[s.id].custom ? '<span class="chip gold">مخصّص له</span>' : ''}</div>
        ${(s.questions || []).map(q => { const g = r.q[q.id]; return `<div class="xr-q" data-q="${q.id}" data-s="${s.id}"><b class="qn">${toAr(++n)}</b><div style="flex:1;min-width:0">${q.type === 'item' ? '' : `<div class="row small" style="gap:4px"><span class="chip ${q.mode === 'oral' ? 'blue' : 'gray'}">${qtypeInfo((bookById(s.book) || {}).kind, q.type)[1]}</span></div>`}<div class="row" style="gap:8px;flex-wrap:wrap"><div class="${q.quranText ? 'qq' : ''}" style="font-size:${q.type === 'item' ? '18px;font-weight:700' : '16.5px'};margin:3px 0">${esc(q.text)}</div>${s.book === 'quran' && qSurah(q) ? `<button type="button" class="btn sm light" data-sv="${qSurah(q)}" data-svq="${q.id}">📖 عرض السورة</button>` : ''}${(s.book === 'noor' || s.book === 'zad') && noorCells(q) ? `<button type="button" class="btn sm light" data-nv="${q.id}">${q._zad ? '📜 عرض النص' : '📖 عرض الدرس'}</button>` : ''}</div>${(s.book === 'noor' || s.book === 'zad') && noorCells(q) ? `<div class="small xr-auto" data-nauto="${q.id}"></div>` : ''}${s.book === 'quran' && autoGrading() && qRange(q) ? `<div class="small xr-auto" data-auto="${q.id}"></div>` : ''}${q.emo ? `<div class="xr-pic">${q.emo}</div>` : ''}${q.opts ? `<div class="small muted">${q.opts.map(esc).join(' ، ')}</div>` : ''}${q.items ? `<div class="small muted">${q.items.map(esc).join(' ، ')}</div>` : ''}${q.pairs ? `<div class="${q.picPairs ? '' : 'small muted'}" style="${q.picPairs ? 'font-size:34px;font-family:Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif' : ''}">${q.pairs.map(p => esc(p[0]) + ' ↔ ' + esc(p[1])).join(' | ')}</div>` : ''}${q.answer ? `<div class="small" style="color:#2c7a28">✅ ${esc(q.answer)}</div>` : ''}${r.ans && (r.ans[q.id] != null || r.ans[q.id + '@w']) ? `<div class="small" style="color:#3a5bbf">✍️ إجابة الطالب: ${r.ans[q.id] != null && r.ans[q.id] !== '' ? `<b>${esc(ansText(q, r.ans[q.id]))}</b>` : ''} ${strokesSVG(r.ans[q.id + '@w'], 80)}${r.ans[q.id + '@r'] ? ` <span class="chip ${r.q[q.id] >= q.mark ? 'green' : 'red'}">قُرئ: <b style="font-size:18px">${esc(r.ans[q.id + '@r'])}</b> ${r.q[q.id] >= q.mark ? '✔️' : '✖️ راجعه'}</span>` : r.ans[q.id + '@w'] && r.q[q.id] == null ? ' <span class="chip gold">كتبها بيده — صحّحها</span>' : ''}</div>` : ''}</div>
          <div class="xr-g"><button type="button" class="btn sm ${g != null && +g >= q.mark ? '' : 'light'}" data-v="${q.mark}">✔️</button><button type="button" class="btn sm ${g != null && +g > 0 && +g < q.mark ? 'gold' : 'light'}" data-v="${r05(q.mark / 2)}">½</button><button type="button" class="btn sm ${g != null && +g === 0 ? 'red' : 'light'}" data-v="0">✖️</button><input class="inp" type="number" step=".25" min="0" max="${q.mark}" value="${g != null ? g : ''}" style="width:62px;text-align:center;padding:5px"><small class="muted">من ${toAr(q.mark)}</small></div></div>`; }).join('') || '<div class="small muted">لا توجد أسئلة لهذه المادة (لا توجد متابعة مسجلة للطالب فيها)</div>'}</div>`).join('')}</div>
      <div class="card"><div class="field"><label>📝 ملاحظات المختبِر</label><input class="inp" id="xrn" value="${esc(r.notes || '')}" placeholder="ملاحظة تظهر في التقرير"></div>
        <div class="toggle-row"><span>👪 إظهار ورقة الاختبار والنتيجة لولي الأمر في صفحة الطالب</span><label class="switch"><input type="checkbox" id="xrpp" ${r.paperParent ? 'checked' : ''}><span></span></label></div>
        <div class="row" style="margin-top:10px"><button class="btn light" id="xrprev" ${idx <= 0 ? 'disabled' : ''}>➡️ السابق</button><button class="btn light" id="xrback">↩️ قائمة الطلاب</button><a class="btn ghost" href="#/exams">🏠 الاختبارات</a><span style="flex:1"></span><button class="btn gold" id="xrsave" title="حفظ اختبار هذا الطالب والعودة لقائمة الطلاب لاختيار طالب آخر">💾 حفظ الاختبار</button>${idx < navL.length - 1 ? '<button class="btn" id="xrnext" title="حفظ والانتقال للطالب الذي يليه">💾 حفظ والتالي ⬅️</button>' : ''}</div></div>`;
    const sumSub = s => { const qs = (s.questions || []).filter(q => r.q[q.id] != null && r.q[q.id] !== ''); if (qs.length) r.subj[s.id] = Math.round(qs.reduce((a, q) => a + (+r.q[q.id] || 0), 0) * 4) / 4; else delete r.subj[s.id]; };
    const commitProv = () => { const ks = Object.keys(PROV); if (!ks.length) return; ks.forEach(k => { if (r.q[k] == null || r.q[k] === '') r.q[k] = PROV[k]; delete PROV[k]; }); pex.subjects.forEach(sumSub); $$('.xr-g input.prov', q).forEach(i => i.classList.remove('prov')); };
    const showProv = (row, g, mk) => { const i = $('input', row); i.value = g; i.classList.add('prov'); const [b1, b2, b3] = $$('.xr-g button', row); b1.className = 'btn sm ' + (g >= mk ? '' : 'light'); b2.className = 'btn sm ' + (g > 0 && g < mk ? 'gold' : 'light'); b3.className = 'btn sm ' + (g === 0 ? 'red' : 'light'); };
    const setQ = (row, val, auto) => { commitProv(); const s = pex.subjects.find(x => x.id === row.dataset.s); const q = s.questions.find(x => x.id === row.dataset.q); if (!auto) { r.qman = r.qman || {}; r.qman[q.id] = 1; } if (val === '' || val == null) delete r.q[q.id]; else r.q[q.id] = Math.min(q.mark, Math.max(0, Math.round(+val * 4) / 4)); const g = r.q[q.id]; $('input', row).value = g != null ? g : ''; const [b1, b2, b3] = $$('.xr-g button', row); b1.className = 'btn sm ' + (g != null && g >= q.mark ? '' : 'light'); b2.className = 'btn sm ' + (g != null && g > 0 && g < q.mark ? 'gold' : 'light'); b3.className = 'btn sm ' + (g === 0 ? 'red' : 'light'); sumSub(s); persist(r); live(); drawList(); };
    const q = $('#xrq');
    const SV = { open: null };
    const closeSV = () => { $$('.xr-view', q).forEach(x => x.remove()); $$('[data-sv]', q).forEach(b => b.textContent = '📖 عرض السورة'); SV.open = null; if (st0.view && st0.view.k === 'sv') st0.view = null; };
    const openSV = (btn) => { const n = +btn.dataset.sv, qid = btn.dataset.svq; if (SV.open === qid) return closeSV(); closeSV(); SV.open = qid; st0.view = { k: 'sv', qid, sid: st.id }; btn.textContent = '🙈 إخفاء السورة';
      r.quran = r.quran || { checks: {}, newErrs: [] };
      const prevE = []; S.data.records.filter(x => x.studentId === st.id && x.date <= ex.date).forEach(rec => (rec.errors || []).forEach(e => { if (+e.s === n && e.w != null && !String(e.note || '').includes(ex.title)) prevE.push(e); }));
      const marks = r.quran.newErrs.filter(x => +x.s === n);
      const box = document.createElement('div'); box.className = 'xr-view';
      box.innerHTML = `<div class="row" style="margin-bottom:6px"><b>📖 سورة ${Q.names[n - 1]}</b><span class="small muted" style="flex:1">اضغط على الكلمة التي أخطأ فيها الطالب — 🟥 خطأ في الاختبار${prevE.length ? '، 🟧 خطأ سابق في متابعته' : ''}</span><button type="button" class="btn sm light" data-svhide>🙈 إخفاء</button></div>${ayahBoxHTML({ s1: n, a1: 1, s2: n, a2: Q.count(n) }, marks) || '<div class="small muted">نص هذه السورة غير متوفر</div>'}<div class="small" style="margin-top:4px" data-svc></div>`;
      btn.closest('.xr-q').after(box);
      prevE.forEach(e => { const w = $(`.w[data-s="${e.s}"][data-a="${e.a}"][data-w="${e.w}"]`, box); if (w && !w.classList.contains('err')) { w.style.background = '#ffe8c2'; w.title = 'خطأ سابق'; } });
      const cnt = () => { const c = $('[data-svc]', box); if (c) c.innerHTML = `أخطاء هذه السورة في الاختبار: <b style="color:var(--red)">${toAr(r.quran.newErrs.filter(x => +x.s === n).length)}</b>`; }; cnt(); box._cnt = cnt;
    };
    const errNotes = () => { const by = {}; (r.quran.newErrs || []).forEach(x => { (by[x.s] = by[x.s] || []).push('«' + x.word + '» آية ' + toAr(x.a)); });
      const line = Object.keys(by).length ? '❌ أخطاء التسميع: ' + Object.entries(by).map(([sn, ws]) => 'سورة ' + Q.names[sn - 1] + ': ' + ws.join('، ')).join(' — ') : '';
      const keep = String(r.notes || '').split('\n').filter(l => !l.startsWith('❌ أخطاء التسميع:')); r.notes = keep.concat(line ? [line] : []).filter(Boolean).join('\n'); const ni = $('#xrn'); if (ni) ni.value = r.notes;
      const rid = recId(st.id, ex.date); const rec = byId('records', rid) || { id: rid, studentId: st.id, classId: st.classId, date: ex.date, att: 'p', errors: [] }; rec.errors = (rec.errors || []).filter(x => !String(x.note || '').includes(ex.title)).concat(r.quran.newErrs); if (rec.errors.length || byId('records', rid)) save('records', rec); };
    const curKeys = sid => { const bs = ex.subjects.find(x => x.id === sid); return r.pq && r.pq[sid] ? r.pq[sid].lessons.slice() : (pex.subjects.find(x => x.id === sid) || bs).lessons.slice(); };
    /* تعديل سور/دروس طالب واحد وتوليد أسئلته من جديد */
    const regenSub = (sid, keys) => { if (!keys.length) return toast('يجب أن تبقى سورة أو درس واحد على الأقل');
      const bs = ex.subjects.find(x => x.id === sid); const b = bookById(bs.book); r.pq = r.pq || {}; const P = r.pq[sid] || (r.pq[sid] = { lessons: curKeys(sid), all: (bs.lessons || []).slice(), questions: ((pex.subjects.find(x => x.id === sid) || bs).questions || []).slice(), _new: 1 });
      delete P._new; P.all = P.all || P.lessons.slice(); const oldL = P.lessons.slice(); const ord = bookLessons(b).map(l => l.key); const nl = ord.filter(k => keys.includes(k));
      const oldQs = P.questions || []; const tot = (pex.subjects.find(x => x.id === sid) || bs).total || bs.total;
      P.questions = mergeSubQs(bs, b, oldQs, oldL, nl, tot, r.q); P.lessons = nl; P.custom = P.lessons.some(k => !P.all.includes(k)) || P.lessons.length !== P.all.length;
      const ids = new Set(P.questions.map(x => x.id)); oldQs.forEach(x => { if (!ids.has(x.id)) { delete r.q[x.id]; if (r.noorSel) delete r.noorSel[x.id]; if (r.noorErr) delete r.noorErr[x.id]; } });
      sumSub(Object.assign({}, bs, { questions: P.questions })); persist(r); drawPanel(); drawList(); toast('✔️ عُدّلت ' + (b.kind === 'quran' ? 'السور' : 'الدروس') + ' مع بقاء الدرجات'); };
    pex.subjects.forEach(s => { const h = $(`[data-mdh="${s.id}"]`, q); const b = bookById(s.book); if (!h || !b) return; const cur = (s.lessons || []).slice();
      h.appendChild(multiDrop(b.groups.map(g => ({ name: g.name, items: g.lessons.map(l => ({ key: l.key, t: l.t })) })), cur, b.kind === 'quran' ? 'السور' : 'الدروس', () => {}, { onClose: keys => { const ord = bookLessons(b).map(l => l.key); const nk = ord.filter(k => keys.includes(k)); if (nk.join() !== ord.filter(k => cur.includes(k)).join()) regenSub(s.id, nk); } })); });
    q.addEventListener('change', e => { const ad = e.target.closest('[data-ladd]'); if (ad && ad.value) { const sid = ad.dataset.ladd; regenSub(sid, curKeys(sid).concat([ad.value])); } });
    const NQ = pex.subjects.filter(x => x.book === 'noor' || x.book === 'zad').flatMap(x => (x.questions || []).filter(y => noorCells(y))); const firstN = NQ.some(x => !x._zad) ? Math.min(...NQ.filter(x => !x._zad).map(x => qNoorLesson(x) || 1e9)) : null;
    const noorLbl = () => NQ.forEach(x => { const el = $(`[data-nauto="${x.id}"]`, q); if (!el) return; const am = autoNoorMark(x, r, firstN); el.innerHTML = am ? `${am.sel ? `✅ ${toAr(am.sel)} محددة للاختبار` : 'لم تُحدَّد كلمات بعد (تُحسب كل كلمات الدرس)'}${autoGrading() ? ` — لكل كلمة ${toAr(Math.round(am.per * 100) / 100)} درجة` : ''}${am.n ? ` — <b style="color:var(--red)">${toAr(am.n)} خطأ</b>${autoGrading() ? ` = <b>${toAr(am.g)}</b> من ${toAr(x.mark)}` : ''}` : ''}` : ''; });
    const noorNotes = () => { let lines = String(r.notes || '').split('\n').filter(l => !l.startsWith('❌ أخطاء النورانية:') && !l.startsWith('❌ أخطاء زاد الطفل:'));
      [['noor', '❌ أخطاء النورانية: '], ['zad', '❌ أخطاء زاد الطفل: ']].forEach(([bk, pre]) => { const parts = NQ.filter(x => bk === 'zad' ? x._zad : !x._zad).map(x => { const e = (r.noorErr || {})[x.id] || []; if (!e.length) return ''; const c = noorCells(x); return (bk === 'zad' ? '' : (c.title || 'النورانية') + ': ') + e.map(i => '«' + c.items[i] + '»').join('، '); }).filter(Boolean); if (parts.length) lines.push(pre + parts.join(' — ')); });
      r.notes = lines.filter(Boolean).join('\n'); const ni = $('#xrn'); if (ni) ni.value = r.notes; };
    const noorAuto = qid => { if (!autoGrading() || (r.qman && r.qman[qid])) return; const x = NQ.find(y => y.id === qid); const am = x && autoNoorMark(x, r, firstN); const row = $(`.xr-q[data-q="${qid}"]`, q); if (am && row) setQ(row, am.g, true); };
    const NV = { open: null };
    const closeNV = () => { $$('.xr-nview', q).forEach(x => x.remove()); $$('[data-nv]', q).forEach(b => b.textContent = b.closest('[data-s]') && NQ.find(y => y.id === b.dataset.nv && y._zad) ? '📜 عرض النص' : '📖 عرض الدرس'); NV.open = null; if (st0.view && st0.view.k === 'nv') st0.view = null; };
    const drawNV = (box, x) => { const c = noorCells(x); const sel = new Set(noorSelOf(r, x, firstN)); const er = new Set((r.noorErr || {})[x.id] || []); let i = 0;
      box.innerHTML = `<div class="row" style="margin-bottom:6px;flex-wrap:wrap"><b>${c.zad ? '📜 ' + esc(x.text) : '📖 ' + esc(c.title || 'الدرس')}</b><span class="small muted" style="flex:1 1 260px">اضغط على الكلمة: مرة <b style="color:#2c8a4b">للاختبار فيها</b>، ومرة ثانية إذا <b style="color:var(--red)">أخطأ</b>، والثالثة للإلغاء</span><button type="button" class="btn sm light" data-nall>تحديد الكل</button><button type="button" class="btn sm light" data-nnone>إلغاء الكل</button><button type="button" class="btn sm light" data-nvhide>🙈 إخفاء</button></div>
        <div class="xr-ngrid">${c.lines.map((cnt, li) => `<div class="xr-nline"><span class="ln">${toAr(c.l0 + li)}</span>${Array.from({ length: cnt }, () => { const k = i++; return k < c.items.length ? `<button type="button" class="xr-nc ${er.has(k) ? 'err' : sel.has(k) ? 'sel' : ''}" data-nc="${k}">${esc(c.items[k])}</button>` : ''; }).join('')}</div>`).join('')}</div>`; };
    const openNV = btn => { const qid = btn.dataset.nv; if (NV.open === qid) return closeNV(); closeNV(); closeSV(); NV.open = qid; st0.view = { k: 'nv', qid, sid: st.id }; btn.textContent = '🙈 إخفاء'; const x = NQ.find(y => y.id === qid); const box = document.createElement('div'); box.className = 'xr-nview'; box.dataset.q = qid; btn.closest('.xr-q').after(box); drawNV(box, x); };
    const autoLbl = () => { noorLbl(); if (!autoGrading()) return; pex.subjects.forEach(sb => sb.book === 'quran' && (sb.questions || []).forEach(x => { const el = $(`[data-auto="${x.id}"]`, q); if (!el) return; const am = autoQuranMark(x, (r.quran || {}).newErrs); el.innerHTML = am ? `🤖 آلي: ${toAr(am.W)} كلمة — لكل كلمة ${toAr(Math.round(am.per * 100) / 100)} درجة${am.n ? ` — <b style="color:var(--red)">${toAr(am.n)} خطأ</b> = <b>${toAr(am.g)}</b> من ${toAr(x.mark)}` : ''}` : ''; })); };
    const autoAll = sn => { pex.subjects.forEach(sb => sb.book === 'quran' && (sb.questions || []).forEach(x => { const rg = qRange(x); if (!rg || (sn && rg.s !== +sn)) return; const am = autoQuranMark(x, (r.quran || {}).newErrs); if (r.qman && r.qman[x.id]) return; if (!sn && am && am.g >= x.mark) return; const row = $(`.xr-q[data-q="${x.id}"]`, q); if (am && row) setQ(row, am.g, true); })); autoLbl(); };
    /* الطريقة الآلية: كل سؤال بلا خطأ مسجل يأخذ درجته كاملة مباشرة، وسؤال التسميع يُخصم منه لكل كلمة خطأ */
    const autoFill = () => { if (!autoGrading() || r.absent) return; pex.subjects.forEach(sb => (sb.questions || []).forEach(x => { if (r.q[x.id] != null && r.q[x.id] !== '') return; const am = sb.book === 'quran' ? autoQuranMark(x, (r.quran || {}).newErrs) : (sb.book === 'noor' || sb.book === 'zad') && noorCells(x) ? autoNoorMark(x, r, firstN) : null; const row = $(`.xr-q[data-q="${x.id}"]`, q); if (row) { PROV[x.id] = am ? am.g : x.mark; showProv(row, PROV[x.id], x.mark); } })); if (Object.keys(PROV).length) { commitProv(); persist(r); drawList(); } live(); };
    setTimeout(() => { if (PREP) { autoLbl(); return; } /* لا تُوضع درجة قبل أن يُختبر الطالب في السؤال */ if (autoGrading() && !r.absent && ((r.quran || {}).newErrs || []).length) autoAll(); autoLbl(); }, 0); // الأخطاء المعلّمة سابقاً تُحسب فوراً
    q.addEventListener('click', e => {
      const nv = e.target.closest('[data-nv]'); if (nv) { e.stopPropagation(); return openNV(nv); }
      const nbox = e.target.closest('.xr-nview'); if (nbox) { e.stopPropagation(); const qid = nbox.dataset.q; const x = NQ.find(y => y.id === qid); const c = noorCells(x); r.noorSel = r.noorSel || {}; r.noorErr = r.noorErr || {};
        let sel = noorSelOf(r, x, firstN).slice(), er = (r.noorErr[qid] || []).slice();
        if (e.target.closest('[data-nvhide]')) return closeNV();
        if (e.target.closest('[data-nall]')) sel = c.items.map((_, k) => k);
        else if (e.target.closest('[data-nnone]')) { sel = []; er = []; }
        else { const b = e.target.closest('[data-nc]'); if (!b) return; const k = +b.dataset.nc; if (PREP) { if (sel.includes(k)) sel = sel.filter(v => v !== k); else sel.push(k); } else if (er.includes(k)) { er = er.filter(v => v !== k); sel = sel.filter(v => v !== k); } else if (sel.includes(k)) er.push(k); else sel.push(k); }
        r.noorSel[qid] = sel.sort((a, b2) => a - b2); r.noorErr[qid] = er.filter(k => sel.includes(k)); noorNotes(); persist(r); noorAuto(qid); drawNV(nbox, x); noorLbl(); return; }
      const sv = e.target.closest('[data-sv]'); if (sv) { e.stopPropagation(); closeNV(); return openSV(sv); }
      if (e.target.closest('[data-svhide]')) { e.stopPropagation(); return closeSV(); }
      const w = e.target.closest('.xr-view .w'); if (w && PREP) { e.stopPropagation(); return toast('تعليم الأخطاء يُفتح يوم الاختبار'); } if (w) { e.stopPropagation(); const s0 = +w.dataset.s, a = +w.dataset.a, wi = +w.dataset.w; const i = r.quran.newErrs.findIndex(x => x.s == s0 && x.a == a && x.w == wi);
        if (i >= 0) { r.quran.newErrs.splice(i, 1); w.classList.remove('err'); } else { r.quran.newErrs.push({ id: uid('e'), sub: 'review', s: s0, a, w: wi, word: wordOf(s0, a, wi), type: 'نسيان', note: 'من ' + ex.title }); w.classList.add('err'); w.style.background = ''; }
        errNotes(); persist(r); if (autoGrading()) autoAll(s0); const bx = w.closest('.xr-view'); if (bx && bx._cnt) bx._cnt(); return; }
      const ap = e.target.closest('[data-lpk]'); if (ap) { e.stopPropagation(); const sid = ap.dataset.lpk; return regenSub(sid, $$(`[data-lpc="${sid}"]:checked`, q).map(i => i.value)); }
      const rm = e.target.closest('[data-lrm]'); if (rm) { e.stopPropagation(); const [sid, k] = rm.dataset.lrm.split('|'); return regenSub(sid, curKeys(sid).filter(x => x !== k)); }
    });
    q.onclick = e => { const b = e.target.closest('.xr-g button'); if (b) return setQ(b.closest('.xr-q'), b.dataset.v); const f = e.target.closest('[data-full]'); if (f) { $$(`.xr-q[data-s="${f.dataset.full}"]`).forEach(row => { const s = pex.subjects.find(x => x.id === row.dataset.s); const qq = s.questions.find(x => x.id === row.dataset.q); setQ(row, qq.mark); }); } };
    q.onchange = e => { if (e.target.matches('.xr-g input')) setQ(e.target.closest('.xr-q'), e.target.value); };
    $('#xrabs').onchange = e => { r.absent = e.target.checked; persist(r); drawPanel(); drawList(); drawAbs(); };
    $('#xrn').onchange = e => { r.notes = e.target.value; persist(r); };
    $('#xrpp').onchange = e => { r.paperParent = e.target.checked; persist(r); drawList(); toast(r.paperParent ? '✔️ ستظهر لولي الأمر' : 'أُخفيت عن ولي الأمر'); };
    box.querySelector('.card').onclick = async e => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'paper' || x === 'ans') modal({ title: (x === 'ans' ? '✅ نموذج إجابة ' : '📄 ورقة ') + esc(st.name), wide: true, body: `<div style="background:#fff;border-radius:12px;padding:10px">${examPaperHTML(pex, { answers: x === 'ans', student: st, res: x === 'paper' ? r : null })}</div>`, foot: exportBar(() => examPaperHTML(pex, { answers: x === 'ans', student: st, res: x === 'paper' ? r : null }), ex.title + ' - ' + st.name) });
      if (x === 'back') return goList();
      if (x === 'errs') return showExamErrors(pex, st, r);
      if (x === 'hist') return studentExamsHistory(st);
      if (x === 'play') return examPlayer(pex, st, r, rr => { persist(rr); setTimeout(() => { drawPanel(); drawList(); }, 30); return true; });
      if (x === 'quran') quranCheckDialog(pex, st, r, () => { persist(r); drawPanel(); });
      if (x === 'regen' && await confirmBox('توليد ورقة جديدة لـ«' + st.name + '» حسب آخر متابعة له؟ ستُمسح درجات أسئلة الورقة الحالية.')) { delete r.pq; r.q = {}; r.subj = {}; persist(r); drawPanel(); drawList(); }
    };
    $('#xrback').onclick = goList;
    $('#xrprev').onclick = () => { if (idx > 0) { st0.sid = navL[idx - 1].id; drawList(); drawPanel(); window.scrollTo(0, 0); } };
    const xn = $('#xrnext'); if (xn) xn.onclick = () => { commitProv(); persist(r); toast('✔️ حُفظ ' + st.name.split(' ')[0]); if (idx < navL.length - 1) { st0.sid = navL[idx + 1].id; drawList(); drawPanel(); window.scrollTo(0, 0); } else drawList(); };
    $('#xrsave').onclick = () => { commitProv(); persist(r); toast('💾 حُفظ اختبار ' + st.name.split(' ')[0] + ' — اختر الطالب التالي من القائمة'); goList(); };
    live();
    /* إذا أُعيد رسم ورقة الطالب نفسه يبقى عرض السورة أو الدرس مفتوحاً كما كان */
    if (st0.view && st0.view.sid === st.id) { const vw = st0.view; const b = vw.k === 'sv' ? $(`[data-sv][data-svq="${vw.qid}"]`, q) : $(`[data-nv="${vw.qid}"]`, q); if (b) (vw.k === 'sv' ? openSV : openNV)(b); else st0.view = null; }
  };
  /* ملء الشاشة: إخفاء الأشرطة العلوية والجانبية، وزر عائم لإظهارها عند الحاجة */
  const setFull = on => { document.body.classList.toggle('xr-full', on); sessionStorage.setItem('xrfull', on ? '1' : ''); let fb = $('#xrfab'); if (on && !fb) { fb = document.createElement('button'); fb.id = 'xrfab'; fb.className = 'btn light no-print'; fb.innerHTML = '⬇️ إظهار الشريط'; fb.onclick = () => setFull(false); document.body.appendChild(fb); } if (!on && fb) fb.remove(); };
  $('#xrfull').onclick = () => setFull(true);
  setFull(sessionStorage.getItem('xrfull') === '1');
  $('#xrc').onchange = e => { st0.cls = e.target.value; st0.sid = ''; render(); };
  const listClick = e => { const b = e.target.closest('[data-sid]'); if (!b) return; openStudent(b.dataset.sid); };
  if (attDone()) $('#xrl').onclick = listClick;
  const xat = $('#xratt'); if (xat) xat.onclick = () => { studs.forEach(s => { const r = getRes(ex.id, s.id); if (r && r.attChecked) { delete r.attChecked; save('results', r); } }); st0.sid = ''; drawPanel(); drawList(); };
  $('#xrabsb').onclick = absDialog; $('#xrabsb2').onclick = absDialog;
  $('#xrgm').onchange = e => { ex.grading = e.target.value; save('exams', ex); toast(ex.grading === 'auto' ? '🤖 الدرجات آلياً: كاملة ويُخصم لكل كلمة خطأ' : '✍️ الدرجات يدوياً'); render(); };
  const xi = $('#xrint'); if (xi) xi.onchange = e => { ex.interactive = e.target.checked; save('exams', ex); pregen(); toast(ex.interactive ? '✔️ يظهر الاختبار في صفحة كل طالب ليحله على جهازه' : 'أُوقف الحل التفاعلي'); };
  const xn = $('#xrnew'); if (xn) xn.onclick = () => examStartDialog(T('exams').filter(e => canAdmin() || (e.classIds || []).some(c => examClasses().some(m => m.id === c))).sort((a, b) => a.date < b.date ? 1 : -1));
  const pa = $('#xrprepall'); if (pa) pa.onclick = () => { studs.forEach(st => { const r = getR(st.id); const p = personalExam(ex, st, r); if (p._changed || !r.prep) { r.prep = 1; r.classId = st.classId; r.date = ex.date; save('results', r); } }); toast('✔️ جُهّزت أوراق ' + toAr(studs.length) + ' طالباً — راجع أي طالب لتعديل ورقته'); drawList(); drawPanel(); };
  const op = $('#xropen'); if (op) op.onclick = async () => { if (!(await confirmBox('فتح الاختبار الآن لرصد الدرجات قبل تاريخه؟'))) return; ex.status = 'open'; save('exams', ex); toast('🔓 فُتح الاختبار'); render(); };
  $('#xrrep').onclick = () => { REP.type = 'examclass'; REP.exam = ex.id; REP.cls = st0.cls; REP.exSub = ''; location.hash = '#/reports'; };
  window.XR_SOFT = () => { drawList(); drawAbs(); };
  drawList(); drawPanel(); drawAbs();
}

/* ===================== 📱 ورقة الاختبار التفاعلية: يحلها الطالب على الجوال أو التاب أو اللاب ===================== */
const nrmA = v => String(v == null ? '' : v).replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s.,،؛:!؟?«»"'()﴿﴾…-]/g, '').toLowerCase();
const isAutoQ = q => q.mode !== 'oral' && q.type !== 'item';
/* قراءة الكتابة باليد وتصحيحها آلياً (حرف أو عدد) */
function hwRead(q, w) { if (typeof HW === 'undefined' || !w) return null; const kind = (bookById((q._s || {}).book) || {}).kind; const exp = String(q.answer || '').split(/[\s(]/)[0];
  try { if (q.seq || kind === 'numbers' || /^[٠-٩0-9]+$/.test(exp)) return HW.readNumber(w, exp); if (q.lines) return null; return HW.readLetter(w, exp); } catch (e) { return null; } }
/* تصحيح تلقائي: يعيد الدرجة، أو null إذا احتاج تصحيح المعلم */
function autoGrade(q, a) {
  if (!isAutoQ(q)) return null;
  if (a == null || a === '' || (Array.isArray(a) && !a.length) || (typeof a === 'object' && !Array.isArray(a) && !Object.keys(a).length)) return 0;
  if (q.pairs) { const ok = q.pairs.filter((p, i) => a[i] != null && nrmA(a[i]) === nrmA(p[1])).length; return r05(q.mark * ok / q.pairs.length); }
  if (q.items && q.type === 'order') { const exp = String(q.answer).split(' ← '); return a.length === exp.length && a.every((x, i) => nrmA(x) === nrmA(exp[i])) ? q.mark : 0; }
  if (q.opts || q.tf) return nrmA(a) === nrmA(q.answer) ? q.mark : 0;
  const cands = [q.answer].concat(String(q.answer || '').split(/[()،,]/)).map(nrmA).filter(Boolean);
  if (cands.includes(nrmA(a))) return q.mark;
  return q.lines || q.dictate ? null : 0;
}
const ansText = (q, a) => a == null || a === '' ? '—' : q.pairs ? q.pairs.map((p, i) => p[0] + ' ← ' + (a[i] || '؟')).join('، ') : Array.isArray(a) ? a.join(' ← ') : String(a);
const LETTERS_KP = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' ');
const DIGITS_KP = '١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩ ٠'.split(' ');
/* الكتابة باليد تُحفظ خطوطاً مختصرة (لا صورة) لتبقى خفيفة */
const strokesSVG = (w, h = 70) => w ? `<svg viewBox="0 0 100 75" style="height:${h}px;background:#fff;border:1px solid #dde;border-radius:8px;vertical-align:middle">${String(w).split('|').map(sg => sg.trim().split(' ').length === 1 ? `<circle cx="${sg.split(',')[0]}" cy="${sg.split(',')[1]}" r="2.2" fill="#1d3d8f"/>` : `<polyline points="${sg}" fill="none" stroke="#1d3d8f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>` : '';
function drawPad(cv, init, onChange) {
  const ctx = cv.getContext('2d'); let S2 = init ? String(init).split('|').map(sg => sg.split(' ').map(p => p.split(',').map(Number))) : []; let cur = null;
  const fit = () => { const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.width * 2 * .75; paint(); };
  const paint = () => { ctx.clearRect(0, 0, cv.width, cv.height); ctx.strokeStyle = '#1d3d8f'; ctx.lineWidth = cv.width / 38; ctx.lineCap = ctx.lineJoin = 'round'; const k = cv.width / 100;
    ctx.save(); ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, cv.height * .66); ctx.lineTo(cv.width, cv.height * .66); ctx.stroke(); ctx.restore();
    S2.forEach(sg => { ctx.beginPath(); if (sg.length === 1) { ctx.fillStyle = '#1d3d8f'; ctx.arc(sg[0][0] * k, sg[0][1] * k, ctx.lineWidth * .6, 0, 7); ctx.fill(); return; } sg.forEach(([x, y], i) => i ? ctx.lineTo(x * k, y * k) : ctx.moveTo(x * k, y * k)); ctx.stroke(); }); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 100), Math.round((e.clientY - r.top) / r.width * 100)]; };
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = [pt(e)]; S2.push(cur); paint(); };
  cv.onpointermove = e => { if (!cur) return; const p = pt(e), l = cur[cur.length - 1]; if (Math.abs(p[0] - l[0]) + Math.abs(p[1] - l[1]) >= 2) { cur.push(p); paint(); } };
  cv.onpointerup = cv.onpointercancel = () => { if (cur) { cur = null; onChange(enc()); } };
  const enc = () => S2.length ? S2.map(sg => sg.map(p => p.join(',')).join(' ')).join('|') : '';
  fit(); return { clear: () => { S2 = []; paint(); onChange(''); }, undo: () => { S2.pop(); paint(); onChange(enc()); } };
}
/* الدرجات الآلية للقرآن: درجة السؤال ÷ عدد كلمات السورة/الآيات، ويُخصم لكل كلمة خطأ */
let CUR_EX = null;
/* التحضير المسبق: الاختبار «قيد التحضير» حتى تاريخه (أو حتى يفتحه المعلم)، تُجهَّز فيه أوراق الطلاب وتُعدَّل دون رصد */
const examOpen = ex => !ex || ex.status !== 'prep' || todayISO() >= ex.date;
const autoGrading = () => ((CUR_EX && CUR_EX.grading) || S.settings.examGrading || 'auto') === 'auto'; // الافتراضي: آلي
function qRange(q) { if (q.key && /^s\d+$/.test(q.key)) { const s = +q.key.slice(1); return { s, a1: 1, a2: Q.count(s) }; } if (q.s) return { s: +q.s, a1: +q.a1 || 1, a2: +q.a2 || Q.count(+q.s) }; return null; }
function wordsIn(rg) { const t = ayahTextAvailable(rg.s); if (!t) return 0; let n = 0; for (let a = rg.a1; a <= rg.a2; a++) n += String(t[a - 1] || '').trim().split(/\s+/).filter(Boolean).length; return n; }
function autoQuranMark(q, errs) { const rg = qRange(q); if (!rg) return null; const W = wordsIn(rg); if (!W) return null; const n = (errs || []).filter(e => +e.s === rg.s && +e.a >= rg.a1 && +e.a <= rg.a2).length; return { W, n, per: q.mark / W, g: Math.max(0, Math.round((q.mark - n * q.mark / W) * 4) / 4) }; }
/* النورانية في الاختبار: عرض الدرس كالسورة، والمعلم يحدد ما يُختبر فيه (أخضر) ويعلّم الخطأ (أحمر) */
const qNoorLesson = q => q._nl || (q.key && /^n\d+$/.test(q.key) ? +q.key.slice(1) : 0);
/* معرفة درس النورانية الذي جاء منه السؤال (لكل أنواع الأسئلة) */
function tagNoorLessons(sub) { if (!sub || sub.book !== 'noor' || !window.NOORANIA) return; const ls = (sub.lessons || []).map(k => +String(k).replace(/^n/, '')).filter(Boolean); const nz = v => String(v || '').replace(/[\u064B-\u0652\u0670\s]/g, '');
  (sub.questions || []).forEach(q => { if (q.key || q._nl) return; let n = q._li != null && ls[q._li] ? ls[q._li] : 0;
    if (!n) { const probe = [].concat(q.items || [], q.opts ? [q.answer] : [], (String(q.text).match(/«([^»]+)»/) || [])[1] || [], q.dictate || [], q.answer || []).map(nz).filter(Boolean); n = ls.find(l => (NOORANIA[l - 1].items || []).some(it => probe.includes(nz(it)))) || ls[0] || 0; }
    if (n) q._nl = n; }); }
/* زاد الطفل: نص الإجابة (الحديث أو الذكر أو جواب السؤال) كلمةً كلمة */
/* نص بند زاد الطفل (الذكر أو الحديث أو العقيدة أو الآداب) ليُعرض ويُعلَّم الخطأ عليه كلمة كلمة */
const ZADTXT = {};
function zadItemText(key) { if (key in ZADTXT) return ZADTXT[key]; let t = ''; try { const ZL = bookLessons(bookById('zad')); const l = ZL.find(x => x.key === key); if (l && l.cat !== 'zadact') { const qa = zadItemQAs(l, ZL); const full = qa.find(x => x.full); if (full) t = full.full; else if (l.cat === 'aqeedah') t = (qa[0] || {}).a || ''; else t = qa.map(x => x.a).filter(Boolean).filter((v, i, A) => A.indexOf(v) === i).join(' ، '); } } catch (e) {} return (ZADTXT[key] = t); }
function zadWords(q) { if (q.type === 'item') { const t = q.key ? zadItemText(q.key) : ''; const w = t.split(/\s+/).filter(x => x && !/^[،,.:؛\-—]+$/.test(x)); return w.length ? w : null; }
  if (q.tf || q.answer == null) return null; const t = String(q.answer).trim(); if (!t || t === '✓' || t === '✗') return null; const w = t.split(/\s+/).filter(Boolean); return w.length >= 1 ? w : null; }
function noorCells(q) { if (q._zad) { const w = zadWords(q); return w ? { items: w, lines: [w.length], l0: 1, title: q.type === 'item' ? q.text : '', all: true, zad: true } : null; } const n = qNoorLesson(q); if (n && window.NOORANIA && NOORANIA[n - 1]) { const L = NOORANIA[n - 1]; return { items: L.items, lines: L.lines || [L.items.length], l0: L.l0 || 1, title: L.title }; } if (q.items && q.items.length) return { items: q.items, lines: [q.items.length], l0: 1, title: '' }; return null; }
function noorSelOf(r, q, firstQid) { r.noorSel = r.noorSel || {}; if (r.noorSel[q.id]) return r.noorSel[q.id]; const c = noorCells(q); return c && (c.all || qNoorLesson(q) === firstQid || !qNoorLesson(q)) ? c.items.map((_, i) => i) : []; } // الدرس الأول كاملاً
function autoNoorMark(q, r, firstQid) { const c = noorCells(q); if (!c) return null; const sel = noorSelOf(r, q, firstQid); const errs = ((r.noorErr || {})[q.id] || []); const base = sel.length || c.items.length; return { W: base, n: errs.length, per: q.mark / base, g: Math.max(0, Math.round((q.mark - errs.length * q.mark / base) * 4) / 4), sel: sel.length }; }
/* أخطاء الطالب بعد الاختبار: كل سؤال لم يأخذ درجته كاملة، وإجابته، والصواب، وأخطاء التسميع */
function examErrorsHTML(pex, st, r, compact) {
  if (!r || r.absent) return ''; r.q = r.q || {}; let n = 0, rows = '';
  pex.subjects.forEach(s => (s.questions || []).forEach(q => { n++; const g = r.q[q.id]; const a = r.ans ? r.ans[q.id] : null; const w = r.ans ? r.ans[q.id + '@w'] : null;
    if (g == null || g === '' || +g >= q.mark) return;
    rows += `<tr><td>${toAr(n)}</td><td class="r">${s.icon} ${esc(q.text)}${q.emo ? `<div style="font-size:34px">${q.emo}</div>` : ''}</td><td class="r" style="color:#c0392b">${a != null && a !== '' ? esc(ansText(q, a)) : ''}${w ? strokesSVG(w, 54) : ''}${(a == null || a === '') && !w ? '<span class="muted">—</span>' : ''}</td><td class="r" style="color:#2c7a28">${esc(q.answer || '—')}</td><td><b style="color:${+g > 0 ? '#d9a21b' : '#c0392b'}">${toAr(g)}</b> / ${toAr(q.mark)}</td></tr>`; }));
  const QE = (r.quran && r.quran.newErrs) || []; const by = {}; QE.forEach(e => { (by[e.s] = by[e.s] || []).push(e); });
  const qh = Object.keys(by).length ? `<div class="xr-qerr">${Object.entries(by).map(([sn, es]) => `<div><b>📖 سورة ${Q.names[sn - 1]}:</b> ${es.map(e => `<span class="chip red">«${esc(e.word || '')}» آية ${toAr(e.a)}</span>`).join(' ')}</div>`).join('')}</div>` : '';
  /* كلمات النورانية وزاد الطفل التي أخطأ فيها */
  let nh = ''; try { pex.subjects.forEach(s => (s.questions || []).forEach(q => { const e = (r.noorErr || {})[q.id] || []; if (!e.length || typeof noorCells !== 'function') return; const c = noorCells(q); if (!c) return; nh += `<div><b>${s.icon} ${esc(c.title || q.text || s.name)}:</b> ${e.map(i => `<span class="chip red">«${esc(c.items[i] || '')}»</span>`).join(' ')}</div>`; })); } catch (x) {}
  const qh2 = qh + (nh ? `<div class="xr-qerr">${nh}</div>` : '');
  if (!rows && !qh2) return compact ? '' : '<div class="card empty"><span class="e">🌟</span>لا أخطاء — أحسن الطالب في جميع الأسئلة المصححة</div>';
  return `${rows ? `<table class="tbl"><tr><th>م</th><th>السؤال</th><th>إجابة الطالب</th><th>الإجابة الصحيحة</th><th>الدرجة</th></tr>${rows}</table>` : ''}${qh ? `<div class="small" style="margin:8px 0 4px;font-weight:700">أخطاء التسميع:</div>${qh}` : ''}${nh ? `<div class="small" style="margin:8px 0 4px;font-weight:700">أخطاء القراءة (النورانية وزاد الطفل):</div><div class="xr-qerr">${nh}</div>` : ''}`;
}
/* كل اختبارات الطالب محفوظة: درجته في كل اختبار وأخطاؤه وورقته */
function studentExamsHistory(st) {
  const L = T('results').filter(x => x.studentId === st.id).map(x => ({ r: x, ex: byId('exams', x.examId) })).filter(x => x.ex).sort((a, b) => a.ex.date < b.ex.date ? 1 : -1);
  const m = modal({ title: '📚 اختبارات ' + esc(st.name), wide: true, body: L.length ? `<table class="tbl"><tr><th>التاريخ</th><th>الاختبار</th><th>الدرجة</th><th>التقدير</th><th></th></tr>${L.map(({ r, ex }, i) => { examTotals(ex); const t = resTotals(ex, r); return `<tr><td>${fmtDate(ex.date)}</td><td class="r">${EXAM_KIND_ICON[ex.kind] || '📝'} ${esc(ex.title)}</td><td>${r.absent ? '<span class="chip red">غائب</span>' : t.pct != null ? `<b>${toAr(t.total)}</b> / ${toAr(personalExam(ex, st, r, true).total)}` : '—'}</td><td>${t.pct != null && !r.absent ? `<span style="color:${gradeColor(t.pct)};font-weight:700">${examGrade(t.pct)}</span>` : ''}</td><td style="white-space:nowrap"><button class="btn sm light" data-he="${i}">❌ الأخطاء</button><button class="btn sm light" data-hp="${i}">📄 الورقة</button><a class="btn sm ghost" href="#/exams/run/${ex.id}">🎯</a></td></tr>`; }).join('')}</table>` : '<div class="card empty"><span class="e">📝</span>لا توجد اختبارات لهذا الطالب بعد</div>', foot: false });
  m.body.onclick = e => { const a = e.target.closest('a'); if (a) return m.close(); const b = e.target.closest('[data-he],[data-hp]'); if (!b) return; const it = L[+(b.dataset.he || b.dataset.hp)]; const pex = personalExam(it.ex, st, it.r, true);
    if (b.dataset.he != null) showExamErrors(pex, st, it.r); else modal({ title: '📄 ' + esc(it.ex.title) + ' — ' + esc(st.name), wide: true, body: `<div style="background:#fff;border-radius:12px;padding:10px">${examPaperHTML(pex, { student: st, res: it.r })}</div>`, foot: exportBar(() => examPaperHTML(pex, { student: st, res: it.r }), it.ex.title + ' - ' + st.name) }); };
  return m;
}
function showExamErrors(pex, st, r) { return modal({ title: '❌ أخطاء ' + esc(st.name) + ' — ' + esc(pex.title), wide: true, body: `<div class="report">${examErrorsHTML(pex, st, r)}</div>`, foot: exportBar(() => `<div class="report">${repHeader('أخطاء الطالب في ' + pex.title, esc(st.name))}${examErrorsHTML(pex, st, r)}</div>`, 'أخطاء ' + st.name) }); }
/* نطق الإملاء بوضوح: أسماء الحروف بدل رسمها، والحركات بأسمائها، والحروف المقطعة بأسمائها القرآنية، وأوضح صوت عربي في الجهاز */
const AR_LNAME = { 'ا': 'ألف', 'أ': 'ألف', 'إ': 'ألف', 'آ': 'ألف ممدودة', 'ء': 'همزة', 'ب': 'باء', 'ت': 'تاء', 'ث': 'ثاء', 'ج': 'جيم', 'ح': 'حاء', 'خ': 'خاء', 'د': 'دال', 'ذ': 'ذال', 'ر': 'راء', 'ز': 'زاي', 'س': 'سين', 'ش': 'شين', 'ص': 'صاد', 'ض': 'ضاد', 'ط': 'طاء', 'ظ': 'ظاء', 'ع': 'عين', 'غ': 'غين', 'ف': 'فاء', 'ق': 'قاف', 'ك': 'كاف', 'ل': 'لام', 'م': 'ميم', 'ن': 'نون', 'ه': 'هاء', 'ة': 'تاء مربوطة', 'و': 'واو', 'ي': 'ياء', 'ى': 'ألف مقصورة', 'لا': 'لام ألف' };
const MUQ = { 'ا': 'ألِفْ', 'ل': 'لامْ', 'م': 'ميمْ', 'ص': 'صادْ', 'ر': 'را', 'ك': 'كافْ', 'ه': 'ها', 'ي': 'يا', 'ع': 'عَيْنْ', 'ط': 'طا', 'س': 'سينْ', 'ح': 'حا', 'ق': 'قافْ', 'ن': 'نونْ' };
const HARAKA = { '\u064E': 'مفتوحة', '\u064F': 'مضمومة', '\u0650': 'مكسورة', '\u0652': 'ساكنة', '\u064B': 'بتنوين الفتح', '\u064C': 'بتنوين الضم', '\u064D': 'بتنوين الكسر', '\u0651': 'مشددة' };
function dictSpeech(t) {
  t = String(t || '').trim(); const base = t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\s+/g, '');
  if (/^حرف\s/.test(t)) return t; // «حرف الثاء» واضح كما هو
  if (/\u0653/.test(t) || /^[المصركهيعطسحقن]{1,5}$/.test(base) && /[\u0653]/.test(t)) return t.split(/\s+/).map(w => w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').split('').map(c => MUQ[c] || AR_LNAME[c] || c).join('، ')).join('، ') ; // الحروف المقطعة: كاف، ها، يا، عين، صاد
  if (base.length === 1 || base === 'لا') { const nm = AR_LNAME[base] || base; const hs = [...t].map(c => HARAKA[c]).filter(Boolean); return hs.length ? `${t} ... حرف ال${nm} ${hs.join(' ')} ... ${t}` : `حرف ال${nm} ... حرف ال${nm}`; }
  return `${t} ... ${t}`; // الكلمة تُكرر مرتين
}
let AR_VOICE = null;
function pickArVoice() { try { const V = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)); if (!V.length) return null; const pref = [/google/i, /maged|majed|tarik|hamed|naayf|shakir|zariyah|hoda|laila|salma|amina|mariam/i, /ar-SA/i, /enhanced|premium|neural|natural/i]; let best = V[0], sc = -1; V.forEach(v => { let k = 0; pref.forEach((re, i) => { if (re.test(v.name) || re.test(v.lang)) k += 4 - i; }); if (v.localService === false) k += 1; if (k > sc) { sc = k; best = v; } }); return best; } catch (e) { return null; } }
try { speechSynthesis.onvoiceschanged = () => { AR_VOICE = pickArVoice(); }; AR_VOICE = pickArVoice(); } catch (e) {}
function speakAr(t, slow) { try { if (!('speechSynthesis' in window)) throw 0; speechSynthesis.cancel(); AR_VOICE = AR_VOICE || pickArVoice();
    String(dictSpeech(t)).split(' ... ').forEach((part, i, all) => { const u = new SpeechSynthesisUtterance(part); u.lang = AR_VOICE ? AR_VOICE.lang : 'ar-SA'; if (AR_VOICE) u.voice = AR_VOICE; u.rate = slow ? .5 : .72; u.pitch = 1; u.volume = 1; speechSynthesis.speak(u); if (i < all.length - 1) { const p = new SpeechSynthesisUtterance(' '); p.rate = .3; p.volume = 0; speechSynthesis.speak(p); } });
    if (!AR_VOICE) toast('لا يوجد صوت عربي مثبت في هذا الجهاز — قد يكون النطق غير واضح'); } catch (e) { toast('النطق غير مدعوم في هذا الجهاز'); } }

function examPlayer(pex, st, r, onSubmit) {
  const QS = pex.subjects.flatMap(s => (s.questions || []).map(q => Object.assign({ _s: s }, q)));
  if (!QS.length) return toast('لا توجد أسئلة في هذه الورقة');
  const A = JSON.parse(JSON.stringify(r.ans || {})); let i = 0; let selL = null;
  /* حفظ تقدّم الطالب على الجهاز أولاً بأول حتى لا يبدأ من جديد إذا أُغلقت الشاشة */
  const DK = 'tz_xpl_' + pex.id + '_' + st.id; let done = false;
  try { const d = JSON.parse(localStorage.getItem(DK) || 'null'); if (d && d.A && !r.selfDone) { Object.assign(A, d.A); i = Math.min(+d.i || 0, QS.length - 1); if (Object.keys(d.A).length) setTimeout(() => toast('↩️ أكمل من حيث توقفت — حُفظت إجاباتك السابقة'), 300); } } catch (e) {}
  const saveDraft = () => { if (done) return; try { localStorage.setItem(DK, JSON.stringify({ A, i, t: Date.now() })); } catch (e) {} };
  const COL = ['#2a9d8f', '#e76f51', '#7b5ea7', '#e9a23b', '#3a86ff', '#d1495b'];
  const m = modal({ title: '📱 ' + esc(pex.title) + ' — ' + esc(st.name), wide: true, body: '<div id="xpl"></div>', foot: false });
  m.el.classList.add('xplay'); m.el.dataset.lock = '1';
  /* حماية التابلت: ملء الشاشة (فتحتاج حركة الحافة سحبتين للخروج)، ومنع السحب والتكبير والسحب للتحديث داخل الاختبار */
  const fsOn = () => { try { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock(screen.orientation.type).catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {} };
  fsOn(); document.body.classList.add('xplay-on');
  const tBlock = e => { if (e.touches && e.touches.length > 1) e.preventDefault(); };
  m.el.addEventListener('touchstart', tBlock, { passive: false }); m.el.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.target.closest('canvas,.xpl-pad')) e.preventDefault(); }, { passive: false });
  m.el.addEventListener('gesturestart', e => e.preventDefault()); m.el.addEventListener('contextmenu', e => e.preventDefault());
  const onVis = () => { if (!document.hidden && document.body.contains(m.el) && !done) { saveDraft(); toast('↩️ رجعت للاختبار — إجاباتك محفوظة'); setTimeout(fsOn, 50); } };
  document.addEventListener('visibilitychange', onVis);
  m.el.addEventListener('pointerdown', () => { if (!done && !document.fullscreenElement) fsOn(); });
  const mClose0 = m.close; m.close = () => { document.removeEventListener('visibilitychange', onVis); document.body.classList.remove('xplay-on'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} mClose0(); };
  /* لا يُغلق بلمس خارج الشاشة ولا بزر الرجوع؛ زر ✕ يسأل أولاً ويحفظ ما حُلّ */
  const xb = $('[data-close]', m.el); xb.onclick = async () => { if (done) return m.close(); saveDraft(); if (await confirmBox('هل تريد الخروج من الاختبار التفاعلي؟ إجابات الطالب محفوظة، ويكمل من حيث توقف عند فتحه مرة أخرى.', 'خروج', false)) m.close(); };
  const PLM = {};
  const hasAns = x => (A[x.id] != null && A[x.id] !== '' && !(Array.isArray(A[x.id]) && !A[x.id].length)) || !!A[x.id + '@w'];
  const draw = () => {
    saveDraft(); const q = QS[i]; const a = A[q.id]; const answered = QS.filter(x => isAutoQ(x) && hasAns(x)).length;
    let w = '';
    if (!isAutoQ(q)) w = `<div class="xp-oral">🎤 هذا سؤال شفهي — يُجيب عنه الطالب أمام المعلم</div>`;
    else if (q.pairs) { const R = q.right; w = `<div class="small muted" style="text-align:center;margin-bottom:6px">اضغط على عنصر من اليمين ثم على ما يناسبه من اليسار</div><div class="xp-match"><div>${q.pairs.map((p, k) => { const c = a && a[k] != null ? COL[k % COL.length] : ''; return `<button type="button" class="xp-opt ${selL === k ? 'sel' : ''}" data-ml="${k}" style="${c ? `border-color:${c};background:${c}22` : ''}">${esc(p[0])}</button>`; }).join('')}</div><div>${R.map(v => { const k = a ? Object.keys(a).find(x => a[x] === v) : null; const c = k != null ? COL[k % COL.length] : ''; return `<button type="button" class="xp-opt" data-mr="${esc(v)}" style="${c ? `border-color:${c};background:${c}22` : ''}">${esc(v)}</button>`; }).join('')}</div></div>`; }
    else if (q.items && q.type === 'order') { const seq = a || []; w = `<div class="small muted" style="text-align:center">اضغط على السور بالترتيب الصحيح</div><div class="xp-opts">${q.items.map(v => { const n = seq.indexOf(v); return `<button type="button" class="xp-opt ${n >= 0 ? 'sel' : ''}" data-ord="${esc(v)}">${n >= 0 ? '<b>' + toAr(n + 1) + '</b> ' : ''}${esc(v)}</button>`; }).join('')}</div><div style="text-align:center"><button type="button" class="btn sm ghost" data-ordx>↺ من جديد</button></div>`; }
    else if (q.opts || q.tf) { const O = q.tf ? ['✓', '✗'] : q.opts; w = `<div class="xp-opts ${q.bigOpts || q.tf ? 'big' : ''}">${O.map(v => `<button type="button" class="xp-opt ${a === v ? 'sel' : ''}" data-op="${esc(v)}">${esc(v)}</button>`).join('')}</div>`; }
    else if (q.seq || q.box || (q.dictate && !q.lines)) { const kd = (bookById(q._s.book) || {}).kind; const KP = q.seq || kd === 'numbers' ? DIGITS_KP : LETTERS_KP; const mode = PLM[q.id] || 'draw';
      w = `${q.dictate ? `<div style="text-align:center;margin-bottom:8px"><button type="button" class="btn gold" data-say="${esc(q.dictate)}">🔊 استمع</button> <button type="button" class="btn light" data-say="${esc(q.dictate)}" data-slow>🐢 ببطء</button></div>` : ''}${q.seq ? `<div class="xp-seq">${q.seq.map(v => v == null ? `<span class="xp-hole">${esc(a || '؟')}</span>` : `<span>${esc(v)}</span>`).join('')}</div>` : ''}
        <div class="xp-tabs"><button type="button" class="${mode === 'draw' ? 'on' : ''}" data-plm="draw">✍️ اكتب بإصبعك</button><button type="button" class="${mode === 'keys' ? 'on' : ''}" data-plm="keys">${KP === DIGITS_KP ? '🔢 اختر الرقم' : '🔤 اختر الحرف'}</button></div>
        ${mode === 'draw' ? `<div class="xp-pad"><canvas data-pad></canvas><div class="row" style="justify-content:center;gap:6px;margin-top:6px"><button type="button" class="btn sm light" data-padu>↶ تراجع</button><button type="button" class="btn sm light" data-padc>🧽 مسح</button></div></div>`
          : `${q.seq ? '' : `<div class="xp-show">${esc(a || '')}<span class="muted">${a ? '' : '…'}</span></div>`}<div class="xp-kp">${KP.map(k => `<button type="button" data-kp="${k}">${k}</button>`).join('')}<button type="button" data-kp="⌫" class="del">⌫</button></div>`}`; }
    else w = `${q.dictate ? `<div style="text-align:center;margin-bottom:8px"><button type="button" class="btn gold" data-say="${esc(q.dictate)}">🔊 استمع</button> <button type="button" class="btn light" data-say="${esc(q.dictate)}" data-slow>🐢 ببطء</button></div>` : ''}${q.lines ? `<textarea class="inp xp-in" data-in rows="3" placeholder="اكتب إجابتك هنا">${esc(a || '')}</textarea>` : `<input class="inp xp-in" data-in value="${esc(a || '')}" placeholder="اكتب الإجابة" style="max-width:260px;margin:auto;display:block;text-align:center;font-size:28px">`}`;
    $('#xpl', m.el).innerHTML = `<div class="xp-top"><span>${q._s.icon} ${esc(q._s.name)}</span><span style="flex:1"></span><span>سؤال <b>${toAr(i + 1)}</b> من ${toAr(QS.length)}</span></div>
      <div class="xp-dots">${QS.map((x, k) => `<i class="${k === i ? 'on' : hasAns(x) ? 'done' : ''}" data-go="${k}"></i>`).join('')}</div>
      <div class="xp-q"><div class="xp-txt ${q.quranText ? 'qq' : ''}">${esc(q.text)}</div>${q.emo ? `<div class="xp-emo">${q.emo}</div>` : ''}${q.bigText ? `<div class="xp-emo">${esc(q.bigText)}</div>` : ''}${q.items && q.type !== 'order' ? `<div class="xp-emo" style="font-size:26px">${q.items.map(esc).join(' ، ')}</div>` : ''}${w}</div>
      <div class="xp-nav"><button type="button" class="btn light" data-prev ${i === 0 ? 'disabled' : ''}>➡️ السابق</button><span class="small muted">أجاب عن ${toAr(answered)} من ${toAr(QS.filter(isAutoQ).length)}</span>${i < QS.length - 1 ? '<button type="button" class="btn" data-next>التالي ⬅️</button>' : '<button type="button" class="btn gold" data-done>✅ تسليم الاختبار</button>'}</div>`;
    const cv = $('[data-pad]', m.el); if (cv) { const P = drawPad(cv, A[q.id + '@w'], v => { if (v) A[q.id + '@w'] = v; else delete A[q.id + '@w']; }); $('[data-padc]', m.el).onclick = P.clear; $('[data-padu]', m.el).onclick = P.undo; }
    const inp = $('[data-in]', m.el); if (inp) { inp.oninput = () => { A[q.id] = inp.value; }; if (innerWidth > 700) inp.focus(); }
  };
  m.body.onclick = async e => {
    const q = QS[i]; const t = e.target.closest('button,[data-go]'); if (!t) return;
    if (t.dataset.go != null) { i = +t.dataset.go; selL = null; return draw(); }
    if (t.dataset.op != null) { A[q.id] = t.dataset.op; draw(); if (i < QS.length - 1) setTimeout(() => { i++; draw(); }, 350); return; }
    if (t.dataset.ml != null) { const k = +t.dataset.ml; if (A[q.id] && A[q.id][k] != null) { delete A[q.id][k]; selL = k; } else selL = selL === k ? null : k; return draw(); }
    if (t.dataset.mr != null && selL != null) { A[q.id] = A[q.id] || {}; Object.keys(A[q.id]).forEach(k => { if (A[q.id][k] === t.dataset.mr) delete A[q.id][k]; }); A[q.id][selL] = t.dataset.mr; selL = null; return draw(); }
    if (t.dataset.ord != null) { const s = A[q.id] = A[q.id] || []; const n = s.indexOf(t.dataset.ord); if (n >= 0) s.splice(n, 1); else s.push(t.dataset.ord); return draw(); }
    if (t.dataset.ordx != null) { A[q.id] = []; return draw(); }
    if (t.dataset.say != null) return speakAr(t.dataset.say, t.dataset.slow != null);
    if (t.dataset.plm != null) { PLM[q.id] = t.dataset.plm; return draw(); }
    if (t.dataset.kp != null) { const v = String(A[q.id] || ''); A[q.id] = t.dataset.kp === '⌫' ? v.slice(0, -1) : (q.seq || (q.box && (bookById(q._s.book) || {}).kind === 'letters') ? t.dataset.kp : v + t.dataset.kp); return draw(); }
    if (t.dataset.prev != null && i > 0) { i--; selL = null; return draw(); }
    if (t.dataset.next != null) { i++; selL = null; return draw(); }
    if (t.dataset.done != null) {
      const left = QS.filter(x => isAutoQ(x) && !hasAns(x)).length;
      if (left && !(await confirmBox(`بقي ${toAr(left)} من الأسئلة بلا إجابة. هل تريد التسليم؟`))) return;
      r.ans = A; r.q = r.q || {}; r.subj = r.subj || {}; let review = 0;
      QS.forEach(x => { const typed = A[x.id] != null && A[x.id] !== ''; if (!typed && A[x.id + '@w']) { const hr = hwRead(x, A[x.id + '@w']); if (hr) { A[x.id + '@r'] = hr.ch; r.q[x.id] = hr.ok ? x.mark : 0; } else review++; return; } const g = autoGrade(x, A[x.id]); if (g == null) { if (isAutoQ(x) || A[x.id]) review++; } else r.q[x.id] = g; });
      pex.subjects.forEach(s => { const qs = (s.questions || []).filter(x => r.q[x.id] != null && r.q[x.id] !== ''); if (qs.length) r.subj[s.id] = r05(qs.reduce((a2, x) => a2 + (+r.q[x.id] || 0), 0)); });
      r.selfDone = true; r.selfAt = new Date().toISOString();
      const got = QS.reduce((a2, x) => a2 + (+r.q[x.id] || 0), 0), of = QS.filter(isAutoQ).reduce((a2, x) => a2 + x.mark, 0);
      const okk = await onSubmit(r); if (okk === false) return;
      done = true; delete m.el.dataset.lock; try { localStorage.removeItem(DK); } catch (e) {}
      $('#xpl', m.el).innerHTML = `<div style="text-align:center;padding:30px 10px"><div style="font-size:72px">${of && got / of >= .8 ? '🌟' : '👏'}</div><h2>${of && got / of >= .5 ? 'أحسنت يا ' + esc(st.name.split(' ')[0]) + '!' : 'تم تسليم الاختبار يا ' + esc(st.name.split(' ')[0])}</h2><p style="font-size:20px">درجتك في الأسئلة المصححة تلقائياً: <b>${toAr(r05(got))}</b> من ${toAr(of)}</p>${review ? `<p class="small muted">${toAr(review)} من الأسئلة يصححها المعلم (شفهية أو كتابية).</p>` : ''}<div class="row" style="justify-content:center;gap:8px"><button class="btn light" data-errs-pl>❌ عرض أخطائي</button><button class="btn" data-close-pl>تم ✔️</button></div></div>`;
      $('[data-errs-pl]', m.el).onclick = () => showExamErrors(pex, st, r);
      $('[data-close-pl]', m.el).onclick = () => m.close();
    }
  };
  draw(); return m;
}

/* بطاقة الاختبارات التفاعلية في صفحة الطالب */
function parentInteractiveHTML(s) {
  const L = T('exams').filter(e => e.interactive && examOpen(e) && (e.classIds || []).includes(s.classId)).filter(e => { const r = getRes(e.id, s.id); return !(r && (r.selfDone || (r.examiner && r.pct != null))); });
  if (!L.length) return '';
  return `<div class="card" style="background:linear-gradient(135deg,#fff8e1,#e8f6f3);border:2px solid var(--gold)"><h3 style="margin-top:0">📱 اختبار مطلوب حله</h3>${L.map(e => `<div class="row" style="padding:8px 0;border-bottom:1px dashed var(--line)"><span style="font-size:28px">${EXAM_KIND_ICON[e.kind] || '📝'}</span><div style="flex:1"><b>${esc(e.title)}</b><div class="small muted">${(e.subjects || []).map(x => x.icon + ' ' + esc(x.name)).join(' · ')}</div></div><button class="btn gold" onclick="parentSolve('${e.id}','${s.id}')">✏️ ابدأ الحل</button></div>`).join('')}<div class="small muted" style="margin-top:6px">يحل الطالب الأسئلة على الجوال أو التاب أو اللاب، وتُصحَّح تلقائياً، والشفهية يصححها المعلم.</div></div>`;
}
function parentSolve(eid, sid) {
  const ex = byId('exams', eid), st = byId('students', sid); if (!ex || !st) return;
  examTotals(ex); const r = getRes(eid, sid) || { id: resId(eid, sid), examId: eid, studentId: sid, classId: st.classId, date: ex.date, subj: {}, q: {} };
  const pex = personalExam(ex, st, r);
  examPlayer(pex, st, r, async rr => {
    const t = resTotals(ex, rr); rr.total = t.total; rr.pct = t.pct; rr.grade = t.pct != null ? examGrade(t.pct) : '';
    const tok = new URLSearchParams(location.search).get('p');
    if (S.server && tok) { try { const res = await api('parentExamSubmit', { t: tok, examId: eid, pq: rr.pq, ans: rr.ans, q: rr.q, subj: rr.subj, total: rr.total, pct: rr.pct, grade: rr.grade }); if (!res.ok) { toast(res.error || 'تعذر التسليم'); return false; } } catch (e) { toast('تعذر الاتصال — تحقق من الإنترنت وأعد التسليم'); return false; } }
    const L = S.data.results || (S.data.results = []); const k = L.findIndex(x => x.id === rr.id); if (k >= 0) L[k] = rr; else L.push(rr); if (!S.server) save('results', rr);
    setTimeout(() => { try { if (tok) drawParent($('#app'), st); } catch (e) {} }, 50);
    return true;
  });
}
