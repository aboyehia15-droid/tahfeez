/* ===================== إضافات الاختبارات: نطاق الاختبار حسب متابعة الطالب، ورقة شخصية لكل طالب،
   اختيار الطالب المختبَر، إظهار الورقة لولي الأمر، قفل اختبارات الإدارة، تقرير الاختبارات السريع ===================== */
const SCOPE_MODES = [['pick', '📌 دروس / سور أختارها'], ['progress', '📈 من البداية إلى آخر ما درسه الطالب'], ['fromProgress', '📍 من موضع أحدده إلى آخر ما درسه الطالب'], ['range', '↔️ من … إلى … (أحدده)']];
const isProgScope = s => !!(s && s.scope && ['progress', 'fromProgress'].includes(s.scope.mode));
const isPersonal = ex => (ex.subjects || []).some(isProgScope);
/* الفصول التي يختبر طلابها: المدير والمشرف كل الفصول، ومعلم المتابعة الداخلية فصوله التي يتابعها، والمعلم فصوله */
function examClasses() { if (canAdmin()) return T('classes').slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar')); const m = myClasses().slice(); if (can('follower') && typeof intClasses === 'function') intClasses().forEach(c => { if (!m.some(x => x.id === c.id)) m.push(c); }); return m; }
function canEditExam(ex) { return canEditExams() && (canAdmin() || !(ex && ex.locked)); }

/* ما درسه الطالب من كتاب معيّن حسب سجل المتابعة اليومية */
function studiedKeys(sid, b, upto) {
  const keys = new Set();
  S.data.records.filter(r => r.studentId === sid && (!upto || r.date <= upto)).forEach(r => {
    if (b.kind === 'quran') ['hifz', 'review', 'far'].forEach(k => segs(r[k]).forEach(g => { const a = +g.s1, z = +(g.s2 || g.s1); for (let n = Math.min(a, z); n <= Math.max(a, z); n++) keys.add('s' + n); }));
    else if (b.id === 'noor') { noorSegs(r.noor).forEach(g => keys.add('n' + g.lesson)); ((r.noorRev || {}).lessons || []).forEach(n => keys.add('n' + n)); }
    else if (b.id === 'zad') (r.zad || []).forEach(z => keys.add(z.cat + '_' + z.item));
    else { const x = (r.cur || {})[b.id]; if (x && x.lesson) keys.add('l' + x.lesson); ((((r.curRev || {})[b.id]) || {}).lessons || []).forEach(n => keys.add('l' + n)); }
  });
  return keys;
}
/* الدروس المشمولة حسب نطاق المادة (ولطالب معيّن إن كان النطاق مرتبطاً بمتابعته) */
function scopeKeys(sub, b, sid, upto) {
  const L = bookLessons(b).map(l => l.key); const sc = sub.scope || {}; const ix = k => L.indexOf(k);
  if (sc.mode === 'range') { const a = Math.max(0, ix(sc.from)), z = ix(sc.to) < 0 ? L.length - 1 : ix(sc.to); return L.slice(Math.min(a, z), Math.max(a, z) + 1); }
  if (isProgScope(sub)) {
    const start = sc.mode === 'fromProgress' ? Math.max(0, ix(sc.from)) : 0;
    if (!sid) return L.slice(start);
    const st = studiedKeys(sid, b, upto); let last = -1; L.forEach((k, i) => { if (st.has(k)) last = i; });
    return last < start ? [] : L.slice(start, last + 1);
  }
  return sub.lessons || [];
}
function lessonTitle(b, key) { const l = bookLessons(b).find(x => x.key === key); return l ? l.t : ''; }
function scopeLabel(b, keys) { if (!keys || !keys.length) return ''; const a = lessonTitle(b, keys[0]), z = lessonTitle(b, keys[keys.length - 1]); return keys.length === 1 ? a : 'من ' + a + ' إلى ' + z; }

/* ورقة اختبار خاصة بالطالب: تُولَّد مرة واحدة عند اختباره وتُحفظ مع نتيجته */
function personalExam(ex, st, r, noGen) {
  if (!isPersonal(ex) || !st) return ex;
  const o = JSON.parse(JSON.stringify(ex)); r.pq = r.pq || {}; o._changed = false; o._pers = true;
  o.subjects.forEach(s => {
    if (!isProgScope(s)) return; const b = bookById(s.book); if (!b) return;
    if (!r.pq[s.id] && !noGen) {
      const keys = scopeKeys(s, b, st.id, ex.date);
      if (keys.length) {
        const qs = genQuestions(Object.assign({}, s, { lessons: keys }));
        const tm = {}; (s.questions || []).forEach(q => { if (tm[q.type] == null) tm[q.type] = +q.mark; }); qs.forEach(q => { if (tm[q.type] != null) q.mark = tm[q.type]; });
        { const sm = qs.reduce((a, q) => a + (+q.mark || 0), 0); if (sm && s.total && Math.abs(sm - s.total) > .01) qs.forEach(q => q.mark = Math.max(.5, r05(q.mark * s.total / sm))); }
        const sum = qs.reduce((a, q) => a + (+q.mark || 0), 0);
        if (qs.length && s.total && Math.abs(sum - s.total) > .01) { const q = qs[qs.length - 1]; q.mark = Math.max(.5, r05(q.mark + s.total - sum)); }
        r.pq[s.id] = { lessons: keys, questions: qs }; o._changed = true;
      }
    }
    const p = r.pq[s.id];
    s.lessons = p ? p.lessons : []; s.questions = p ? p.questions : []; s.personal = true; s.scopeText = p ? scopeLabel(b, p.lessons) : 'لا توجد متابعة مسجلة للطالب في هذه المادة';
  });
  examTotals(o); return o;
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
      ${isProgScope(s) ? '<div class="small" style="background:#eef7ff;border-radius:8px;padding:6px 8px;margin-top:6px">💡 يُربط بمتابعة كل طالب: عند اختباره تُولَّد له ورقة خاصة من دروسه حتى آخر ما سُجّل له، بنفس أنواع الأسئلة ودرجاتها. الأسئلة المولّدة هنا نموذج فقط.</div>' : ''}
      ${sc.mode === 'range' ? `<div class="small muted" style="margin-top:4px">${toAr(s.lessons.length)} ${b.kind === 'quran' ? 'سورة' : 'درساً'}</div>` : ''}<div data-scp style="margin-top:6px"></div>`;
    if (sc.mode === 'pick') $('[data-scp]', host).appendChild(multiDrop(b.groups.map(g => ({ name: g.name, items: g.lessons.map(l => ({ key: l.key, t: l.t + (l.p ? ' (ص ' + l.p + ')' : '') })) })), s.lessons, 'الدروس', k => s.lessons = k));
  };
  host.onchange = e => { const t = e.target; if (t.dataset.scm != null) { s.scope = { mode: t.value }; if (t.value === 'pick') s.lessons = []; } if (t.dataset.scf != null) s.scope.from = t.value; if (t.dataset.sct != null) s.scope.to = t.value; if (t.dataset.scm != null || t.dataset.scf != null || t.dataset.sct != null) { e.stopPropagation(); draw(); } };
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
      ${ex ? `<a class="btn sm" href="#/exams/grade/${ex.id}" id="qxg">📝 رصد الدرجات</a><button class="btn sm light" id="qxp">🖨️ طباعة</button>` : ''}</div>
      ${ex ? `<div class="report" id="qxs">${examClassSheet(ex, cid, examShowOpts())}</div>` : '<div class="card empty"><span class="e">📝</span>لا توجد اختبارات لهذا الفصل' + (kind ? ' من هذا النوع' : '') + '</div>'}`;
    $('#qxk', m.el).onchange = e => { kind = e.target.value; sessionStorage.setItem('qxk', kind); draw(); };
    $('#qxe', m.el).onchange = e => { exId = e.target.value; draw(); };
    const g = $('#qxg', m.el); if (g) g.onclick = () => { GRADE_CLS = cid; m.close(); };
    const p = $('#qxp', m.el); if (p) p.onclick = () => openPrint(`<div class="report">${examClassSheet(ex, cid, examShowOpts())}</div>`, ex.title, true);
  };
  draw(); return m;
}
