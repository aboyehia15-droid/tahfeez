/* ===================== شاشات الاختبارات: القائمة، المنشئ، رصد الدرجات، التصحيح الإلكتروني، التقارير ===================== */
const resId = (eid, sid) => eid + '|' + sid;
const getRes = (eid, sid) => byId('results', resId(eid, sid));
function resTotals(ex, r) {
  if (!r) return { total: 0, pct: null, subj: {} };
  if (r.pq && Object.keys(r.pq).length && !ex._pers && typeof isPersonal === 'function') { const st = byId('students', r.studentId); if (st) ex = personalExam(ex, st, r, true); }
  const subj = {}; let total = 0;
  (ex.subjects || []).forEach(s => { let v = r.subj && r.subj[s.id] != null && r.subj[s.id] !== '' ? +r.subj[s.id] : null; if (v == null && r.q) { const qs = (s.questions || []).filter(q => r.q[q.id] != null && r.q[q.id] !== ''); if (qs.length) v = qs.reduce((a, q) => a + (+r.q[q.id] || 0), 0); } subj[s.id] = v; if (v != null) total += v; });
  const any = Object.values(subj).some(v => v != null);
  const pct = r.absent ? 0 : any && ex.total ? total / ex.total * 100 : null;
  return { total: Math.round(total * 4) / 4, pct, subj };
}
/* كل مادة في الاختبار تُعرض وحدها في التقارير (لا مجموع موحّد إذا كان في الاختبار أكثر من مادة) */
const examMulti = ex => (ex.subjects || []).length > 1;
const subPct = (t, sb) => { const v = t.subj[sb.id]; return v != null && sb.total ? v / sb.total * 100 : null; };
function examSubjRows(sid, from, to) { return studentExamRows(sid, from, to).flatMap(({ r, ex }) => { examTotals(ex); const t = resTotals(ex, r); return (ex.subjects || []).map(sb => ({ r, ex, sb, v: t.subj[sb.id], pct: r.absent ? 0 : subPct(t, sb) })); }); }
/* ——— 🗑️ استعادة اختبار محذوف بدرجاته ——— */
function examRestoreDialog() {
  const m = modal({ title: '🗑️ استعادة اختبار محذوف مع درجات الطلاب', body: `<div class="tabs" style="margin-bottom:8px"><button class="tab on" data-rt="trash">من سلة المحذوفات</button><button class="tab" data-rt="copy">من نسخة سابقة لملف البيانات</button></div><div id="rtb"></div>` });
  const box = $('#rtb', m.el);
  const listHTML = (L, src) => L.length ? `<div class="small muted" style="margin-bottom:6px">اختر الاختبار ثم اضغط «استعادة» — يرجع الاختبار ودرجات طلابه كما كانت.</div>${L.map(e => `<label class="card" style="display:flex;gap:8px;align-items:flex-start;margin:5px 0;padding:8px 10px;cursor:pointer"><input type="checkbox" class="rtck" value="${esc(e.id)}" style="margin-top:4px"><span style="flex:1"><b>${EXAM_KIND_ICON[e.kind] || '📝'} ${esc(e.title)}</b> <span class="small muted">${e.date ? fmtDate(e.date, false) : ''}</span><br><span class="small">${esc(e.subjects.join(' · '))} — ${esc(e.classes.join('، '))}</span><br><span class="chip">${toAr(e.results)} درجة طالب محفوظة</span>${e.by ? ` <span class="small muted">حذفه: ${esc(e.by)}${e.at ? ' — ' + esc(String(e.at).slice(0, 16).replace('T', ' ')) : ''}</span>` : ''}</span></label>`).join('')}<button class="btn" id="rtgo" style="margin-top:6px">♻️ استعادة المحدد</button>` : `<div class="card empty"><span class="e">📭</span>${src === 'trash' ? 'لا توجد اختبارات في سلة المحذوفات.<br><small>السلة تحفظ ما يُحذف من الآن فصاعداً. للاختبارات المحذوفة قبل اليوم استخدم «من نسخة سابقة لملف البيانات».</small>' : 'لا توجد في النسخة اختبارات محذوفة من الملف الحالي.'}</div>`;
  const doRestore = async (action, extra) => { const ids = $$('.rtck:checked', box).map(x => x.value); if (!ids.length) return toast('اختر اختباراً'); $('#rtgo', box).disabled = true; const r = await api(action, Object.assign({ examIds: ids }, extra)); if (r && r.ok) { await pull(true); toast(`♻️ استُعيد ${toAr(r.exams)} اختبار و${toAr(r.results)} درجة طالب`); m.close(); render(); } else { toast('⚠️ ' + ((r && r.error) || 'تعذرت الاستعادة')); $('#rtgo', box).disabled = false; } };
  const showTrash = async () => { box.innerHTML = '<div class="card empty">⏳ جارٍ التحميل…</div>'; const r = await api('trashList', {}); if (!r || !r.ok) { box.innerHTML = `<div class="card empty">⚠️ ${esc((r && r.error) || 'تعذر الاتصال')}</div>`; return; } box.innerHTML = listHTML(r.list, 'trash'); const g = $('#rtgo', box); if (g) g.onclick = () => doRestore('trashRestore'); };
  const showCopy = () => { box.innerHTML = `<div class="card" style="background:#fffbea;padding:10px"><b>للاختبار المحذوف قبل اليوم (من سجل إصدارات جوجل):</b><ol class="small" style="margin:6px 0;padding-inline-start:18px;line-height:1.9"><li>افتح ملف بيانات المنصة في Google Drive (جدول البيانات).</li><li>من القائمة: <b>ملف ← سجل الإصدارات ← عرض سجل الإصدارات</b>.</li><li>اختر إصداراً <b>قبل وقت الحذف</b>، ثم من ⋮ بجانبه اختر <b>«إنشاء نسخة»</b> (لا تختر «استعادة» حتى لا يضيع ما سُجّل بعد ذلك).</li><li>افتح النسخة وانسخ رابطها والصقه هنا.</li></ol></div><div class="field"><label>رابط النسخة</label><input class="inp" id="rturl" dir="ltr" placeholder="https://docs.google.com/spreadsheets/d/..."></div><button class="btn" id="rtfind">🔍 البحث عن الاختبارات المحذوفة</button><div id="rtl" style="margin-top:8px"></div>`;
    $('#rtfind', box).onclick = async () => { const url = $('#rturl', box).value.trim(); if (!url) return toast('الصق الرابط'); const out = $('#rtl', box); out.innerHTML = '⏳ جارٍ قراءة النسخة…'; const r = await api('restoreFromCopy', { url }); if (!r || !r.ok) { out.innerHTML = `<div class="card empty">⚠️ ${esc((r && r.error) || 'تعذر الاتصال')}</div>`; return; } out.innerHTML = listHTML(r.list, 'copy'); const g = $('#rtgo', box); if (g) g.onclick = () => doRestore('restoreFromCopy', { url }); }; };
  $$('[data-rt]', m.el).forEach(b => b.onclick = () => { $$('[data-rt]', m.el).forEach(x => x.classList.toggle('on', x === b)); b.dataset.rt === 'trash' ? showTrash() : showCopy(); });
  showTrash();
}
function examStudents(ex, cid) { return activeStudents().filter(s => (ex.classIds || []).includes(s.classId) && (!cid || s.classId === cid)).sort((a, b) => a.name.localeCompare(b.name, 'ar')); }
function examRank(ex, sid) { const st = activeStudents().filter(s => s.classId === (byId('students', sid) || {}).classId && (ex.classIds || []).includes(s.classId)); const arr = st.map(s => ({ s, t: resTotals(ex, getRes(ex.id, s.id)) })).filter(x => x.t.pct != null).sort((a, b) => b.t.total - a.t.total); const i = arr.findIndex(x => x.s.id === sid); return i >= 0 ? { rank: i + 1, of: arr.length } : null; }
function canEditExams() { return can('examsCreate') && (canAdmin() || (S.me && S.me.role === 'teacher' && S.settings.teacherExams !== false)); }

/* ——— قائمة الاختبارات ——— */
function viewExams(v, sub, arg) {
  if (sub === 'edit') return examBuilder(v, arg);
  if (sub === 'grade') return examGrading(v, arg);
  if (sub === 'run') return examRun(v, arg);
  const fk = sessionStorage.getItem('exk') || '';
  const my = examClasses().map(c => c.id);
  const mine = T('exams').filter(e => canAdmin() || (e.classIds || []).some(c => my.includes(c)));
  const isTrial = e => (typeof examOpen !== 'function' || examOpen(e)) && !T('results').some(r => r.examId === e.id && (r.absent || resTotals(e, r).pct != null)); // لم يُرصد فيه أي طالب
  const canDel = e => canAdmin() || (S.me && e.createdBy && e.createdBy === S.me.name && !e.locked);
  const list = mine.filter(e => !fk || (fk === 'trial' ? isTrial(e) : e.kind === fk)).sort((a, b) => a.date < b.date ? 1 : -1);
  v.innerHTML = `<div class="page-head"><h2>📝 الاختبارات</h2><span class="sp"></span>${canAdmin() && !isLocal() ? '<button class="btn light" id="xrestore" title="استعادة اختبار حُذف بالخطأ مع درجات طلابه">🗑️ استعادة محذوف</button>' : ''}<button class="btn gold" id="xrunpick" title="إنشاء اختبار سريع حسب ما درسه كل طالب، أو متابعة اختبار موجود، ثم اختبار الطلاب واحداً واحداً">🎯 اختبار الطلاب</button>${canEditExams() ? '<a class="btn" href="#/exams/edit/new" title="صفحة الإعداد المفصّل: المواد وأنواع الأسئلة ودرجاتها وطباعة الورقة">⚙️ إعداد اختبار جديد</a>' : ''}</div>
    <div class="tabs"><button data-k="" class="${!fk ? 'on' : ''}">الكل (${mine.length})</button>${Object.entries(EXAM_KINDS).map(([k, t]) => `<button data-k="${k}" class="${fk === k ? 'on' : ''}">${EXAM_KIND_ICON[k]} ${t.replace('اختبار ', '')}</button>`).join('')}<button data-k="trial" class="${fk === 'trial' ? 'on' : ''}" title="اختبارات لم يُرصد فيها أي طالب (تجريبية)">🧪 بلا درجات (${mine.filter(isTrial).length})</button></div>
    ${list.some(canDel) ? `<div class="row small" style="margin:6px 0"><label class="chip"><input type="checkbox" id="xdall"> تحديد الكل</label><button class="btn sm red" id="xdsel" disabled>🗑️ حذف المحدد</button><span class="muted">حدّد الاختبارات التجريبية أو غير المرغوبة ثم احذفها</span></div>` : ''}
    ${list.length ? `<div class="grid g2">${list.map(e => { examTotals(e); const studs = examStudents(e); const done = studs.filter(s => resTotals(e, getRes(e.id, s.id)).pct != null).length; const avg = studs.map(s => resTotals(e, getRes(e.id, s.id)).pct).filter(x => x != null); const av = avg.length ? avg.reduce((a, b) => a + b, 0) / avg.length : null; return `<div class="card exam-card">
      <div class="row">${canDel(e) ? `<input type="checkbox" class="xdck" value="${e.id}" title="تحديد للحذف" style="width:20px;height:20px">` : ''}<span style="font-size:34.5px">${EXAM_KIND_ICON[e.kind] || '📝'}</span><div style="flex:1"><b style="font-size:18.5px">${esc(e.title)}</b><div class="small muted">${EXAM_KINDS[e.kind] || ''} · ${fmtDate(e.date)}${e.locked ? ' · <span class="chip" title="وضعته الإدارة ولا يعدّله المعلم">🔒 من الإدارة</span>' : ''}${isPersonal(e) ? ' · <span class="chip blue">📈 حسب متابعة كل طالب</span>' : ''}</div></div>${av != null ? `<div class="ring-sm" style="--p:${av};--c:${gradeColor(av)}"><b>${Math.round(av)}%</b></div>` : ''}</div>
      <div class="row small" style="margin:8px 0">${(e.subjects || []).map(s => `<span class="chip">${s.icon} ${esc(s.name)} <b>${toAr(s.total)}</b></span>`).join('')}<span class="chip gold">المجموع ${toAr(e.total)}</span></div>
      <div class="small muted">🏫 ${(e.classIds || []).map(id => esc((byId('classes', id) || {}).name || '')).join('، ') || '—'}${e.createdBy ? ` · 👤 أنشأه: ${esc(e.createdBy)}` : ''}${isTrial(e) ? ' · <span class="chip gray">🧪 لم يُرصد فيه أحد</span>' : ''}${typeof examOpen === 'function' && !examOpen(e) ? ` · <span class="chip gold">🛠️ قيد التحضير — يُفتح ${fmtDate(e.date)}</span>` : ''}</div>
      <div class="row small" style="margin-top:6px"><span>رُصد ${done} من ${studs.length}</span><div class="prog" style="flex:1"><i style="width:${studs.length ? done / studs.length * 100 : 0}%"></i></div></div>
      <div class="row" style="margin-top:10px"><a class="btn sm" href="#/exams/run/${e.id}">🎯 اختبار الطلاب</a><a class="btn sm light" href="#/exams/grade/${e.id}">📋 جدول الدرجات</a><button class="btn sm light" data-paper="${e.id}">📄 النموذج</button><button class="btn sm light" data-ans="${e.id}">✅ الإجابة</button><button class="btn sm light" data-rep="${e.id}">📊 التقرير</button><button class="btn sm wa" data-wa="${e.id}" title="إرسال النتائج">💬</button>${canEditExam(e) ? `<a class="btn sm ghost" href="#/exams/edit/${e.id}">✏️</a><button class="btn sm ghost" data-kind="${e.id}" title="تغيير نوع الاختبار (شهري / فصل أول / فصل ثاني…) دون أي تأثير على الأسئلة والدرجات">🔄 النوع</button>` : ''}${canEditExams() ? `<button class="btn sm ghost" data-copy="${e.id}" title="نسخ">📋</button>` : ''}${canDel(e) ? `<button class="btn sm ghost" data-del="${e.id}" title="حذف الاختبار">🗑️</button>` : ''}</div></div>`; }).join('')}</div>` : `<div class="card empty"><span class="e">📝</span>لا توجد اختبارات بعد${canEditExams() ? '<br><br><a class="btn" href="#/exams/edit/new">➕ إنشاء أول اختبار</a>' : ''}</div>`}`;
  $$('.tabs button', v).forEach(b => b.onclick = () => { sessionStorage.setItem('exk', b.dataset.k); render(); });
  const xrs = $('#xrestore'); if (xrs) xrs.onclick = examRestoreDialog;
  $('#xrunpick').onclick = e => { e.stopPropagation(); examStartDialog(mine.slice().sort((a, b) => a.date < b.date ? 1 : -1)); };
  const delEx = ex => { T('results').filter(r => r.examId === ex.id).forEach(r => remove('results', r.id)); remove('exams', ex.id); };
  const updSel = () => { const n = $$('.xdck:checked', v).length; const b = $('#xdsel'); if (b) { b.disabled = !n; b.textContent = n ? `🗑️ حذف المحدد (${toAr(n)})` : '🗑️ حذف المحدد'; } };
  v.onchange = e => { if (e.target.id === 'xdall') { $$('.xdck', v).forEach(c => c.checked = e.target.checked); updSel(); } else if (e.target.classList.contains('xdck')) updSel(); };
  const xs = $('#xdsel'); if (xs) xs.onclick = async e => { e.stopPropagation(); const ids = $$('.xdck:checked', v).map(c => c.value); if (!ids.length) return; if (!(await confirmBox(`حذف ${toAr(ids.length)} من الاختبارات وكل درجاتها؟ لا يمكن التراجع.`))) return; ids.forEach(id => { const ex = byId('exams', id); if (ex) delEx(ex); }); toast('🗑️ حُذف ' + toAr(ids.length) + ' اختبار'); render(); };
  v.onclick = async e => {
    const t = e.target.closest('button'); if (!t) return; const ex = byId('exams', t.dataset.paper || t.dataset.kind || t.dataset.ans || t.dataset.rep || t.dataset.copy || t.dataset.del || t.dataset.wa);
    if (ex && t.dataset.wa) return waCompose('exam', examStudents(ex).filter(s => getRes(ex.id, s.id)), { ex });
    if (!ex) return;
    if (t.dataset.kind) { const m = modal({ title: '🔄 تغيير نوع الاختبار', body: `<p class="small muted">يتغير النوع والعنوان فقط، وتبقى الأسئلة والطلاب والدرجات المرصودة كما هي.</p><div class="field"><label>النوع الصحيح</label><select class="inp" id="nk">${Object.entries(EXAM_KINDS).map(([k, tt]) => `<option value="${k}" ${ex.kind === k ? 'selected' : ''}>${EXAM_KIND_ICON[k]} ${tt}</option>`).join('')}</select></div><div class="field"><label>عنوان الاختبار</label><input class="inp" id="nt" value="${esc(ex.title)}"></div><div class="row" style="margin-top:10px"><button class="btn" id="nks">💾 حفظ</button></div>` });
      const oldAuto = k => (EXAM_KINDS[k] || '');
      $('#nk', m.el).onchange = e2 => { const nt = $('#nt', m.el); const k2 = e2.target.value; const suffix = k2 === 'monthly' ? ' — ' + hijri(ex.date).replace(/^\S+\s/, '') : ' — ' + curYear() + 'هـ'; if (!nt.value.trim() || Object.values(EXAM_KINDS).some(x => nt.value.startsWith(x))) nt.value = oldAuto(k2) + suffix; };
      $('#nks', m.el).onclick = () => { const k2 = $('#nk', m.el).value; const tt = $('#nt', m.el).value.trim() || ex.title; save('exams', Object.assign({}, ex, { kind: k2, title: tt })); m.close(); sessionStorage.setItem('exk', k2); toast('✅ صار نوع الاختبار: ' + EXAM_KINDS[k2] + ' — والدرجات كما هي'); render(); };
      return; }
    if (t.dataset.paper) showPaper(ex, false);
    if (t.dataset.ans) showPaper(ex, true);
    if (t.dataset.rep) { REP.type = 'exam'; REP.exam = ex.id; location.hash = '#/reports'; }
    if (t.dataset.copy) { const c = JSON.parse(JSON.stringify(ex)); c.id = uid('x'); c.title += ' (نسخة)'; c.date = todayISO(); if (!canAdmin()) { c.locked = false; c.createdBy = S.me ? S.me.name : ''; c.createdRole = S.me ? S.me.role : ''; c.classIds = (c.classIds || []).filter(id => myClasses().some(m => m.id === id)); } save('exams', c); location.hash = '#/exams/edit/' + c.id; }
    if (t.dataset.del && await confirmBox('حذف الاختبار «' + ex.title + '» وكل درجاته؟')) { T('results').filter(r => r.examId === ex.id).forEach(r => remove('results', r.id)); remove('exams', ex.id); render(); }
  };
}

/* ——— منشئ الاختبار ——— */
let EXD = null;
function examBuilder(v, id) {
  const ex0 = id && id !== 'new' ? byId('exams', id) : null;
  if (ex0 ? !canEditExam(ex0) : !canEditExams()) { EXD = null; v.innerHTML = `<div class="page-head"><h2>📝 الاختبار</h2><span class="sp"></span><a class="btn ghost" href="#/exams">↩️ رجوع</a></div><div class="card empty"><span class="e">🔒</span>${ex0 && ex0.locked ? 'هذا الاختبار وضعته الإدارة (المدير أو المشرف) ولا يمكن تعديله — يمكنك رصد الدرجات فقط' : 'إنشاء الاختبارات غير متاح لك'}${ex0 ? `<br><br><a class="btn" href="#/exams/grade/${ex0.id}">📝 رصد الدرجات</a>` : ''}</div>`; return; }
  if (!EXD || EXD._for !== id) {
    const ex = id && id !== 'new' ? byId('exams', id) : null;
    EXD = ex ? JSON.parse(JSON.stringify(ex)) : { id: '', kind: EXAM_KINDS[sessionStorage.getItem('exk')] ? sessionStorage.getItem('exk') : 'monthly', title: '', date: todayISO(), classIds: myClasses().map(c => c.id), subjects: [], total: 100, note: '' };
    EXD._for = id; EXD._target = EXD._target || EXD.total || 100;
  }
  const ex = EXD;
  const autoTitle = () => (EXAM_KINDS[ex.kind] || 'اختبار') + (ex.kind === 'monthly' ? ' — ' + hijri(ex.date).replace(/^\S+\s/, '') : ' — ' + curYear() + 'هـ');
  if (!ex.title) ex.title = autoTitle();
  examTotals(ex);
  v.innerHTML = `<div class="page-head"><h2>${ex.id ? '✏️ تعديل اختبار' : '➕ اختبار جديد'}</h2><span class="sp"></span>${sessionStorage.getItem('xret') && sessionStorage.getItem('xret') === ex.id ? `<a class="btn" href="#/exams/run/${ex.id}" id="xback">↩️ العودة لاختبار الطلاب</a>` : '<a class="btn ghost" href="#/exams" id="xback">🏠 صفحة الاختبارات الرئيسية</a>'}</div>
    <div class="card"><h3>📋 بيانات الاختبار</h3><div class="grid g3">
      <div class="field"><label>نوع الاختبار</label><select class="inp" id="xk">${Object.entries(EXAM_KINDS).map(([k, t]) => `<option value="${k}" ${ex.kind === k ? 'selected' : ''}>${EXAM_KIND_ICON[k]} ${t}</option>`).join('')}</select></div>
      <div class="field"><label>عنوان الاختبار</label><input class="inp" id="xt" value="${esc(ex.title)}"></div>
      <div class="field"><label>التاريخ</label><input class="inp" type="date" id="xd" value="${ex.date}"></div>
      <div class="field"><label>الفصول</label><div id="xcls"></div></div>
      <div class="field"><label>ترتيب الأسئلة</label><select class="inp" id="xord"><option value="seq" ${(ex.qorder || 'seq') === 'seq' ? 'selected' : ''}>📑 بترتيب الدروس والسور (الفاتحة ثم الناس…)</option><option value="rand" ${ex.qorder === 'rand' ? 'selected' : ''}>🔀 عشوائي</option><option value="type" ${ex.qorder === 'type' ? 'selected' : ''}>🗂️ حسب نوع السؤال</option></select></div>
      <div class="field"><label>تعليمات تظهر في ورقة الاختبار (اختياري)</label><input class="inp" id="xn" value="${esc(ex.note || '')}" placeholder="مثال: اقرأ السؤال جيداً…"></div>
      <div class="field"><label>الحل التفاعلي</label><label class="row small" style="padding:8px 0"><input type="checkbox" id="xinter" ${ex.interactive ? 'checked' : ''}> 📱 ورقة تفاعلية يحلها الطالب على الجوال أو التاب أو اللاب</label></div>
      ${canAdmin() ? `<div class="field"><label>صلاحية المعلم</label><label class="row small" style="padding:8px 0"><input type="checkbox" id="xlock" ${ex.locked !== false ? 'checked' : ''}> 🔒 مقفل: يلتزم به المعلم ولا يستطيع تعديله</label></div>` : ''}
      <div class="field"><label>الدرجة الكلية وتوزيعها</label><div class="row"><input class="inp" type="number" id="xtot" value="${ex._target}" style="width:90px"><select class="inp" id="xdist" style="width:auto"><option value="q">بالتساوي على الأسئلة</option><option value="s">بالتساوي على المواد</option></select><button class="btn sm gold" id="xdo">⚖️ توزيع</button></div></div>
    </div></div>
    <div id="xsubs"></div>
    <div class="card" style="text-align:center"><div class="row" style="justify-content:center"><select class="inp" id="xaddb" style="width:auto"><option value="">➕ إضافة مادة / كتاب…</option>${examBooks(ex.classIds).map(b => `<option value="${b.id}">${b.icon} ${esc(b.name)}</option>`).join('')}</select></div></div>
    <div class="card xbar"><div class="row"><b>مجموع درجات الأسئلة: <span id="xsum" style="color:var(--teal);font-size:20.5px">${toAr(ex.total)}</span></b><span class="muted small" id="xsumnote"></span><span style="flex:1"></span>
      <button class="btn light" id="xp">📄 نموذج الاختبار</button><button class="btn light" id="xa">✅ نموذج الإجابة</button><button class="btn" id="xs">💾 حفظ الاختبار</button></div></div>`;
  const cg = [{ name: '', items: T('classes').filter(c => canAdmin() || myClasses().some(m => m.id === c.id)).map(c => ({ key: c.id, t: c.name })) }];
  const fillBooks = () => { const sel = $('#xaddb'); if (sel) sel.innerHTML = '<option value="">➕ إضافة مادة / كتاب…</option>' + examBooks(ex.classIds).map(b => `<option value="${b.id}">${b.icon} ${esc(b.name)}</option>`).join(''); };
  $('#xcls').appendChild(multiDrop(cg, ex.classIds, 'الفصول', k => { ex.classIds = k; fillBooks(); }));
  $('#xk').onchange = e => { const was = ex.title === autoTitle(); ex.kind = e.target.value; if (was || !ex.title) { ex.title = autoTitle(); $('#xt').value = ex.title; } };
  $('#xt').oninput = e => ex.title = e.target.value; $('#xn').oninput = e => ex.note = e.target.value;
  $('#xd').onchange = e => { ex.date = e.target.value; };
  $('#xtot').oninput = e => ex._target = +e.target.value || 0;
  const updSum = () => { examTotals(ex); $('#xsum').textContent = toAr(ex.total); $('#xsumnote').textContent = ex._target && Math.abs(ex._target - ex.total) > .01 ? `(الدرجة الكلية المطلوبة ${ex._target} — اضغط ⚖️ توزيع)` : ''; ex.subjects.forEach(s => { const el = $(`[data-stot="${s.id}"]`); if (el) el.textContent = toAr(s.total); }); };
  $('#xdo').onclick = () => {
    const T0 = +$('#xtot').value || 0; const qs = ex.subjects.flatMap(s => s.questions || []); if (!qs.length) return toast('ولّد الأسئلة أولاً');
    const dist = (list, amount) => { if (!list.length) return; const each = r05(amount / list.length) || .5; list.forEach(q => q.mark = each); const diff = r05(amount - each * list.length); if (diff) list[list.length - 1].mark = Math.max(.5, r05(list[list.length - 1].mark + diff)); };
    if ($('#xdist').value === 's') { const subs = ex.subjects.filter(s => (s.questions || []).length); subs.forEach(s => dist(s.questions, T0 / subs.length)); } else dist(qs, T0);
    drawSubs(); updSum(); toast('✔️ وُزعت ' + T0 + ' درجة');
  };
  $('#xaddb').onchange = e => { const b = bookById(e.target.value); if (!b) return; const types = {}; (QTYPES[b.kind] || []).slice(0, 2).forEach(([t]) => types[t] = { count: 2, mark: 2 }); ex.subjects.push({ id: uid('sb'), book: b.id, name: b.name, icon: b.icon, lessons: [], types, questions: [] }); e.target.value = ''; drawSubs(); updSum(); };
  function drawSubs() {
    const box = $('#xsubs'); box.innerHTML = '';
    ex.subjects.forEach((s, si) => {
      const b = bookById(s.book); if (!b) return;
      const card = document.createElement('div'); card.className = 'card xsub';
      card.innerHTML = `<div class="row" style="margin-bottom:8px"><span style="font-size:30px">${s.icon}</span><b style="font-size:19.5px;flex:1">${esc(s.name)}</b><span class="chip gold">الدرجة: <b data-stot="${s.id}">${toAr(s.total || 0)}</b></span><button class="btn sm ghost" data-rm>✕ حذف المادة</button></div>
        <div class="grid g2"><div class="field"><label>نطاق الاختبار / الدروس المشمولة</label><div data-ld></div></div>
        <div class="field"><label>أنواع الأسئلة وعددها ودرجة السؤال</label><table class="tbl xtypes"><tr><th>النوع</th><th>العدد</th><th>درجة السؤال</th></tr>${(QTYPES[b.kind] || []).map(([t, nm, mode]) => { const c = s.types[t] || {}; return `<tr><td class="r">${nm} <span class="chip ${mode === 'oral' ? 'blue' : 'gray'}" style="font-size:11.5px">${mode === 'oral' ? '🗣️ شفهي' : '✍️ تحريري'}</span></td><td><select class="inp" data-tc="${t}" style="width:70px;padding:4px">${Array.from({ length: 31 }, (_, i) => i).concat([35, 40, 50]).map(n => `<option ${+(c.count || 0) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></td><td><select class="inp" data-tm="${t}" style="width:70px;padding:4px">${[.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10].map(n => `<option value="${n}" ${+(c.mark || 1) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></td></tr>`; }).join('')}</table></div></div>
        <div class="row"><button class="btn gold" data-gen>⚡ توليد الأسئلة</button>${(s.questions || []).length ? '<button class="btn sm ghost" data-regen title="حذف الأسئلة الحالية وتوليدها كلها من جديد">🔁 من جديد</button>' : ''}<span class="small muted">${(s.questions || []).length ? (s.questions.length + ' سؤالاً — يمكنك تعديل أي سؤال أو إجابته أو درجته مباشرة') : 'اختر الدروس وأنواع الأسئلة ثم اضغط توليد'}</span></div>
        <div data-ql style="margin-top:8px"></div>`;
      scopeUI(s, b, $('[data-ld]', card));
      $('[data-rm]', card).onclick = async () => { if (await confirmBox('حذف مادة «' + s.name + '» من الاختبار؟')) { ex.subjects.splice(si, 1); drawSubs(); updSum(); } };
      card.addEventListener('change', e => { const t = e.target; if (t.dataset.tc) { s.types[t.dataset.tc] = s.types[t.dataset.tc] || { mark: 1 }; s.types[t.dataset.tc].count = +t.value; } if (t.dataset.tm) { s.types[t.dataset.tm] = s.types[t.dataset.tm] || { count: 0 }; s.types[t.dataset.tm].mark = +t.value; } });
      const rg = $('[data-regen]', card); if (rg) rg.onclick = () => { s._genL = null; s.questions = []; $('[data-gen]', card).click(); };
      $('[data-gen]', card).onclick = () => { if (!s.lessons.length) return toast('اختر الدروس أولاً'); if (!Object.values(s.types).some(t => +t.count)) return toast('حدد عدد الأسئلة'); s.order = ($('#xord') || {}).value || 'seq'; if ((s.questions || []).length && s._genL) { const prevT = s.questions.reduce((a, q) => a + (+q.mark || 0), 0); s.questions = mergeSubQs(s, b, s.questions, s._genL, s.lessons, prevT); /* إضافة دروس لا تُعيد التوليد من البداية */ const need = {}; Object.entries(s.types).forEach(([t, c]) => { const have = s.questions.filter(q => q.type === t).length; if (+c.count > have) need[t] = { count: +c.count - have, mark: +c.mark || 1 }; }); if (Object.keys(need).length) { const H = new Set(s.questions.map(qKey)); s.questions = s.questions.concat(genQuestions(Object.assign({}, s, { types: need })).filter(q => !H.has(qKey(q)))); } } else s.questions = genQuestions(s); s._genL = s.lessons.slice(); const want = Object.values(s.types).reduce((a, t) => a + (+t.count || 0), 0); if (!s.questions.length) toast('لم يتمكن من توليد أسئلة لهذه الدروس — جرّب نوعاً آخر'); else if (s.questions.length < want) toast(`وُلّد ${toAr(s.questions.length)} سؤالاً مختلفاً من ${toAr(want)} — الدروس المختارة لا تكفي لأسئلة أكثر دون تكرار`); drawSubs(); updSum(); };
      drawQs(s, $('[data-ql]', card), b);
      box.appendChild(card);
    });
  }
  function drawQs(s, host, b) {
    host.innerHTML = (s.questions || []).map((q, i) => `<div class="xq" data-i="${i}"><b class="qn">${toAr(i + 1)}</b><div style="flex:1;min-width:0"><div class="row small" style="margin-bottom:3px"><span class="chip ${q.mode === 'oral' ? 'blue' : 'gray'}">${qtypeInfo(b.kind, q.type)[1]}</span></div>
      <textarea class="inp" data-f="text" rows="1" style="font-size:16px">${esc(q.text)}</textarea>
      ${q.opts ? `<input class="inp small" data-f="opts" value="${esc(q.opts.join('، '))}" title="الخيارات مفصولة بفاصلة" style="margin-top:4px">` : ''}
      ${q.big ? `<input class="inp small" data-f="big" value="${esc(q.big.join('، '))}" style="margin-top:4px">` : ''}
      ${q.items ? `<input class="inp small" data-f="items" value="${esc(q.items.join('، '))}" style="margin-top:4px">` : ''}
      ${q.pairs ? `<div class="small muted" style="margin-top:4px">${q.pairs.map(p => esc(p[0]) + ' ↔ ' + esc(p[1])).join(' | ')}</div>` : ''}
      <div class="row" style="margin-top:4px"><span class="small" style="color:#2c7a28">✅ الإجابة:</span><input class="inp grow small" data-f="answer" value="${esc(q.answer || '')}"></div></div>
      <div style="display:flex;flex-direction:column;gap:4px;align-items:center"><input class="inp" type="number" step=".5" min="0" data-f="mark" value="${q.mark}" style="width:64px;text-align:center;padding:5px" title="درجة السؤال"><div class="row" style="gap:2px"><button type="button" class="btn sm ghost" data-re title="سؤال آخر">🔄</button><button type="button" class="btn sm ghost" data-dq title="حذف">✕</button></div></div></div>`).join('');
    host.oninput = e => { const t = e.target; const q = s.questions[+t.closest('.xq').dataset.i]; const f = t.dataset.f; if (!f) return; if (['opts', 'big', 'items'].includes(f)) q[f] = t.value.split(/[،,]/).map(x => x.trim()).filter(Boolean); else if (f === 'mark') { q.mark = +t.value || 0; updSum(); } else q[f] = t.value; };
    host.onclick = e => { const row = e.target.closest('.xq'); if (!row) return; const i = +row.dataset.i; if (e.target.closest('[data-dq]')) { s.questions.splice(i, 1); drawQs(s, host, b); updSum(); } if (e.target.closest('[data-re]')) { const old = s.questions[i]; const L = bookLessons(b).filter(l => s.lessons.includes(l.key)); const keys = new Set(s.questions.map(qKey)); let n = null; for (let t = 0; t < 80; t++) { const c = genOne(b, old.type, L); if (c && !keys.has(qKey(c))) { n = c; break; } } if (!n) toast('لا يوجد سؤال آخر مختلف من هذه الدروس'); if (n) s.questions[i] = Object.assign({ id: old.id, type: old.type, mode: qtypeInfo(b.kind, old.type)[2], mark: old.mark }, n); drawQs(s, host, b); } };
  }
  const xo = $('#xord'); if (xo) xo.onchange = () => { const v = xo.value; ex.subjects.forEach(sb => { sb.order = v; const qs = sb.questions || []; sb.questions = v === 'rand' ? shuffle(qs) : v === 'seq' ? qs.map((q, i) => [q, i]).sort((a, c) => ((a[0]._li ?? 1e9) - (c[0]._li ?? 1e9)) || a[1] - c[1]).map(x => x[0]) : qs.map((q, i) => [q, i]).sort((a, c) => (Object.keys(sb.types || {}).indexOf(a[0].type) - Object.keys(sb.types || {}).indexOf(c[0].type)) || a[1] - c[1]).map(x => x[0]); }); drawSubs(); toast('✔️ رُتّبت الأسئلة'); };
  drawSubs(); updSum();
  const clean = () => { const o = JSON.parse(JSON.stringify(ex)); delete o._for; delete o._target; examTotals(o); return o; };
  $('#xp').onclick = () => showPaper(clean(), false);
  $('#xa').onclick = () => showPaper(clean(), true);
  $('#xs').onclick = () => {
    if (!ex.title.trim()) return toast('اكتب عنوان الاختبار'); if (!ex.classIds.length) return toast('اختر الفصول'); if (!ex.subjects.length) return toast('أضف مادة واحدة على الأقل');
    const o = clean(); if (!o.id) o.id = uid('x'); o.year = curYear(); o.createdBy = o.createdBy || (S.me ? S.me.name : ''); o.createdRole = o.createdRole || (S.me ? S.me.role : ''); o.locked = canAdmin() ? !!($('#xlock') || {}).checked : false; o.interactive = !!($('#xinter') || {}).checked; o.qorder = ($('#xord') || {}).value || 'seq'; (o.subjects || []).forEach(x => x.order = o.qorder);
    const old = byId('exams', o.id);
    if (old) { // أوراق الطلاب التي لم تُرصد بعد تُبنى على الإعداد الجديد، والمرصودة تبقى بدرجاتها
      const chg = o.subjects.filter(sb => { const os = (old.subjects || []).find(x => x.id === sb.id); return !os || JSON.stringify([os.types, os.lessons, os.scope, os.itemsMode, os.itemsTotal, os.genTotal]) !== JSON.stringify([sb.types, sb.lessons, sb.scope, sb.itemsMode, sb.itemsTotal, sb.genTotal]); }).map(sb => sb.id);
      if (chg.length) T('results').filter(r => r.examId === o.id && r.pq).forEach(r => { let ch = false; chg.forEach(sid => { const P = r.pq[sid]; if (P && !(P.questions || []).some(q => r.q && r.q[q.id] != null)) { delete r.pq[sid]; ch = true; } }); if (ch) save('results', r); });
    }
    save('exams', o); EXD = null; toast('✔️ حُفظ الاختبار'); const back = sessionStorage.getItem('xret') === o.id; sessionStorage.removeItem('xret'); location.hash = back ? '#/exams/run/' + o.id : '#/exams';
  };
  $('#xback').onclick = () => { EXD = null; };
}

/* ——— رصد الدرجات ——— */
let GRADE_CLS = '';
function examGrading(v, id) {
  const ex = byId('exams', id); if (!ex) { v.innerHTML = '<div class="card empty">الاختبار غير موجود</div>'; return; }
  examTotals(ex);
  const classes = (ex.classIds || []).map(c => byId('classes', c)).filter(c => c && (canAdmin() || examClasses().some(m => m.id === c.id)));
  if (!classes.some(c => c.id === GRADE_CLS)) GRADE_CLS = (classes[0] || {}).id || '';
  const studs = examStudents(ex, GRADE_CLS);
  const hasQuran = ex.subjects.some(s => s.book === 'quran');
  v.innerHTML = `<div class="page-head"><h2>📝 رصد درجات: ${esc(ex.title)}</h2><span class="sp"></span><a class="btn" href="#/exams/run/${ex.id}">🎯 اختبار الطلاب واحداً واحداً</a><a class="btn ghost" href="#/exams">🏠 صفحة الاختبارات الرئيسية</a></div>
    <div class="daybar"><select class="inp" id="gcls" style="width:auto;font-weight:700">${classes.map(c => `<option value="${c.id}" ${c.id === GRADE_CLS ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <span class="chip">${EXAM_KINDS[ex.kind]}</span><span class="chip">${fmtDate(ex.date)}</span><span class="chip gold">من ${toAr(ex.total)}</span><span style="flex:1"></span>
      <button class="btn sm light" id="gpaper">📄 النموذج</button><button class="btn sm light" id="gans">✅ الإجابة</button><button class="btn sm" id="grep">📊 تقرير الدرجات</button><button class="btn sm wa" id="gwa">💬 إرسال النتائج</button></div>
    <div class="card small" style="background:#f3faf8">💡 اكتب درجة كل مادة مباشرة، أو اضغط <b>📝</b> للتصحيح سؤالاً سؤالاً، أو <b>📷</b> لرفع ورقة الإجابة وتصحيحها إلكترونياً${hasQuran ? '، أو <b>📖</b> لاختبار القرآن مع مواضع أخطائه السابقة' : ''}. تُحفظ الدرجات تلقائياً.</div>
    <div class="card"><div class="row" style="margin-bottom:6px"><b>🎯 اختر الطالب المختبَر</b><span class="small muted">— ${isPersonal(ex) ? 'تُولَّد لكل طالب ورقة من دروسه حسب متابعته' : 'اضغط على الطالب لاختباره وتصحيح ورقته'}</span><span style="flex:1"></span><label class="chip"><input type="checkbox" id="gpall" ${studs.length && studs.every(s => (getRes(ex.id, s.id) || {}).paperParent) ? 'checked' : ''}> 👪 إظهار أوراق الجميع لأولياء الأمور</label></div>
      <div class="row" id="gpick" style="flex-wrap:wrap;gap:6px">${studs.map(st => { const r = getRes(ex.id, st.id) || {}; const t = resTotals(ex, r); return `<button type="button" class="btn sm ${r.absent ? 'red' : t.pct != null ? '' : 'light'}" data-pick="${st.id}">${t.pct != null ? '✔️' : r.absent ? '🚫' : '👦'} ${esc(st.name.split(' ').slice(0, 2).join(' '))}${t.pct != null ? ` <b>${toAr(t.total)}</b>` : ''}${r.paperParent ? ' 👪' : ''}</button>`; }).join('') || '<span class="small muted">لا يوجد طلاب في هذا الفصل</span>'}</div></div>
    <div class="tbl-wrap"><table class="tbl" id="gt"><tr><th>م</th><th>الطالب</th>${ex.subjects.map(s => `<th>${s.icon} ${esc(s.name)}<br><small>من ${toAr(s.total)}</small></th>`).join('')}<th>المجموع<br><small>من ${toAr(ex.total)}</small></th><th>التقدير</th><th>غائب</th><th>ملاحظات</th><th>أدوات</th></tr>
    ${studs.map((st, i) => { const r = getRes(ex.id, st.id) || {}; const t = resTotals(ex, r); return `<tr data-sid="${st.id}"><td>${i + 1}</td><td class="r" style="white-space:nowrap"><b>${esc(st.name)}</b></td>
      ${ex.subjects.map(s => `<td><input class="inp gin" type="number" step=".5" min="0" max="${s.total}" data-sub="${s.id}" value="${t.subj[s.id] != null ? t.subj[s.id] : ''}" ${r.absent ? 'disabled' : ''} style="width:70px;text-align:center;padding:5px"></td>`).join('')}
      <td><b data-tt>${t.pct != null ? toAr(t.total) : '—'}</b></td><td data-gr>${t.pct != null ? `<span class="chip" style="background:${gradeColor(t.pct)}22;color:${gradeColor(t.pct)}">${examGrade(t.pct)} ${Math.round(t.pct)}%</span>` : ''}</td>
      <td><input type="checkbox" data-abs ${r.absent ? 'checked' : ''}></td><td><input class="inp" data-note value="${esc(r.notes || '')}" style="min-width:140px;padding:5px" placeholder="ملاحظة"></td>
      <td style="white-space:nowrap"><button class="btn sm" data-exam title="اختبار الطالب وورقته">🎯</button><button class="btn sm light" data-detail title="تصحيح تفصيلي">📝</button><button class="btn sm light" data-sheet title="ورقة الإجابة والتصحيح الإلكتروني">📷${(r.sheets || []).length ? '<sup>' + r.sheets.length + '</sup>' : ''}</button>${hasQuran ? '<button class="btn sm light" data-qcheck title="اختبار القرآن وأخطاؤه السابقة">📖</button>' : ''}<button class="btn sm light" data-recx title="تسجيل صوت أو فيديو لمادة">🎙️🎥</button>${(r.media || []).length ? `<button class="btn sm ghost" data-media>▶️${r.media.length}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="9" class="empty">لا يوجد طلاب في هذا الفصل</td></tr>`}</table></div>`;
  $('#gcls').onchange = e => { GRADE_CLS = e.target.value; render(); };
  $('#gpaper').onclick = () => showPaper(ex, false); $('#gans').onclick = () => showPaper(ex, true);
  $('#gwa').onclick = () => waCompose('exam', studs.filter(s => getRes(ex.id, s.id)), { ex });
  $('#grep').onclick = () => { REP.type = 'exam'; REP.exam = ex.id; REP.cls = GRADE_CLS; location.hash = '#/reports'; };
  const getR = sid => { const st = byId('students', sid); return getRes(ex.id, sid) || { id: resId(ex.id, sid), examId: ex.id, studentId: sid, classId: st.classId, date: ex.date, subj: {}, q: {} }; };
  const refreshRow = (tr, r) => { const t = resTotals(ex, r); $('[data-tt]', tr).textContent = t.pct != null ? toAr(t.total) : '—'; $('[data-gr]', tr).innerHTML = t.pct != null ? `<span class="chip" style="background:${gradeColor(t.pct)}22;color:${gradeColor(t.pct)}">${examGrade(t.pct)} ${Math.round(t.pct)}%</span>` : ''; };
  const persistR = r => { if (S.me && S.me.name) { r.examiner = S.me.name; r.examinerRole = S.me.role; } r.classId = (byId('students', r.studentId) || {}).classId || r.classId; r.date = ex.date; const t = resTotals(ex, r); r.total = t.total; r.pct = t.pct; r.grade = t.pct != null ? examGrade(t.pct) : ''; save('results', r); };
  const gt = $('#gt');
  $('#gpick').onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return; const st = byId('students', b.dataset.pick); examineStudent(ex, st, getR(st.id), persistR); };
  $('#gpall').onchange = e => { studs.forEach(st => { const r = getR(st.id); if (!r.absent && resTotals(ex, r).pct != null || !e.target.checked) { r.paperParent = e.target.checked; persistR(r); } }); toast(e.target.checked ? '✔️ ستظهر أوراق المصحَّحين لأولياء الأمور' : 'أُخفيت الأوراق'); render(); };
  const PX = (st, r) => { const p = personalExam(ex, st, r); if (p._changed) persistR(r); return p; };
  gt.addEventListener('change', e => {
    const tr = e.target.closest('tr[data-sid]'); if (!tr) return; const r = getR(tr.dataset.sid); r.subj = r.subj || {};
    if (e.target.dataset.sub) { const s = ex.subjects.find(x => x.id === e.target.dataset.sub); let val = e.target.value === '' ? '' : Math.min(s.total, Math.max(0, +e.target.value)); e.target.value = val; r.subj[s.id] = val; }
    if (e.target.dataset.abs != null) { r.absent = e.target.checked; $$('.gin', tr).forEach(i => i.disabled = r.absent); }
    if (e.target.dataset.note != null) r.notes = e.target.value;
    persistR(r); refreshRow(tr, r);
  });
  gt.addEventListener('click', e => {
    const tr = e.target.closest('tr[data-sid]'); if (!tr) return; const st = byId('students', tr.dataset.sid); const r = getR(st.id);
    if (e.target.closest('[data-exam]')) return examineStudent(ex, st, r, persistR);
    if (e.target.closest('[data-detail]')) detailGrade(PX(st, r), st, r, () => { persistR(r); render(); });
    if (e.target.closest('[data-sheet]')) sheetDialog(ex, st, r, () => { persistR(r); render(); });
    if (e.target.closest('[data-qcheck]')) quranCheckDialog(PX(st, r), st, r, () => { persistR(r); render(); });
    if (e.target.closest('[data-recx]')) {
      const mm = modal({ title: '🎙️ تسجيل اختبار — ' + esc(st.name), body: `<div class="field"><label>المادة</label><select class="inp" id="rxs">${ex.subjects.map(sb => `<option value="${sb.id}">${sb.icon} ${esc(sb.name)}</option>`).join('')}<option value="">📝 تسجيل عام للاختبار</option></select></div>
        <div class="row" style="justify-content:center;margin-top:10px"><button class="btn gold" data-k="audio">🎙️ تسجيل صوتي</button><button class="btn" data-k="video">🎥 تسجيل فيديو</button></div>
        ${(r.media || []).length ? `<div class="sec" style="margin-top:12px"><div class="sec-h">التسجيلات السابقة</div>${ex.subjects.map(sb => mediaListHTML(r.media, false, sb.id) ? `<div class="small"><b>${sb.icon} ${esc(sb.name)}</b></div>${mediaListHTML(r.media, false, sb.id)}` : '').join('')}${mediaListHTML(r.media, false, '') ? '<div class="small"><b>📝 عام</b></div>' + mediaListHTML(r.media, false, '') : ''}</div>` : ''}`, foot: false });
      mm.body.onclick = ev => { const k = ev.target.closest('[data-k]'); if (!k) return; const sub = $('#rxs', mm.el).value; const sb = ex.subjects.find(x => x.id === sub); mm.close(); recordMedia(k.dataset.k, st.name.split(' ')[0] + ' — ' + (sb ? sb.name + ' — ' : '') + ex.title).then(x => { if (x) { x.sub = sub; r.media = (r.media || []).concat([x]); persistR(r); render(); } }); };
    }
    if (e.target.closest('[data-media]')) { const m = modal({ title: '🎬 تسجيلات ' + esc(st.name), body: `<div id="ml">${mediaListHTML(r.media, true)}</div>`, foot: false, onClose: () => { persistR(r); render(); } }); bindMediaList($('#ml', m.el), r.media, () => { $('#ml', m.el).innerHTML = mediaListHTML(r.media, true); }); }
  });
}
function detailGrade(ex, st, r, after) {
  r.q = r.q || {}; let n = 0;
  const m = modal({ title: '📝 تصحيح تفصيلي — ' + esc(st.name), wide: true, body: ex.subjects.map(s => `<div class="sec"><div class="sec-h">${s.icon} ${esc(s.name)}<span class="sp"></span><span class="chip gold">من ${toAr(s.total)}</span></div>${(s.questions || []).map(q => `<div class="xq" style="align-items:center"><b class="qn">${toAr(++n)}</b><div style="flex:1"><div class="small">${esc(q.text)}</div><div class="small" style="color:#2c7a28">✅ ${esc(q.answer || '')}</div>${r.ai && r.ai[q.id] ? `<div class="small" style="color:var(--blue)">🤖 قرأ: «${esc(r.ai[q.id].read || '')}» ${r.ai[q.id].note ? '— ' + esc(r.ai[q.id].note) : ''}</div>` : ''}</div>
    <div class="row" style="gap:3px"><button type="button" class="btn sm light" data-full="${q.id}" data-v="${q.mark}">✔️</button><button type="button" class="btn sm light" data-full="${q.id}" data-v="${q.mark / 2}">½</button><button type="button" class="btn sm light" data-full="${q.id}" data-v="0">✖️</button><input class="inp" type="number" step=".5" min="0" max="${q.mark}" data-q="${q.id}" value="${r.q[q.id] != null ? r.q[q.id] : ''}" style="width:64px;text-align:center;padding:5px"><span class="small muted">/ ${q.mark}</span></div></div>`).join('')}</div>`).join(''),
    foot: '<button class="btn" data-ok>💾 حفظ الدرجات</button><button class="btn light" data-allfull>✔️ الدرجة الكاملة للجميع</button>' });
  m.body.onclick = e => { const b = e.target.closest('[data-full]'); if (b) $(`[data-q="${b.dataset.full}"]`, m.el).value = b.dataset.v; };
  $('[data-allfull]', m.el).onclick = () => ex.subjects.forEach(s => s.questions.forEach(q => $(`[data-q="${q.id}"]`, m.el).value = q.mark));
  $('[data-ok]', m.el).onclick = () => {
    r.subj = r.subj || {};
    ex.subjects.forEach(s => { let any = false, sum = 0; s.questions.forEach(q => { const val = $(`[data-q="${q.id}"]`, m.el).value; if (val !== '') { any = true; r.q[q.id] = Math.min(q.mark, Math.max(0, +val)); sum += r.q[q.id]; } else delete r.q[q.id]; }); if (any) r.subj[s.id] = r05(sum); });
    m.close(); after();
  };
}

/* ——— ورقة الإجابة والتصحيح الإلكتروني ——— */
function sheetDialog(ex, st, r, after) {
  r.sheets = r.sheets || []; let picked = [];
  const written = ex.subjects.flatMap(s => s.questions.filter(q => q.mode !== 'oral').map(q => ({ s, q })));
  const m = modal({ title: '📷 ورقة إجابة: ' + esc(st.name), wide: true, body: `
    <p class="small muted">صوّر ورقة إجابة الطالب (صفحة أو أكثر) أو ارفعها من الجهاز. تُحفظ في Drive، ويمكن قراءتها وتصحيحها إلكترونياً بمقارنتها بنموذج الإجابة (${written.length} سؤالاً تحريرياً)، ثم تراجع الدرجات وتعدلها قبل الحفظ.</p>
    <div class="row"><label class="btn gold">📷 تصوير / اختيار الصور<input type="file" accept="image/*" capture="environment" multiple hidden id="sf"></label><span id="sfn" class="small muted"></span></div>
    <div id="sthumbs" class="row" style="margin:8px 0"></div>
    ${r.sheets.length ? `<div class="small"><b>الأوراق المحفوظة:</b> ${r.sheets.map((x, i) => `<a class="btn sm light" href="${esc(x.url)}" target="_blank">📄 ورقة ${i + 1}</a>`).join(' ')}</div>` : ''}
    <div id="sai"></div>`, foot: `<button class="btn" id="sup" disabled>☁️ حفظ الأوراق</button><button class="btn gold" id="sgo" disabled>🤖 حفظ وتصحيح إلكتروني</button>` });
  $('#sf', m.el).onchange = async e => {
    picked = []; for (const f of e.target.files) picked.push(await resizeImage(f, 1600));
    $('#sthumbs', m.el).innerHTML = picked.map(d => `<img src="${d}" style="height:120px;border-radius:10px;border:1px solid var(--line)">`).join('');
    $('#sfn', m.el).textContent = picked.length + ' صورة'; $('#sup', m.el).disabled = $('#sgo', m.el).disabled = !picked.length;
  };
  const uploadAll = async () => { for (let i = 0; i < picked.length; i++) { const url = await uploadFile(picked[i], st.name + ' — ' + ex.title + ' — ورقة ' + (r.sheets.length + 1) + '.jpg', 'sheets'); r.sheets.push({ url, date: todayISO() }); } };
  $('#sup', m.el).onclick = async () => { const b = $('#sup', m.el); b.disabled = true; b.textContent = '⏳'; try { await uploadAll(); toast('✔️ حُفظت الأوراق'); m.close(); after(); } catch (er) { toast('⚠️ ' + er.message); b.disabled = false; b.textContent = '☁️ حفظ الأوراق'; } };
  $('#sgo', m.el).onclick = async () => {
    const b = $('#sgo', m.el); b.disabled = true; b.textContent = '⏳ جاري القراءة والتصحيح…';
    try {
      if (isLocal()) throw new Error('التصحيح الإلكتروني يحتاج الربط بالخادم');
      const key = written.map(({ s, q }, i) => ({ id: q.id, no: i + 1, subject: s.name, question: q.text, options: q.opts || q.items || (q.pairs ? q.pairs.map(p => p[0] + ' - ' + p[1]) : undefined), correct: q.answer, max: q.mark }));
      const prompt = `أنت مصحح اختبارات لأطفال (٤–٧ سنوات) في حلقات تحفيظ القرآن. الصور المرفقة هي ورقة إجابة الطالب «${st.name}» لاختبار «${ex.title}». خط الأطفال قد يكون غير متقن، فاقبل الإجابة إذا كانت مقروءة وصحيحة المعنى، وفي أسئلة «ضع دائرة» تحقق من الخيار المحاط بدائرة، وفي «صِل» تحقق من الخطوط.
هذه أسئلة الاختبار التحريرية مع الإجابة الصحيحة والدرجة القصوى (JSON):
${JSON.stringify(key)}
أعد فقط مصفوفة JSON بدون أي نص آخر، عنصر لكل سؤال: {"id": "...", "read": "ما كتبه الطالب كما قرأته", "mark": الدرجة المستحقة (من 0 إلى max، ويجوز نصف درجة), "note": "ملاحظة قصيرة إن وُجد خطأ"}. إن لم تجد إجابة للسؤال فاجعل read فارغاً و mark صفراً.`;
      const res = await api('aiGrade', { images: picked.map(d => ({ mime: 'image/jpeg', data: d.split(',')[1] })), prompt, model: S.settings.aiModel || 'claude-sonnet-5-5' });
      if (!res.ok) throw new Error(res.error);
      const mt = res.text.match(/\[[\s\S]*\]/); if (!mt) throw new Error('لم أتمكن من فهم نتيجة التصحيح');
      const arr = JSON.parse(mt[0]);
      await uploadAll();
      r.ai = r.ai || {}; r.q = r.q || {};
      arr.forEach(x => { const w = written.find(y => y.q.id === x.id); if (!w) return; r.ai[x.id] = { read: x.read, note: x.note, mark: +x.mark }; r.q[x.id] = Math.min(w.q.mark, Math.max(0, r05(+x.mark || 0))); });
      r.aiAt = Date.now();
      toast('✔️ تم التصحيح — راجع الدرجات'); m.close();
      detailGrade(ex, st, r, after);
    } catch (er) { toast('⚠️ ' + er.message, 5000); b.disabled = false; b.textContent = '🤖 حفظ وتصحيح إلكتروني'; }
  };
}

/* ——— اختبار القرآن مع مواضع الأخطاء السابقة ——— */
function quranCheckDialog(ex, st, r, after) {
  const qsub = ex.subjects.find(s => s.book === 'quran'); const surahs = (qsub.lessons || []).map(k => +k.slice(1));
  r.quran = r.quran || { checks: {}, newErrs: [] };
  const prev = [];
  S.data.records.filter(x => x.studentId === st.id && x.date <= ex.date).forEach(rec => (rec.errors || []).forEach(e => { if (['hifz', 'review', 'far'].includes(e.sub) && surahs.includes(+e.s)) prev.push({ rec, e }); }));
  prev.sort((a, b) => a.e.s - b.e.s || a.e.a - b.e.a);
  let cur = surahs[0];
  const m = modal({ title: '📖 اختبار القرآن — ' + esc(st.name), wide: true, body: '<div id="qc"></div>', foot: `<label class="row small" style="flex:1"><input type="checkbox" id="qlink" checked> ربط النتيجة بسجل التسميع (تحديث الأخطاء السابقة وإضافة الجديدة)</label><button class="btn" data-ok>💾 حفظ</button>` });
  const draw = () => {
    const errsHere = prev.filter(p => p.e.s == cur);
    const marks = errsHere.filter(p => p.e.w != null).map(p => ({ s: p.e.s, a: p.e.a, w: p.e.w, fixed: r.quran.checks[p.e.id] === 'ok' })).concat(r.quran.newErrs.filter(x => x.s == cur));
    $('#qc', m.el).innerHTML = `
      <div class="sec"><div class="sec-h">🔎 مواضع أخطاء الطالب السابقة في سور الاختبار (${prev.length})</div>
      ${prev.length ? prev.map(p => { const c = r.quran.checks[p.e.id]; return `<div class="e-prev row small" style="padding:6px;border-bottom:1px dashed var(--line)"><span style="flex:1">📍 <b>${Q.names[p.e.s - 1]} ${toAr(p.e.a)}</b>${p.e.word ? ' «<span style="font-family:var(--quran);font-size:19.5px">' + esc(p.e.word) + '</span>»' : ''} — ${esc(p.e.type || '')} <span class="muted">(${fmtDate(p.rec.date, false)}${p.e.fixed ? '، صُوّب سابقاً' : ''})</span></span>
        <button type="button" class="btn sm ${c === 'ok' ? '' : 'light'}" data-ck="${p.e.id}" data-v="ok">✔️ أتقنه</button><button type="button" class="btn sm ${c === 'again' ? 'red' : 'light'}" data-ck="${p.e.id}" data-v="again">❌ تكرر الخطأ</button></div>`; }).join('') : '<div class="small muted">لا توجد أخطاء سابقة مسجلة في هذه السور ✨</div>'}</div>
      <div class="sec"><div class="sec-h">🎧 تسميع الاختبار — اضغط على الكلمة التي أخطأ فيها<span class="sp"></span><select class="inp" id="qs" style="width:auto">${surahs.map(n => `<option value="${n}" ${n == cur ? 'selected' : ''}>${Q.names[n - 1]} ${prev.some(p => p.e.s == n) ? '📍' : ''}</option>`).join('')}</select></div>
      <div class="small muted" style="margin-bottom:6px">🟥 خطأ جديد في الاختبار — 🟩 خطأ سابق أتقنه — المواضع السابقة مظللة لتنبيه المعلم</div>
      ${ayahBoxHTML({ s1: cur, a1: 1, s2: cur, a2: Q.count(cur) }, marks).replace('class="ayah-box"', 'class="ayah-box" style="max-height:340px"') || '<div class="small muted">نص هذه السورة غير متوفر</div>'}
      <div class="small" style="margin-top:6px">أخطاء جديدة: <b>${r.quran.newErrs.length}</b> — تكرر من السابق: <b style="color:var(--red)">${Object.values(r.quran.checks).filter(v => v === 'again').length}</b> — أتقن من السابق: <b style="color:var(--green)">${Object.values(r.quran.checks).filter(v => v === 'ok').length}</b></div></div>`;
    // تظليل المواضع السابقة غير المحسومة
    errsHere.forEach(p => { if (p.e.w == null || r.quran.checks[p.e.id]) return; const w = $(`.ayah-box .w[data-s="${p.e.s}"][data-a="${p.e.a}"][data-w="${p.e.w}"]`, m.el); if (w) { w.style.background = '#ffe8c2'; w.title = 'خطأ سابق'; } });
  };
  m.body.addEventListener('click', e => {
    const ck = e.target.closest('[data-ck]'); if (ck) { r.quran.checks[ck.dataset.ck] = r.quran.checks[ck.dataset.ck] === ck.dataset.v ? undefined : ck.dataset.v; draw(); return; }
    const w = e.target.closest('.ayah-box .w'); if (w) {
      const s = +w.dataset.s, a = +w.dataset.a, wi = +w.dataset.w;
      const p = prev.find(x => x.e.s == s && x.e.a == a && x.e.w == wi); if (p) { r.quran.checks[p.e.id] = r.quran.checks[p.e.id] === 'again' ? 'ok' : 'again'; draw(); return; }
      const i = r.quran.newErrs.findIndex(x => x.s == s && x.a == a && x.w == wi);
      if (i >= 0) r.quran.newErrs.splice(i, 1); else r.quran.newErrs.push({ id: uid('e'), sub: 'review', s, a, w: wi, word: wordOf(s, a, wi), type: 'نسيان', note: 'من ' + ex.title });
      draw();
    }
  });
  m.body.addEventListener('change', e => { if (e.target.id === 'qs') { cur = +e.target.value; draw(); } });
  $('[data-ok]', m.el).onclick = () => {
    Object.keys(r.quran.checks).forEach(k => { if (!r.quran.checks[k]) delete r.quran.checks[k]; });
    if ($('#qlink', m.el).checked) {
      const touched = new Set();
      prev.forEach(p => { const c = r.quran.checks[p.e.id]; if (!c) return; p.e.fixed = c === 'ok'; p.e.examNote = (c === 'ok' ? 'أتقنه في ' : 'تكرر في ') + ex.title; touched.add(p.rec); });
      touched.forEach(rec => save('records', rec));
      if (r.quran.newErrs.length) { const rid = recId(st.id, ex.date); const rec = byId('records', rid) || { id: rid, studentId: st.id, classId: st.classId, date: ex.date, att: 'p', errors: [] }; rec.errors = (rec.errors || []).filter(x => !String(x.note || '').includes(ex.title)).concat(r.quran.newErrs); save('records', rec); }
    }
    m.close(); after();
  };
  draw();
}

/* ——— تقرير درجات الاختبار ——— */
function examShowOpts() { return Object.assign({ mark: 1, pct: 1, grade: 1, rank: 1, notes: 1, qdetail: 0, quran: 1, media: 1, paper: 0, errs: 1 }, S.settings.examReportShow || {}); }
function examStudentBlock(ex, st, show) {
  const r = getRes(ex.id, st.id) || {}; const px = personalExam(ex, st, r, true); const t = resTotals(ex, r); const c = classOf(st); const rk = show.rank && !examMulti(ex) ? examRank(ex, st.id) : null;
  let h = repHeader('تقرير درجات ' + ex.title, `${EXAM_KINDS[ex.kind] || ''} — ${fmtDate(ex.date)} — ${hijri(ex.date)}`);
  h += `<div class="rep-meta"><span>الطالب: <b>${esc(st.name)}</b></span><span>الفصل: <b>${esc(c ? c.name : '')}</b></span><span>المعلم: <b>${esc((teacherOf(c) || {}).name || '')}</b></span>${rk ? `<span>الترتيب: <b>${toAr(rk.rank)} من ${toAr(rk.of)}</b></span>` : ''}${r.examiner ? `<span>المختبِر: <b>${esc(r.examiner)}</b></span>` : ''}</div>`;
  if (r.absent) h += '<div class="card" style="background:#fde4e7;text-align:center;font-weight:800;color:var(--red)">غائب عن الاختبار</div>';
  h += `<table class="tbl"><tr><th>المادة</th>${show.mark ? '<th>الدرجة</th><th>من</th>' : ''}${show.pct ? '<th>النسبة</th>' : ''}${show.grade ? '<th>التقدير</th>' : ''}</tr>${ex.subjects.map(s => { const v = t.subj[s.id]; const p = v != null && s.total ? v / s.total * 100 : null; return `<tr><td class="r"><b>${s.icon} ${esc(s.name)}</b></td>${show.mark ? `<td><b>${v != null ? toAr(v) : '—'}</b></td><td>${toAr(s.total)}</td>` : ''}${show.pct ? `<td>${p != null ? toAr(Math.round(p)) + '٪' : ''}</td>` : ''}${show.grade ? `<td>${p != null ? `<span style="color:${gradeColor(p)};font-weight:800">${examGrade(p)}</span>` : ''}</td>` : ''}</tr>`; }).join('')}
    ${examMulti(ex) ? '' : `<tr style="font-weight:800;background:#f3faf8"><td>المجموع الكلي</td>${show.mark ? `<td style="font-size:18.5px">${t.pct != null ? toAr(t.total) : '—'}</td><td>${toAr(ex.total)}</td>` : ''}${show.pct ? `<td>${t.pct != null ? toAr(Math.round(t.pct)) + '٪' : ''}</td>` : ''}${show.grade ? `<td style="color:${gradeColor(t.pct || 0)}">${t.pct != null ? examGrade(t.pct) : ''}</td>` : ''}</tr>`}</table>`;
  if (show.grade && t.pct != null && !examMulti(ex)) h += `<div style="text-align:center;margin:10px 0"><span style="display:inline-block;border:3px solid ${gradeColor(t.pct)};color:${gradeColor(t.pct)};border-radius:16px;padding:6px 26px;font-size:25.5px;font-weight:800">التقدير العام: ${examGrade(t.pct)}</span></div>`;
  if (show.qdetail && r.q && Object.keys(r.q).length) { let n = 0; h += `<div class="rep-sec">📝 درجات الأسئلة</div><table class="tbl"><tr><th>م</th><th>السؤال</th><th>الدرجة</th></tr>${px.subjects.flatMap(s => s.questions.map(q => `<tr><td>${toAr(++n)}</td><td class="r small">${s.icon} ${esc(q.text)}</td><td>${r.q[q.id] != null ? toAr(r.q[q.id]) : '—'} / ${toAr(q.mark)}</td></tr>`)).join('')}</table>`; }
  if (show.quran && r.quran && (r.quran.newErrs.length || Object.keys(r.quran.checks).length)) { const ok = Object.values(r.quran.checks).filter(v => v === 'ok').length, again = Object.values(r.quran.checks).filter(v => v === 'again').length; h += `<div class="rep-sec">📖 اختبار القرآن ومواضع الأخطاء</div><div class="small">أخطاء سابقة أتقنها: <b style="color:var(--green)">${toAr(ok)}</b> — تكررت: <b style="color:var(--red)">${toAr(again)}</b> — أخطاء جديدة: <b>${toAr(r.quran.newErrs.length)}</b>${r.quran.newErrs.length ? '<br>' + r.quran.newErrs.map(e => `${Q.names[e.s - 1]} ${toAr(e.a)}: «${esc(e.word || '')}»`).join('، ') : ''}</div>`; }
  if (show.notes && r.notes) h += `<div class="rep-sec">📝 ملاحظات المعلم</div><div style="background:#fffbea;border-radius:10px;padding:8px 12px">${esc(r.notes)}</div>`;
  if (show.media && ((r.media || []).length || (r.sheets || []).length)) h += `<div class="rep-sec">🎬 المرفقات</div><div class="small">${(r.sheets || []).map((x, i) => `<a href="${esc(x.url)}" target="_blank">📄 ورقة الإجابة ${toAr(i + 1)}</a>`).join(' — ')} ${(r.media || []).map(x => `<a href="${esc(x.url)}" target="_blank">${x.type === 'video' ? '🎥' : '🎙️'} ${esc(x.label || 'تسجيل')}</a>`).join(' — ')}</div>`;
  h += `<div class="rep-foot"><span>المعلم: ${esc((teacherOf(c) || {}).name || '')}</span><span>المشرف: ${esc(S.settings.supervisor || '')}</span><span>ولي الأمر: ..................</span></div>`;
  if (show.errs && typeof examErrorsHTML === 'function') { const eh = examErrorsHTML(px, st, r, true); if (eh) h += `<div class="rep-sec">❌ أخطاء الطالب في الاختبار</div>${eh}`; }
  if (show.paper) h += `<div class="page-break"></div>${examPaperHTML(px, { student: st, res: r })}`;
  return h;
}
function examClassSheet(ex, cid, show) { show = show || examShowOpts();
  const ALL = cid === '*'; const cls = ALL ? null : byId('classes', cid); const st = ALL ? sortStuds(examStudents(ex)) : examStudents(ex, cid);
  const rows = st.map(s => ex._merged ? Object.assign({ s }, ex._res(s)) : ({ s, r: getRes(ex.id, s.id) || {}, t: resTotals(ex, getRes(ex.id, s.id)) }));
  const multi = examMulti(ex); if (multi) show = Object.assign({}, show, { pct: 0, grade: 0, rank: 0 });
  const ranked = rows.filter(x => x.t.pct != null).sort((a, b) => b.t.total - a.t.total); ranked.forEach((x, i) => x.rank = i + 1);
  const pcts = ranked.map(x => x.t.pct); const avg = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : 0;
  let h = repHeader('كشف درجات ' + ex.title + (ex._subName ? ' — ' + ex._subName : ''), `${ALL ? 'جميع الطلاب — كل الفصول' : esc(cls ? cls.name : '')} — ${fmtDate(ex.date)}`);
  if (multi) { h += kpis([[toAr(st.length), 'عدد الطلاب'], [toAr(rows.filter(x => x.r.absent).length), 'الغائبون']].concat(ex.subjects.map(sb => { const ps = rows.filter(x => !x.r.absent).map(x => subPct(x.t, sb)).filter(p => p != null); return [ps.length ? toAr(Math.round(ps.reduce((a, b) => a + b, 0) / ps.length)) + '٪' : '—', `${sb.icon} متوسط ${esc(sb.name)} (${toAr(ps.length)} مختبَراً)`]; }))); }
  else {
  h += kpis([[toAr(st.length), 'عدد الطلاب'], [toAr(ranked.length), 'المختبَرون'], [toAr(rows.filter(x => x.r.absent).length), 'الغائبون'], [toAr(Math.round(avg)) + '٪', 'متوسط الفصل'], [ranked[0] ? esc(ranked[0].s.name.split(' ').slice(0, 2).join(' ')) : '—', '🥇 الأول']]);
  const dist = {}; examScale().forEach(x => dist[x.label] = 0); ranked.forEach(x => dist[examGrade(x.t.pct)]++);
  h += `<div class="row small" style="margin-bottom:8px">${Object.entries(dist).map(([k, n]) => `<span class="chip">${esc(k)}: <b>${toAr(n)}</b></span>`).join('')}</div>`; }
  h += `<table class="tbl"><tr><th>م</th><th>الطالب</th>${ALL ? '<th>الفصل</th>' : ''}${show.mark ? ex.subjects.map(s => `<th${multi ? ' colspan="2"' : ''}>${s.icon} ${esc(s.name)}<br><small>${multi ? 'الدرجة من ' + toAr(s.total) + ' · التقدير' : toAr(s.total)}</small></th>`).join('') + (multi ? '' : `<th>المجموع<br><small>${toAr(ex.total)}</small></th>`) : ''}${show.pct ? '<th>النسبة</th>' : ''}${show.grade ? '<th>التقدير</th>' : ''}${show.rank ? '<th>الترتيب</th>' : ''}${show.notes ? '<th>ملاحظات</th>' : ''}</tr>${rows.map((x, i) => `<tr><td>${toAr(i + 1)}</td><td class="r"><b>${esc(x.s.name)}</b></td>${ALL ? `<td class="small">${esc((classOf(x.s) || {}).name || '')}</td>` : ''}${!show.mark ? '' : x.r.absent ? `<td colspan="${multi ? ex.subjects.length * 2 : ex.subjects.length + 1}" style="color:var(--red);font-weight:700">غائب</td>` : multi ? ex.subjects.map(s => { const p = subPct(x.t, s); return `<td><b>${x.t.subj[s.id] != null ? toAr(x.t.subj[s.id]) : '—'}</b></td><td style="color:${gradeColor(p || 0)};font-weight:700;font-size:.9em">${p != null ? examGrade(p) : ''}</td>`; }).join('') : ex.subjects.map(s => `<td>${x.t.subj[s.id] != null ? toAr(x.t.subj[s.id]) : '—'}</td>`).join('') + `<td><b>${x.t.pct != null ? toAr(x.t.total) : '—'}</b></td>`}${show.pct ? `<td>${x.t.pct != null && !x.r.absent ? toAr(Math.round(x.t.pct)) + '٪' : ''}</td>` : ''}${show.grade ? `<td style="color:${gradeColor(x.t.pct || 0)};font-weight:800">${x.t.pct != null && !x.r.absent ? examGrade(x.t.pct) : ''}</td>` : ''}${show.rank ? `<td>${x.rank ? (x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : toAr(x.rank)) : ''}</td>` : ''}${show.notes ? `<td class="r small">${esc(x.r.notes || '')}</td>` : ''}</tr>`).join('')}</table>`;
  h += `<div class="rep-foot"><span>المعلم: ${ALL ? '....................' : esc((teacherOf(cls) || {}).name || '')}</span><span>المشرف: ${esc(S.settings.supervisor || '')}</span></div>`;
  return h;
}
/* قسم الاختبارات في تقرير الطالب وصفحة ولي الأمر */
function studentExamRows(sid, from, to) {
  return T('results').filter(r => r.studentId === sid && (!from || r.date >= from) && (!to || r.date <= to)).map(r => ({ r, ex: byId('exams', r.examId) })).filter(x => x.ex).sort((a, b) => a.r.date < b.r.date ? 1 : -1);
}
function studentExamsSection(s, from, to) {
  const rows = examSubjRows(s.id, from, to); if (!rows.length) return '';
  return `<div class="rep-sec">📝 الاختبارات</div><table class="tbl"><tr><th>المادة</th><th>الاختبار</th><th>التاريخ</th><th>الدرجة</th><th>التقدير</th></tr>${rows.map(({ r, ex, sb, v, pct }) => `<tr><td class="r"><b>${sb.icon || ''} ${esc(sb.name)}</b></td><td class="r small">${EXAM_KIND_ICON[ex.kind] || ''} ${esc(ex.title)}</td><td>${fmtDate(r.date, false)}</td><td><b>${r.absent ? 'غائب' : v != null ? toAr(v) + ' / ' + toAr(sb.total) : '—'}</b></td><td style="color:${gradeColor(pct || 0)};font-weight:800">${!r.absent && pct != null ? examGrade(pct) : ''}</td></tr>`).join('')}</table>`;
}
function parentExamsCard(s, only, from, to) {
  const rows = studentExamRows(s.id, from, to).filter(x => !only || x.ex.id === only); if (!rows.length) return '';
  return `<div class="card"><h3>📝 نتائج الاختبارات</h3>${rows.map(({ r, ex }) => { const t = resTotals(ex, r); return `<details class="pexam" ${only ? 'open' : ''}><summary><span style="font-size:25.5px">${EXAM_KIND_ICON[ex.kind] || '📝'}</span><span style="flex:1"><b>${esc(ex.title)}</b><br><small class="muted">${fmtDate(r.date)}</small></span>${r.absent ? '<span class="chip red">غائب</span>' : examMulti(ex) ? `<span class="row" style="gap:4px;flex-wrap:wrap;justify-content:flex-end">${ex.subjects.map(sb => { const p = subPct(t, sb); return `<span class="chip" style="background:${gradeColor(p || 0)}1f;color:${gradeColor(p || 0)};font-weight:800">${sb.icon} ${esc(sb.name)}: ${p != null ? examGrade(p) : '—'}</span>`; }).join('')}</span>` : t.pct != null ? `<span class="ring-sm" style="--p:${t.pct};--c:${gradeColor(t.pct)}"><b>${Math.round(t.pct)}%</b></span><b style="color:${gradeColor(t.pct)}">${examGrade(t.pct)}</b>` : ''}</summary>
    <table class="tbl" style="margin-top:8px"><tr><th>المادة</th><th>الدرجة</th><th>التقدير</th></tr>${(ex.subjects || []).map(sb => { const v = t.subj[sb.id]; const p = v != null && sb.total ? v / sb.total * 100 : null; return `<tr><td class="r">${sb.icon} ${esc(sb.name)}</td><td><b>${v != null ? toAr(v) : '—'}</b> / ${toAr(sb.total)}</td><td style="color:${gradeColor(p || 0)}">${p != null ? examGrade(p) : ''}</td></tr>`; }).join('')}${examMulti(ex) ? '' : `<tr style="font-weight:800"><td>المجموع</td><td>${t.pct != null ? toAr(t.total) : '—'} / ${toAr(ex.total)}</td><td>${t.pct != null ? examGrade(t.pct) : ''}</td></tr>`}</table>
    ${r.quran && (r.quran.newErrs || []).length + Object.keys(r.quran.checks || {}).length ? `<div class="small" style="margin-top:6px">📖 أتقن من أخطائه السابقة: <b style="color:var(--green)">${Object.values(r.quran.checks || {}).filter(v => v === 'ok').length}</b> — يحتاج مراجعة: <b style="color:var(--red)">${Object.values(r.quran.checks || {}).filter(v => v === 'again').length + (r.quran.newErrs || []).length}</b></div>` : ''}
    ${r.notes ? `<div style="background:#fffbea;border-radius:10px;padding:6px 10px;margin-top:6px">📝 ${esc(r.notes)}</div>` : ''}
    ${parentPaperHTML(ex, s, r)}
    ${S.settings.parentShowMedia !== false ? (ex.subjects || []).map(sb => mediaPlayers(r.media, sb.id) ? `<div class="small" style="margin-top:6px"><b>${sb.icon} ${esc(sb.name)}</b></div>${mediaPlayers(r.media, sb.id)}` : '').join('') + mediaPlayers((r.media || []).filter(x => !(ex.subjects || []).some(sb => sb.id === x.sub))) : ''}</details>`; }).join('')}</div>`;
}

/* ——— إعدادات الاختبارات ——— */
function examSettings(box) {
  const sc = examScale(); const show = examShowOpts();
  box.innerHTML = `<div class="card"><h3>🎖️ سلم التقديرات (بالنسبة المئوية)</h3><div class="grid g4" id="scl">${sc.map((x, i) => `<div class="row"><input class="inp" data-sl="${i}" value="${esc(x.label)}" style="flex:2"><span>من</span><input class="inp" type="number" data-sm="${i}" value="${x.min}" style="width:70px">%</div>`).join('')}</div></div>
    <div class="card"><h3>📊 ما يظهر في تقارير الاختبارات افتراضياً</h3><p class="small muted">يمكن تغييره عند كل تقرير، وهذا هو الاختيار الافتراضي.</p><div class="row">${REPORT_SHOW.map(([k, t]) => `<label class="chip" style="padding:7px 12px"><input type="checkbox" data-rs="${k}" ${show[k] ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <div class="toggle-row"><span>إظهار نتائج الاختبارات لولي الأمر في صفحة الطالب</span><label class="switch"><input type="checkbox" id="pse" ${S.settings.parentShowExams !== false ? 'checked' : ''}><span></span></label></div>
      <div class="field" style="margin:8px 0"><label>⚖️ طريقة وضع الدرجات</label><select class="inp" id="pgm"><option value="manual" ${S.settings.examGrading === 'manual' ? 'selected' : ''}>✍️ يدوياً — تُوزَّع درجة الاختبار على عدد الأسئلة، ويضع المختبِر درجة كل سؤال</option><option value="auto" ${S.settings.examGrading !== 'manual' ? 'selected' : ''}>🤖 آلياً — تُوزَّع درجة سؤال التسميع على عدد كلمات السورة (أو الآيات)، ويُخصم لكل كلمة يخطئ فيها الطالب</option></select></div>
      <div class="toggle-row"><span>السماح للمعلمين بإنشاء اختبارات لفصولهم (اختبارات الإدارة المقفلة لا يعدّلونها)</span><label class="switch"><input type="checkbox" id="pte" ${S.settings.teacherExams !== false ? 'checked' : ''}><span></span></label></div>
      <div class="toggle-row"><span>إظهار التسجيلات الصوتية والمرئية المختارة لولي الأمر</span><label class="switch"><input type="checkbox" id="psm" ${S.settings.parentShowMedia !== false ? 'checked' : ''}><span></span></label></div></div>
    <div class="card"><h3>🤖 التصحيح الإلكتروني لأوراق الإجابة</h3><p class="small">يقرأ صور أوراق إجابات الطلاب ويقارنها بنموذج الإجابة ويقترح الدرجات، ثم يراجعها المعلم. يحتاج مفتاح <b>Claude API</b> (من console.anthropic.com) ويُحفظ في الخادم فقط ولا يراه أحد.</p>
      ${isLocal() ? '<div class="small" style="color:var(--red)">يحتاج الربط بالخادم أولاً</div>' : `<div class="row"><input class="inp grow" id="aik" type="password" dir="ltr" placeholder="sk-ant-..."><button class="btn" id="aisave">💾 حفظ المفتاح</button><span id="aist" class="small"></span></div>`}
      <div class="field" style="margin-top:8px"><label>النموذج</label><input class="inp" id="aim" dir="ltr" value="${esc(S.settings.aiModel || 'claude-sonnet-5-5')}" style="max-width:260px"></div></div>
    <button class="btn" id="exsave">💾 حفظ إعدادات الاختبارات</button>`;
  if (!isLocal()) { api('hasSecret').then(r => { if (r.ok) $('#aist').innerHTML = r.has ? '<span class="chip green">✔️ المفتاح محفوظ</span>' : '<span class="chip gray">لم يُضف بعد</span>'; }).catch(() => {}); $('#aisave').onclick = async () => { const r = await api('setSecret', { value: $('#aik').value }); toast(r.ok ? '✔️ حُفظ المفتاح' : '⚠️ ' + r.error); if (r.ok) { $('#aik').value = ''; $('#aist').innerHTML = '<span class="chip green">✔️ المفتاح محفوظ</span>'; } }; }
  $('#exsave').onclick = () => { const scale = sc.map((x, i) => ({ label: $(`[data-sl="${i}"]`, box).value.trim(), min: +$(`[data-sm="${i}"]`, box).value || 0 })); const rs = {}; $$('[data-rs]', box).forEach(c => rs[c.dataset.rs] = c.checked ? 1 : 0); saveSettings({ examScale: scale, examReportShow: rs, parentShowExams: $('#pse').checked, parentShowMedia: $('#psm').checked, teacherExams: $('#pte').checked, examGrading: $('#pgm').value, aiModel: $('#aim').value.trim() }); toast('✔️ حُفظ'); };
}
