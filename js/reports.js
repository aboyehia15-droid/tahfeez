/* ===================== التقارير ===================== */
const REPORTS = [
  ['student', '👦 تقرير طالب شامل'], ['exam', '📝 تقرير درجات اختبار (لكل طالب)'], ['examclass', '📋 كشف درجات الاختبار (مادة أو جميع المواد)'], ['week', '🗓️ جدول الأسبوع (كشف المتابعة)'], ['class', '🏫 التقرير الإجمالي للفصل والترتيب'],
  ['all', '🧭 لوحة المشرف (كل الفصول والمعلمين)'], ['att', '📅 تقرير الحضور والغياب'], ['noor', '🔤 تقرير النورانية'], ['zad', '🌸 تقرير زاد الطفل'],
  ['cur', '📚 تقرير المناهج (الحروف والأرقام…)'], ['errors', '✏️ تقرير الأخطاء والتصويب'], ['examerr', '❌ أخطاء الطلاب في الاختبارات'], ['fees', '💰 تقرير الرسوم'], ['students', '👥 كشف بيانات الطلاب'], ['internal', '🔍 تقرير المتابعة الداخلية']
];
let REP = { one: false, sort: 'cls', sf: ['name', 'idNumber', 'nationality', 'birthDate', 'age', 'guardianName', 'guardianPhone'], type: 'student', period: 'month', ref: '', from: '', to: '', cls: '', stu: '', blank: false, allStu: false, subs: { quran: 1, noor: 1, zad: 1, att: 1, notes: 1, fees: 1 } };

/* ——— ❌ تقرير أخطاء الطلاب في الاختبارات (حسب نوع الاختبار والطالب) ——— */
function examErrReport(list, from, to, periodLbl) {
  const kind = REP.exKind || ''; const all = REP.period === 'all';
  const blocks = [], sum = [];
  list.forEach(st => {
    const rows = T('results').filter(r => r.studentId === st.id && !r.absent).map(r => ({ r, ex: byId('exams', r.examId) })).filter(x => x.ex && (!kind || x.ex.kind === kind) && (all || ((!from || x.ex.date >= from) && (!to || x.ex.date <= to)))).sort((a, b) => a.ex.date < b.ex.date ? 1 : -1);
    let n = 0; const parts = rows.map(({ r, ex }) => { const px = personalExam(ex, st, r, true); const h = examErrorsHTML(px, st, r, true); if (!h) return ''; const wrong = px.subjects.reduce((a, s) => a + (s.questions || []).filter(q => r.q && r.q[q.id] != null && r.q[q.id] !== '' && +r.q[q.id] < q.mark).length, 0) + ((r.quran && r.quran.newErrs) || []).length + Object.values(r.noorErr || {}).reduce((a, e) => a + (e || []).length, 0); n += wrong;
      return `<div class="rep-sec">${EXAM_KIND_ICON[ex.kind] || '📝'} ${esc(ex.title)} — ${fmtDate(ex.date, false)} <span class="chip red" style="margin-inline-start:6px">${toAr(wrong)} ${wrong > 2 && wrong < 11 ? "أخطاء" : "خطأ"}</span>${(ex.subjects || []).length ? ' <span class="small muted">' + ex.subjects.map(s => s.icon + ' ' + esc(s.name)).join(' · ') + '</span>' : ''}</div>${h}`; }).filter(Boolean);
    sum.push({ st, n, ex: parts.length });
    if (parts.length) blocks.push(`<div class="report page-break" style="margin-bottom:14px">${repHeader('أخطاء الطالب في الاختبارات', (kind ? EXAM_KINDS[kind] : 'كل الاختبارات') + ' — ' + periodLbl)}<div class="rep-meta"><span>الطالب: <b>${esc(st.name)}</b></span><span>الفصل: <b>${esc((classOf(st) || {}).name || '')}</b></span><span>عدد الأخطاء: <b style="color:var(--red)">${toAr(n)}</b></span></div>${parts.join('')}<div class="rep-foot"><span>المعلم: ${esc((teacherOf(classOf(st)) || {}).name || '')}</span><span>ولي الأمر: ..................</span></div></div>`);
  });
  if (!blocks.length) return `<div class="card empty"><span class="e">🌟</span>لا توجد أخطاء مسجّلة في ${kind ? esc(EXAM_KINDS[kind]) : 'الاختبارات'} خلال هذه الفترة${all ? '' : ' — جرّب «منذ البداية»'}</div>`;
  const head = list.length > 1 ? `<div class="report" style="margin-bottom:14px">${repHeader('ملخص أخطاء الطلاب في الاختبارات', (kind ? EXAM_KINDS[kind] : 'كل الاختبارات') + ' — ' + periodLbl)}<table class="tbl"><tr><th>م</th><th>الطالب</th><th>الفصل</th><th>اختبارات فيها أخطاء</th><th>عدد الأخطاء</th></tr>${sum.filter(x => x.n || x.ex).sort((a, b) => b.n - a.n).map((x, i) => `<tr><td>${toAr(i + 1)}</td><td class="r"><b>${esc(x.st.name)}</b></td><td class="small">${esc((classOf(x.st) || {}).name || '')}</td><td>${toAr(x.ex)}</td><td style="color:var(--red);font-weight:800">${toAr(x.n)}</td></tr>`).join('')}</table></div>` : '';
  return head + blocks.join('');
}
function viewReports(v, sub, arg) {
  if (sub && REPORTS.some(r => r[0] === sub)) { REP.type = sub; if (arg) { if (sub === 'student') { REP.stu = arg; const s = byId('students', arg); if (s) REP.cls = s.classId; } else REP.cls = arg; } history.replaceState(null, '', '#/reports'); }
  const classes = myClasses();
  const ALLC = REP.cls === '*' && !['all', 'fees', 'exam', 'examclass'].includes(REP.type);
  const XALL = REP.cls === '*' && REP.type === 'examclass' && canAdmin();
  if (REP.cls === '*' && !ALLC && !XALL) REP.cls = '';
  if (!ALLC && !XALL && (!REP.cls || !classes.some(c => c.id === REP.cls))) REP.cls = REP.type === 'fees' && REP.cls === '' ? '' : (classes[0] || {}).id || '';
  if (ALLC && REP.type === 'student') REP.allStu = true;
  if (!REP.ref) REP.ref = todayISO();
  if (REP.type === 'week') REP.period = 'week';
  const types = REPORTS.filter(r => (r[0] !== 'internal' || canIntPage()) && (r[0] !== 'fees' || (canAdmin() && features().fees)) && (r[0] !== 'all' || canAdmin()) && (r[0] !== 'noor' || features().noor) && (r[0] !== 'zad' || features().zad));
  REP._cids = classes.map(c => c.id);
  const studs = ALLC ? sortStuds(classes.flatMap(c => studentsOfClass(c.id))) : repStuds(REP.cls);
  if ((REP.type === 'student' || REP.type === 'exam' || REP.type === 'examerr') && !studs.some(s => s.id === REP.stu)) REP.stu = (studs[0] || {}).id || '';
  const needCls = !['all', 'fees'].includes(REP.type) || REP.type === 'fees';
  v.innerHTML = `<div class="page-head"><h2>📊 التقارير</h2><span class="sp"></span><button class="btn" id="rprint">🖨️ طباعة / PDF</button><button class="btn light" id="rxls">📤 تصدير (Excel · Word · PDF)</button>${!['fees', 'exam', 'examclass', 'all', 'internal', 'students'].includes(REP.type) ? '<button class="btn light" id="rrecs" title="حذف أيام أو بنود من السجلات">🗂️ إدارة السجلات</button>' : ''}${((REP.type === 'student' && REP.stu) || ((REP.type === 'exam' || REP.type === 'examclass') && REP.exam)) ? `<button class="btn wa" id="rwa">💬 ${REP.allStu || REP.type === 'examclass' ? 'إرسال لأولياء الأمور' : 'إرسال لولي الأمر'}</button>` : ''}</div>
    <div class="card rep-controls no-print" style="padding:12px">
      <div class="grid g3">
        <div class="field"><label>نوع التقرير</label><select class="inp" id="rt">${types.filter(t => t[0] !== 'cur').map(([k, t]) => `<option value="${k}" ${REP.type === k ? 'selected' : ''}>${t}</option>`).join('')}<optgroup label="📚 المناهج">${curricula().filter(c => subjectsOf(REP.cls ? [REP.cls] : null).includes(c.id)).map(c => `<option value="cur:${c.id}" ${REP.type === 'cur' && REP.cur === c.id ? 'selected' : ''}>${c.icon} تقرير ${esc(c.name)}</option>`).join('')}</optgroup></select></div>
        ${needCls ? `<div class="field"><label>الفصل</label><select class="inp" id="rc">${REP.type === 'fees' ? '<option value="">كل الفصول</option>' : !['all', 'exam', 'examclass'].includes(REP.type) ? `<option value="*" ${ALLC ? 'selected' : ''}>🏫 كل الفصول — جميع الطلاب (${classes.length})</option>` : REP.type === 'examclass' && canAdmin() ? `<option value="*" ${REP.cls === '*' ? 'selected' : ''}>🏫 جميع الطلاب — كل فصول الاختبار</option>` : ''}${classes.map(c => `<option value="${c.id}" ${REP.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>` : ''}
        ${REP.type === 'examerr' ? `<div class="field"><label>نوع الاختبار</label><select class="inp" id="rxk"><option value="">كل الاختبارات</option>${Object.entries(EXAM_KINDS).map(([k, t]) => `<option value="${k}" ${REP.exKind === k ? 'selected' : ''}>${EXAM_KIND_ICON[k] || ''} ${t}</option>`).join('')}</select></div>` : ''}
        ${REP.type === 'examerr' ? `<div class="field"><label>&nbsp;</label><label class="chip gold" style="padding:8px 10px"><input type="checkbox" id="rall2" ${REP.allStu || ALLC ? 'checked' : ''} ${ALLC ? 'disabled' : ''}> 👥 جميع طلاب الفصل</label></div>` : ''}
        ${REP.type === 'student' || REP.type === 'exam' || REP.type === 'examerr' ? `<div class="field"><label>الطالب</label><select class="inp" id="rs" ${REP.allStu || ALLC ? 'disabled' : ''}>${studs.map(s => `<option value="${s.id}" ${REP.stu === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>` : ''}
      </div>
      ${REP.type === 'exam' || REP.type === 'examclass' ? examReportControls() : ''}
      ${!['fees', 'exam', 'examclass', 'students'].includes(REP.type) ? `<div class="row" style="margin-top:4px"><div class="tabs" style="margin:0">${(REP.type === 'week' ? [['week', 'أسبوع']] : [['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري'], ['custom', 'من تاريخ إلى تاريخ'], ['all', 'منذ البداية']]).map(([k, t]) => `<button data-p="${k}" class="${REP.period === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        ${REP.period === 'custom' ? `<input type="date" class="inp" id="rf" value="${REP.from || REP.ref}" style="width:auto"> <span>إلى</span> <input type="date" class="inp" id="rto" value="${REP.to || REP.ref}" style="width:auto">` : REP.period !== 'all' ? `<input type="date" class="inp" id="rref" value="${REP.ref}" style="width:auto"><span class="small muted">${REP.period === 'week' ? 'اختر أي يوم من الأسبوع' : REP.period === 'month' ? 'اختر أي يوم من الشهر' : ''}</span>` : ''}</div>` : ''}
      ${REP.type === 'student' ? `<div class="row small" style="margin-top:8px">${[['quran', '📖 القرآن'], ['noor', '🔤 النورانية'], ['zad', '🌸 زاد الطفل'], ['att', '📅 الحضور'], ['notes', '📝 الملاحظات والأخطاء'], ['fees', '💰 الرسوم'], ['exams', '📝 الاختبارات']].filter(([k]) => k === 'att' || k === 'notes' || k === 'exams' || (features()[k] && (k === 'fees' || subjectsOf(REP.cls ? [REP.cls] : null).includes(k)))).map(([k, t]) => `<label class="chip"><input type="checkbox" class="rsub" value="${k}" ${REP.subs[k] ? 'checked' : ''}> ${t}</label>`).join('')}${curricula().filter(c => classSubjects(byId('classes', REP.cls) || classOf(byId('students', REP.stu))).includes(c.id)).map(c => `<label class="chip" style="background:${c.color}22;color:${c.color}"><input type="checkbox" class="rsub" value="c_${c.id}" ${REP.subs['c_' + c.id] !== 0 ? 'checked' : ''}> ${c.icon} ${esc(c.name)}</label>`).join('')}<label class="chip gold"><input type="checkbox" id="rall" ${REP.allStu ? 'checked' : ''}> تقارير جميع طلاب الفصل</label></div>` : ''}
      ${!['all', 'exam', 'examclass'].includes(REP.type) ? `<div class="row small" style="margin-top:8px;flex-wrap:wrap;gap:10px;align-items:center">${ALLC && !['student', 'fees'].includes(REP.type) ? `<label class="chip" style="padding:5px 10px;cursor:pointer"><input type="checkbox" id="rone" ${REP.one ? 'checked' : ''}> 📋 جميع الطلاب في كشف واحد</label>` : ''}<label class="row" style="gap:6px">ترتيب الطلاب: <select class="inp" id="rsort" style="width:auto;padding:4px 8px">${REP_SORTS.map(([k, t]) => `<option value="${k}" ${REP.sort === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>` : ''}
      ${REP.type === 'fees' ? `<label class="row small" style="margin-top:8px"><input type="checkbox" id="rrcp" ${showRcpt() ? 'checked' : ''}> 🧾 إظهار الإيصالات أمام كل سداد (في العرض والطباعة والتصدير)</label>` : ''}
      ${REP.type === 'students' ? `<div class="row small" style="margin-top:8px;flex-wrap:wrap;gap:4px"><b>الخانات:</b>${STU_COLS().map(([k, t]) => `<label class="chip" style="padding:4px 9px"><input type="checkbox" class="rsf" value="${k}" ${REP.sf.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>` : ''}
      ${REP.type === 'week' ? `<label class="row small" style="margin-top:8px"><input type="checkbox" id="rblank" ${REP.blank ? 'checked' : ''}> نموذج فارغ للتعبئة الورقية</label>` : ''}
    </div>
    <div id="rout"></div>`;
  const re = () => render();
  $('#rt').onchange = e => { REP.type = e.target.value; if (REP.type.startsWith('cur:')) { REP.cur = REP.type.slice(4); REP.type = 'cur'; } if (REP.type !== 'week' && REP.period === 'week' && REP.type !== 'student') REP.period = 'month'; re(); };
  const rc = $('#rc'); if (rc) rc.onchange = e => { REP.cls = e.target.value; REP.stu = ''; re(); };
  const rex = $('#rexam'); if (rex) rex.onchange = e => { REP.exam = e.target.value; REP.exSub = ''; re(); };
  const rxs = $('#rexsub'); if (rxs) rxs.onchange = e => { REP.exSub = e.target.value; re(); };
  $$('.rshow', v).forEach(c => c.onchange = () => { REP.show[c.value] = c.checked ? 1 : 0; re(); });
  const rcu = $('#rcur'); if (rcu) rcu.onchange = e => { REP.cur = e.target.value; re(); };
  const rs = $('#rs'); if (rs) rs.onchange = e => { REP.stu = e.target.value; re(); };
  const rxk = $('#rxk'); if (rxk) rxk.onchange = e => { REP.exKind = e.target.value; re(); };
  const ra2 = $('#rall2'); if (ra2) ra2.onchange = e => { REP.allStu = e.target.checked; re(); };
  $$('[data-p]', v).forEach(b => b.onclick = () => { REP.period = b.dataset.p; re(); });
  const rr = $('#rref'); if (rr) rr.onchange = e => { REP.ref = e.target.value || todayISO(); re(); };
  const rf = $('#rf'); if (rf) { rf.onchange = e => { REP.from = e.target.value; re(); }; $('#rto').onchange = e => { REP.to = e.target.value; re(); }; }
  $$('.rsub', v).forEach(c => c.onchange = () => { REP.subs[c.value] = c.checked ? 1 : 0; re(); });
  const ra = $('#rall'); if (ra) ra.onchange = e => { REP.allStu = e.target.checked; re(); };
  const rb = $('#rblank'); if (rb) rb.onchange = e => { REP.blank = e.target.checked; re(); };
  const rone = $('#rone'); if (rone) rone.onchange = e => { REP.one = e.target.checked; re(); };
  const rsort = $('#rsort'); if (rsort) rsort.onchange = e => { REP.sort = e.target.value; re(); };
  const rrcp = $('#rrcp'); if (rrcp) rrcp.onchange = e => { setShowRcpt(e.target.checked); re(); };
  $$('.rsf', v).forEach(c => c.onchange = () => { REP.sf = STU_COLS().map(x => x[0]).filter(k => k === c.value ? c.checked : REP.sf.includes(k)); re(); });
  const [from, to] = periodRange(REP.period, REP.ref, REP.from, REP.to);
  const out = $('#rout');
  const periodLbl = REP.period === 'all' ? 'منذ البداية' : from === to ? fmtDate(from) + ' — ' + hijri(from) : 'من ' + fmtDate(from, false) + ' إلى ' + fmtDate(to, false) + (REP.period === 'month' ? ' (' + MONTHS[parseISO(from).getMonth()] + ')' : '');
  // كل الفصول: تقرير لكل فصل في صفحة مستقلة (الفصول التي تدرس المادة فقط)
  const per = (fn, subj) => { const ids = ALLC ? classes.map(c => c.id).filter(id => !subj || classSubjects(byId('classes', id)).includes(subj)) : [REP.cls]; if (ALLC && REP.one && ids.length) { REP._cids = ids; return `<div class="report">${fn(ALL_CID)}</div>`; } return ids.length ? ids.map((id, i) => `<div class="report ${i < ids.length - 1 ? 'page-break' : ''}" style="margin-bottom:14px">${fn(id)}</div>`).join('') : '<div class="card empty">لا توجد فصول تدرس هذه المادة</div>'; };
  const R = {
    exam: () => examReportOut(studs, true),
    examclass: () => examReportOut(studs, false),
    examerr: () => examErrReport(REP.allStu || ALLC ? studs : studs.filter(s => s.id === REP.stu), from, to, periodLbl),
    student: () => REP.allStu ? studs.map((s, i) => `<div class="report ${i < studs.length - 1 ? 'page-break' : ''}" style="margin-bottom:14px">${studentReport(s, from, to, periodLbl, REP.subs)}</div>`).join('') : REP.stu ? `<div class="report">${studentReport(byId('students', REP.stu), from, to, periodLbl, REP.subs)}</div>` : '<div class="card empty">لا يوجد طلاب</div>',
    week: () => per(c => weekReport(c, from, REP.blank)),
    class: () => per(c => classReport(c, from, to, periodLbl)),
    all: () => `<div class="report">${allReport(from, to, periodLbl)}</div>`,
    att: () => per(c => attReport(c, from, to, periodLbl)),
    noor: () => per(c => noorReport(c, from, to, periodLbl), 'noor'),
    zad: () => per(c => zadReport(c, from, to, periodLbl), 'zad'),
    cur: () => per(c => curReport(c, REP.cur || (curricula()[0] || {}).id, from, to, periodLbl), REP.cur || (curricula()[0] || {}).id),
    errors: () => per(c => errorsReport(c, from, to, periodLbl)),
    internal: () => per(c => internalReport(c, from, to, periodLbl)),
    fees: () => `<div class="report">${feesReport(REP.cls)}</div>`,
    students: () => `<div class="report">${studentsDataReport(ALLC ? classes.map(c => c.id) : [REP.cls], REP.sf, ALLC && REP.one)}</div>`
  };
  out.innerHTML = classes.length || REP.type === 'fees' || REP.type === 'all' ? R[REP.type]() : '<div class="card empty">لا توجد فصول بعد</div>';
  mobileTables(out); fillRcpThumbs(out);
  if (!can('export')) { $('#rprint').remove(); $('#rxls').remove(); }
  else $('#rprint').onclick = () => printLandscape();
  const rrc = $('#rrecs'); if (rrc) rrc.onclick = () => { const list = REP.type === 'student' && REP.stu && !REP.allStu ? [byId('students', REP.stu)] : REP.type === 'all' ? T('students').filter(x => x.status === 'active') : studs; recordsManager(list, REP.period === 'all' ? '' : from, REP.period === 'all' ? '' : to, 'إدارة سجلات المتابعة'); };
  if ($('#rxls')) $('#rxls').onclick = () => REP.type === 'fees' ? feesExportStart(REP.cls, null, 'تقرير الرسوم' + (REP.cls && byId('classes', REP.cls) ? ' — ' + byId('classes', REP.cls).name : '')) : exportMenu(() => { if (REP.type !== 'fees') return out; const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1100px'; box.innerHTML = `<div class="report">${feesReport(REP.cls, { rcpt: true })}</div>`; document.body.appendChild(box); setTimeout(() => box.remove(), 120000); return box; }, (REP.type === 'cur' ? 'تقرير ' + ((curById(REP.cur) || {}).name || 'منهج') : REPORTS.find(r => r[0] === REP.type)[1].replace(/^\S+\s/, '')) + (ALLC ? ' — كل الفصول' : REP.cls && byId('classes', REP.cls) ? ' — ' + byId('classes', REP.cls).name : ''));
  const rw = $('#rwa'); if (rw) rw.onclick = () => { if (REP.type === 'exam' || REP.type === 'examclass') { const ex = byId('exams', REP.exam); if (!ex) return; const list = (REP.type === 'examclass' || REP.allStu ? studs : studs.filter(s => s.id === REP.stu)).filter(s => getRes(ex.id, s.id)); return waCompose('exam', list, { ex }); } const list = REP.allStu ? studs : [byId('students', REP.stu)]; waCompose('period', list, { from, to, label: periodLbl }); };
}
async function exportTables(root, name) {
  await loadXLSX(); const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  $$('table', root).forEach((t, i) => { const ws = XLSX.utils.table_to_sheet(t, { raw: true }); ws['!views'] = [{ RTL: true }]; XLSX.utils.book_append_sheet(wb, ws, (name.slice(0, 24) + ' ' + (i + 1)).slice(0, 31)); });
  if (!wb.SheetNames.length) return toast('لا توجد جداول');
  XLSX.writeFile(wb, name + '.xlsx');
}

function kpis(list) { return `<div class="kpis">${list.map(([v, t]) => `<div class="kpi"><div class="v">${v}</div><div class="t">${t}</div></div>`).join('')}</div>`; }
function studentReport(s, from, to, periodLbl, subs) {
  const c = classOf(s); const t = teacherOf(c); const o = statsOf(s.id, from, to); const f = features();
  // لا يظهر في التقرير إلا ما يدرسه الطالب: مواد فصله، أو ما سُجّل له فعلاً في الفترة
  const cls = classSubjects(c);
  const studies = k => cls.includes(k) || o.recs.some(r => k === 'quran' ? hasSeg(r.hifz) || hasSeg(r.review) || hasSeg(r.far) : k === 'noor' ? r.noor && r.noor.lesson : k === 'zad' ? (r.zad || []).length : isCur(k) ? (r.cur || {})[k] && r.cur[k].lesson : false);
  const rank = c ? (rankClass(c.id, from, to).find(x => x.s.id === s.id) || {}).rank : '';
  const rs = o.recs;
  let h = repHeader('تقرير متابعة الطالب', periodLbl);
  h += `<div class="rep-meta"><span>الطالب: <b>${esc(s.name)}</b></span><span>الفصل: <b>${esc(c ? c.name : '—')}</b></span><span>المعلم: <b>${esc(t ? t.name : '—')}</b></span>${s.birthDate ? `<span>العمر: <b>${ageFrom(s.birthDate)}</b></span>` : ''}${S.settings.supervisor ? `<span>المشرف: <b>${esc(S.settings.supervisor)}</b></span>` : ''}</div>`;
  if (studies('quran')) h += kpis([[num(o.hifz), '📖 أوجه الحفظ'], [num(o.reviewAll), '🔁 أوجه المراجعة (قريبة وبعيدة)'], [num(o.total), '✳️ الإجمالي'], [rank ? rank + ' / ' + studentsOfClass(s.classId).length : '—', '🏆 الترتيب في الفصل'], [(o.p + o.l) + ' / ' + o.days, '📅 الحضور'], [levelOf(o), '🎖️ المستوى']]);
  else h += kpis([[rank ? rank + ' / ' + studentsOfClass(s.classId).length : '—', '🏆 الترتيب في الفصل'], [o.p || 0, '✅ أيام الحضور'], [o.a || 0, '❌ الغياب']]);
  if (subs.quran && f.quran && studies('quran')) {
    const qr = rs.filter(r => (hasSeg(r.hifz)) || (hasSeg(r.review)) || (hasSeg(r.far)) || r.att === 'a');
    h += `<div class="rep-sec">📖 القرآن الكريم — الحفظ والمراجعة</div>`;
    h += qr.length ? `<table class="tbl"><tr><th>اليوم</th><th>التاريخ</th><th>الحضور</th><th>الحفظ (السورة)</th><th>أوجه</th><th>التقدير</th><th>المراجعة القريبة</th><th>أوجه</th><th>التقدير</th><th>المراجعة البعيدة</th><th>أوجه</th><th>التقدير</th><th>الأخطاء والتصويب</th></tr>${qr.map(r => `<tr><td>${dayName(r.date)}</td><td>${fmtDate(r.date, false)}</td>${r.att === 'a' ? '<td colspan="11" style="color:var(--red);font-weight:700">غائب</td>' : `<td>${ATT[r.att] ? ATT[r.att][0] : ''}</td>${['hifz', 'review', 'far'].map(k => `<td class="r">${hasSeg(r[k]) ? '<b>' + esc(qSurahs(r[k])) + '</b>' : '—'}</td><td>${hasSeg(r[k]) ? qPagesOf(r[k]) : ''}</td><td>${r[k] ? gradeLabel(r[k].grade) : ''}</td>`).join('')}<td class="r small">${(r.errors || []).filter(e => ['hifz', 'review', 'far'].includes(e.sub)).map(e => errText(e)).join('<br>')}</td>`}</tr>`).join('')}<tr style="font-weight:800"><td colspan="4">الإجمالي</td><td>${num(o.hifz)}</td><td></td><td></td><td>${num(o.review)}</td><td></td><td></td><td>${num(o.far)}</td><td></td><td></td></tr></table>` : '<div class="muted small">لا توجد تسجيلات في هذه الفترة</div>';
    const memo = memorizedSet(allRecsOf(s.id)); const prog = surahProgress(memo); const done = prog.map((p, i) => [p, i]).filter(x => x[0] > 0);
    if (done.length) h += `<div class="small" style="margin-top:6px"><b>السور المحفوظة حتى الآن (${num(pagesOfSet(memo))} وجه):</b> ${done.map(([p, i]) => Q.names[i] + (p < 1 ? ' (' + Math.round(p * 100) + '%)' : ' ✓')).join('، ')}</div>`;
  }
  if (subs.noor && f.noor && studies('noor')) {
    const nr = rs.filter(r => (r.noor && r.noor.lesson) || r.noorRev);
    h += `<div class="rep-sec">🔤 القاعدة النورانية</div>` + (nr.length ? `<table class="tbl"><tr><th>التاريخ</th><th>الدرس</th><th>من (سطر/بند)</th><th>إلى بند</th><th>التقدير</th><th>أخطاء</th><th>مراجعة الدروس</th></tr>${nr.map(r => !r.noor ? `<tr><td>${fmtDate(r.date)}</td><td colspan="5"></td><td class="r small">${esc(noorRevText(r.noorRev))} ${gradeLabel(r.noorRev.grade)}</td></tr>` : `<tr><td>${fmtDate(r.date)}</td><td class="r">${noorSegs(r.noor).map(g => esc(NOORANIA[g.lesson - 1].title)).join('<br>')}</td><td>${r.noor.lf ? '<b>' + noorLinesText(r.noor) + '</b><br>' : ''}${r.noor.from || ''}${r.noor.from ? ' «' + esc(NOORANIA[r.noor.lesson - 1].items[r.noor.from - 1] || '') + '»' : ''}</td><td>${r.noor.to || ''}${r.noor.to ? ' «' + esc(NOORANIA[r.noor.lesson - 1].items[r.noor.to - 1] || '') + '»' : ''}</td><td>${gradeLabel(r.noor.grade)}</td><td class="r small">${(r.errors || []).filter(e => e.sub === 'noor').map(e => errLine(e)).join('<br>')}</td><td class="r small">${r.noorRev ? esc(noorRevText(r.noorRev)) + ' ' + gradeLabel(r.noorRev.grade) : ''}</td></tr>`).join('')}</table>` : '<div class="muted small">لا توجد تسجيلات</div>');
  }
  curricula().map(x => x.id).filter(cid => studies(cid) && subs['c_' + cid] !== 0).forEach(cid => { h += curStudentSection(s, cid, rs); });
  if (subs.zad && f.zad && studies('zad')) {
    const zr = []; rs.forEach(r => (r.zad || []).forEach((z, zi, za) => zr.push(Object.assign({ date: r.date, errs: (r.errors || []).filter(e => e.sub === 'zad' && (e.word === z.item || (!za.some(q => q.item === e.word) && zi === za.length - 1))) }, z))));
    h += `<div class="rep-sec">🌸 زاد الطفل المسلم</div>` + (zr.length ? `<table class="tbl"><tr><th>التاريخ</th><th>المجال</th><th>البند</th><th>التقدير</th><th>الأخطاء والتصويب</th></tr>${zr.map(z => { const cat = zadCurriculum().find(c => c.id === z.cat) || {}; return `<tr><td>${fmtDate(z.date)}</td><td>${cat.icon || ''} ${esc(cat.name || '')}</td><td class="r">${esc(z.item)}</td><td>${gradeLabel(z.grade)}</td><td class="r small">${(z.errs || []).map(e => errLine(e)).join('<br>')}</td></tr>`; }).join('')}</table>` : '<div class="muted small">لا توجد تسجيلات</div>');
  }
  if (subs.exams !== 0) h += studentExamsSection(s, from, to);
  if (subs.att) { const ab = rs.filter(r => r.att === 'a' || r.att === 'e' || r.att === 'l'); h += `<div class="rep-sec">📅 الحضور والغياب</div><div class="small">حاضر: <b>${o.p}</b> — متأخر: <b>${o.l}</b> — مستأذن: <b>${o.e}</b> — غائب: <b style="color:var(--red)">${o.a}</b> — نسبة الحضور: <b>${o.attPct}%</b></div>${ab.length ? `<div class="small" style="margin-top:4px">${ab.map(r => `<span class="chip ${r.att === 'a' ? 'red' : r.att === 'l' ? 'gold' : 'blue'}">${ATT[r.att][0]}: ${fmtDate(r.date)}</span>`).join(' ')}</div>` : ''}`; }
  if (subs.notes) {
    const nn = rs.filter(r => r.note || r.behavior || (r.errors || []).some(e => e.sub === 'zad'));
    if (nn.length) h += `<div class="rep-sec">📝 ملاحظات المعلم والسلوك</div><table class="tbl"><tr><th>التاريخ</th><th>السلوك</th><th>ملاحظة المعلم</th></tr>${nn.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${stars(r.behavior)}</td><td class="r">${esc(r.note || '')}</td></tr>`).join('')}</table>`;
  }
  if (subs.fees && f.fees && canAdmin()) { const dd = discountsOf(s), fe = feeOf(s), pa = paidOf(s); h += `<div class="rep-sec">💰 الرسوم</div><div class="small">${s.feeExempt ? '<b>🎓 معفى من الرسوم</b>' : `الأساسية: <b>${num(dd.base)}</b>${dd.total ? ` — الخصم: <b>${num(dd.total)}</b> (${[dd.sib ? 'أخوة' : '', dd.spec ? 'خاص' : ''].filter(Boolean).join('، ')}) — الصافي: <b>${num(fe)}</b>` : ''} — المسدد: <b style="color:var(--green)">${num(pa)}</b> — المتبقي: <b style="color:var(--red)">${num(Math.max(0, fe - pa))}</b> ${S.settings.currency}`}</div>`; }
  h += `<div class="rep-foot"><span>معلم الفصل: ${esc(t ? t.name : '')}</span><span>المشرف: ${esc(S.settings.supervisor || '')}</span><span>تاريخ الطباعة: ${fmtDate(todayISO(), false)}</span></div>`;
  return h;
}
function errText(e) { return errLine(e, true); }
/* القرآن في الكشوف: اسم السورة وعدد الأوجه */
function qSurahs(x) { return segs(x).map(g => { const a = Q.names[g.s1 - 1], z = Q.names[(g.s2 || g.s1) - 1]; return a === z ? a : a + ' ← ' + z; }).join('، '); }
function qPagesOf(x) { const p = x.pages != null && !(x.extra || []).length ? x.pages : segPages(x); return num(Math.round(p * 100) / 100); }
function weekReport(cid, ws, blank) {
  const c = repClass(cid); if (!c) return '<div class="empty">اختر فصلاً</div>';
  const t = teacherOf(c); const subj = classSubjects(c);
  const days = []; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if ((S.settings.workDays || [0, 1, 2, 3, 4]).includes(parseISO(d).getDay())) days.push(d); }
  const studs = repStuds(cid);
  const recs = {}; studs.forEach(st => days.forEach(d => { recs[st.id + d] = getRec(st.id, d); }));
  const anyRec = f => studs.some(st => days.some(d => { const r = recs[st.id + d]; return r && f(r); }));
  const g = v => v ? `<span class="wk-g">${gradeLabel(v)}</span>` : '';
  const q = k => r => hasSeg(r[k]) ? `<b>${esc(qSurahs(r[k]))}</b><span class="wk-p">${qPagesOf(r[k])} وجه</span>${g(r[k].grade)}` : '';
  // صفوف المواد حسب مواد الفصل
  const rows = [];
  if (subj.includes('quran')) {
    rows.push(['📖 الحفظ', q('hifz'), 'quran'], ['🔁 المراجعة', q('review'), 'quran']);
    if (blank || anyRec(r => hasSeg(r.far))) rows.push(['🕰️ مراجعة بعيدة', q('far'), 'quran']);
  }
  if (subj.includes('noor')) rows.push(['🔤 النورانية', r => [r.noor && r.noor.lesson ? `<b>${noorSegs(r.noor).map(x => 'د' + x.lesson).join(' + ')}</b>${r.noor.lf ? `<span class="wk-p">${noorLinesText(r.noor)}</span>` : r.noor.from ? `<span class="wk-p">${r.noor.from}–${r.noor.to || r.noor.from}</span>` : ''}${g(r.noor.grade)}` : '', r.noorRev ? `<span class="wk-rev">مراجعة: ${(r.noorRev.lessons || []).map(n => 'د' + n).join('، ')}</span>` : ''].join(''), 'noor']);
  subj.filter(isCur).forEach(k => { const cu = curById(k); if (!cu) return; rows.push([cu.icon + ' ' + cu.name, r => { const x = (r.cur || {})[k]; return [x && x.lesson ? `<b>${curSegs(x).map(z => esc(curShort((cu.lessons[z.lesson - 1] || {}).t || ''))).join(' + ')}</b>${g(x.grade)}` : '', (r.curRev || {})[k] ? `<span class="wk-rev">مراجعة: ${esc(curRevText(k, r.curRev[k]))}</span>` : ''].join(''); }, k]); });
  if (subj.includes('zad')) rows.push(['🌸 زاد الطفل', r => [(r.zad || []).map(z => esc(z.item) + (z.grade ? ' ' + g(z.grade) : '')).join('<br>'), r.zadRev ? `<span class="wk-rev">مراجعة: ${esc(zadRevText(r.zadRev))}</span>` : ''].join(''), 'zad']);
  if (!rows.length) rows.push(['المتابعة', () => '']);
  let h = repHeader('كشف متابعة الحلقة — جدول الأسبوع', 'الأسبوع من ' + fmtDate(days[0] || ws) + ' إلى ' + fmtDate(days[days.length - 1] || ws) + ' — ' + hijri(days[0] || ws));
  h += `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span>${c.all ? '' : `<span>المعلم: <b>${esc(t ? t.name : '')}</b></span>`}${S.settings.supervisor ? `<span>المشرف: <b>${esc(S.settings.supervisor)}</b></span>` : ''}<span>عدد الطلاب: <b>${studs.length}</b></span></div>`;
  h += `<div class="tbl-wrap wk-wrap"><table class="tbl week-tbl no-stack"><thead><tr><th class="wk-n">م</th><th class="wk-name">اسم الطالب</th>${xTh(cid)}<th class="wk-sub">المادة</th>${days.map(d => `<th>${dayName(d)}<br><small>${fmtDate(d, false)}</small></th>`).join('')}${blank ? '' : '<th class="wk-tot">أوجه الحفظ</th><th class="wk-tot">أوجه المراجعة</th><th class="wk-tot">الغياب</th>'}</tr></thead><tbody>`;
  studs.forEach((st, i) => {
    const o = blank ? null : statsOf(st.id, days[0], days[days.length - 1]);
    // في الكشف المعبّأ تظهر المواد التي درسها الطالب هذا الأسبوع فقط (الكشف الفارغ يظهر كل المواد)
    const myS = classSubjects(classOf(st)); let mine = (blank ? rows : rows.filter(([, fn]) => days.some(d => { const r = recs[st.id + d]; return r && r.att !== 'a' && r.att !== 'e' && fn(r); }))).filter(x => cid !== ALL_CID || !x[2] || myS.includes(x[2]));
    if (!mine.length) mine = [['—', () => '']];
    const n = mine.length;
    mine.forEach(([lbl, fn], j) => {
      h += `<tr class="${j === 0 ? 'wk-first' : ''} ${i % 2 ? 'wk-odd' : ''}">`;
      if (j === 0) h += `<td rowspan="${n}" class="wk-n">${i + 1}</td><td rowspan="${n}" class="r wk-name"><b>${esc(st.name)}</b></td>${xTd(cid, st, ` rowspan="${n}"`)}`;
      h += `<td class="r wk-sub">${lbl}</td>`;
      days.forEach(d => {
        const r = recs[st.id + d];
        if (blank) { h += '<td class="wk-cell wk-blank"></td>'; return; }
        if (r && (r.att === 'a' || r.att === 'e')) { if (j === 0) h += `<td rowspan="${n}" class="${r.att === 'a' ? 'abs' : 'exc'}">${r.att === 'a' ? 'غائب' : 'مستأذن'}</td>`; return; }
        h += `<td class="r wk-cell">${r ? fn(r) : ''}${r && r.att === 'l' && j === 0 ? '<span class="wk-rev">متأخر</span>' : ''}</td>`;
      });
      if (!blank && j === 0) h += `<td rowspan="${n}" class="wk-tot"><b>${num(o.hifz)}</b></td><td rowspan="${n}" class="wk-tot"><b>${num(o.reviewAll)}</b></td><td rowspan="${n}" class="wk-tot">${o.a || 0}</td>`;
      h += '</tr>';
    });
  });
  h += `</tbody></table></div><div class="rep-foot"><span>توقيع المعلم: ..................</span><span>توقيع المشرف: ..................</span></div>`;
  return h;
}
function classReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return ''; const t = teacherOf(c);
  const rk = rankList(cid, from, to);
  const tot = rk.reduce((a, x) => (a.h += x.o.hifz, a.r += x.o.reviewAll, a.a += x.o.a, a), { h: 0, r: 0, a: 0 });
  let h = repHeader('التقرير الإجمالي للفصل مع الترتيب', lbl);
  h += `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span>${c.all ? '' : `<span>المعلم: <b>${esc(t ? t.name : '')}</b></span>`}<span>عدد الطلاب: <b>${rk.length}</b></span></div>`;
  h += kpis([[num(tot.h), 'إجمالي أوجه الحفظ'], [num(tot.r), 'إجمالي أوجه المراجعة'], [num(tot.h + tot.r), 'الإجمالي العام'], [tot.a, 'إجمالي الغياب'], [rk.length ? num((tot.h + tot.r) / rk.length) : 0, 'متوسط الأوجه للطالب']]);
  h += `<table class="tbl"><tr><th>الترتيب</th><th>اسم الطالب</th>${xTh(cid)}<th>أوجه الحفظ</th><th>أوجه المراجعة</th><th>الإجمالي</th><th>الحضور</th><th>الغياب</th><th>متوسط التقدير</th><th>النقاط</th><th>المستوى</th></tr>${rk.map(x => `<tr><td>${x.rank <= 3 ? ['🥇', '🥈', '🥉'][x.rank - 1] : x.rank}</td><td class="r"><b>${esc(x.s.name)}</b></td>${xTd(cid, x.s)}<td>${num(x.o.hifz)}</td><td>${num(x.o.reviewAll)}</td><td><b>${num(x.o.total)}</b></td><td>${x.o.p + x.o.l}</td><td>${x.o.a}</td><td>${x.o.gcnt ? gradeLabel(Math.round(x.o.gavg)) : ''}</td><td>${x.o.points}</td><td>${levelOf(x.o)}</td></tr>`).join('')}</table>`;
  return h + `<div class="rep-foot"><span>المعلم: ${esc(t ? t.name : '')}</span><span>المشرف: ${esc(S.settings.supervisor || '')}</span></div>`;
}
function allReport(from, to, lbl) {
  const rows = T('classes').map(c => { const st = studentsOfClass(c.id); const os = st.map(s => statsOf(s.id, from, to)); const sum = k => os.reduce((a, o) => a + o[k], 0); return { c, t: teacherOf(c), n: st.length, h: sum('hifz'), r: sum('reviewAll'), a: sum('a'), d: sum('days'), top: rankClass(c.id, from, to)[0] }; });
  const T2 = rows.reduce((a, x) => (a.n += x.n, a.h += x.h, a.r += x.r, a.a += x.a, a), { n: 0, h: 0, r: 0, a: 0 });
  let h = repHeader('لوحة المشرف — التقرير الإجمالي', lbl);
  h += kpis([[rows.length, 'عدد الفصول'], [new Set(rows.map(x => x.t && x.t.id).filter(Boolean)).size, 'عدد المعلمين'], [T2.n, 'عدد الطلاب'], [num(T2.h), 'إجمالي أوجه الحفظ'], [num(T2.r), 'إجمالي أوجه المراجعة'], [num(T2.h + T2.r), 'الإجمالي العام'], [T2.a, 'إجمالي الغياب']]);
  h += `<table class="tbl"><tr><th>م</th><th>الفصل</th><th>المعلم</th><th>الطلاب</th><th>أوجه الحفظ</th><th>أوجه المراجعة</th><th>الإجمالي</th><th>الغياب</th><th>نسبة الغياب</th><th>متوسط الأوجه للطالب</th><th>الأول في الفصل</th></tr>${rows.map((x, i) => `<tr><td>${i + 1}</td><td class="r"><b>${esc(x.c.name)}</b></td><td>${esc(x.t ? x.t.name : '')}</td><td>${x.n}</td><td>${num(x.h)}</td><td>${num(x.r)}</td><td><b>${num(x.h + x.r)}</b></td><td>${x.a}</td><td>${x.d ? Math.round(x.a / x.d * 100) : 0}%</td><td>${x.n ? num((x.h + x.r) / x.n) : 0}</td><td>${x.top && x.top.o.total ? '🥇 ' + esc(x.top.s.name) : ''}</td></tr>`).join('')}<tr style="font-weight:800"><td colspan="3">الإجمالي العام</td><td>${T2.n}</td><td>${num(T2.h)}</td><td>${num(T2.r)}</td><td>${num(T2.h + T2.r)}</td><td>${T2.a}</td><td colspan="3"></td></tr></table>`;
  return h;
}
function attReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return ''; const st = repStuds(cid);
  let h = repHeader('تقرير الحضور والغياب', lbl) + `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span>${c.all ? '' : `<span>المعلم: <b>${esc((teacherOf(c) || {}).name || '')}</b></span>`}</div>`;
  h += `<table class="tbl"><tr><th>م</th><th>الطالب</th>${xTh(cid)}<th>أيام مسجلة</th><th>حاضر</th><th>متأخر</th><th>مستأذن</th><th>غائب</th><th>نسبة الحضور</th><th>أيام الغياب</th></tr>${st.map((s, i) => { const o = statsOf(s.id, from, to); return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td>${xTd(cid, s)}<td>${o.days}</td><td>${o.p}</td><td>${o.l}</td><td>${o.e}</td><td style="color:${o.a ? 'var(--red)' : ''};font-weight:700">${o.a}</td><td>${o.attPct}%</td><td class="r small">${o.recs.filter(r => r.att === 'a').map(r => fmtDate(r.date, false)).join('، ')}</td></tr>`; }).join('')}</table>`;
  return h;
}
function noorReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return ''; const st = repStuds(cid);
  let h = repHeader('تقرير القاعدة النورانية', lbl) + `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span>${c.all ? '' : `<span>المعلم: <b>${esc((teacherOf(c) || {}).name || '')}</b></span>`}</div>`;
  h += `<table class="tbl"><tr><th>م</th><th>الطالب</th>${xTh(cid)}<th>الدرس الحالي</th><th>آخر بند</th><th>دروس الفترة</th><th>بنود الفترة</th><th>متوسط التقدير</th><th>بنود يخطئ فيها</th><th>التقدم في القاعدة</th></tr>${st.map((s, i) => {
    const all = recsOf(s.id).filter(r => r.noor && r.noor.lesson); const last = all[all.length - 1]; const per = all.filter(r => (!from || r.date >= from) && (!to || r.date <= to));
    const g = per.filter(r => r.noor.grade); const avg = g.length ? g.reduce((a, r) => a + r.noor.grade, 0) / g.length : 0;
    const errs = per.flatMap(r => (r.errors || []).filter(e => e.sub === 'noor' && !e.fixed).map(e => e.word)).filter(Boolean);
    const pct = last ? Math.round(((last.noor.lesson - 1) + (Math.max(last.noor.from || 0, last.noor.to || 0) / NOORANIA[last.noor.lesson - 1].items.length)) / NOORANIA.length * 100) : 0;
    return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td>${xTd(cid, s)}<td class="r">${last ? esc(NOORANIA[last.noor.lesson - 1].title) : '—'}</td><td>${last && last.noor.to ? esc(NOORANIA[last.noor.lesson - 1].items[Math.max(last.noor.from, last.noor.to) - 1] || '') : ''}</td><td>${new Set(per.map(r => r.noor.lesson)).size}</td><td>${per.reduce((a, r) => a + Math.abs((r.noor.to || 0) - (r.noor.from || 0)) + (r.noor.from ? 1 : 0), 0)}</td><td>${avg ? gradeLabel(Math.round(avg)) : ''}</td><td class="small">${[...new Set(errs)].slice(0, 8).join('، ')}</td><td><div class="prog" style="min-width:80px"><i style="width:${pct}%"></i></div><small>${pct}%</small></td></tr>`; }).join('')}</table>`;
  return h;
}
function zadReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return ''; const st = repStuds(cid); const Z = zadCurriculum();
  let h = repHeader('تقرير زاد الطفل المسلم', lbl) + `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span>${c.all ? '' : `<span>المعلم: <b>${esc((teacherOf(c) || {}).name || '')}</b></span>`}</div>`;
  h += `<table class="tbl"><tr><th>م</th><th>الطالب</th>${xTh(cid)}${Z.map(z => `<th>${z.icon} ${esc(z.name)}</th>`).join('')}<th>المجموع</th></tr>${st.map((s, i) => { const items = recsOf(s.id, from, to).flatMap(r => r.zad || []); return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td>${xTd(cid, s)}${Z.map(z => { const it = items.filter(x => x.cat === z.id); const u = [...new Set(it.map(x => x.item))]; return `<td class="small" title="${esc(u.join('، '))}"><b>${u.length}</b>/${z.items.length}</td>`; }).join('')}<td><b>${new Set(items.map(x => x.cat + x.item)).size}</b></td></tr>`; }).join('')}</table>`;
  if (cid !== ALL_CID) Z.forEach(z => { h += `<div class="rep-sec">${z.icon} ${esc(z.name)}</div><table class="tbl"><tr><th>البند</th>${st.map(s => `<th style="font-size:11.5px;writing-mode:vertical-rl;max-height:110px">${esc(s.name.split(' ').slice(0, 2).join(' '))}</th>`).join('')}</tr>${z.items.map(it => `<tr><td class="r">${esc(it)}</td>${st.map(s => { const got = recsOf(s.id, from, to).flatMap(r => r.zad || []).filter(x => x.cat === z.id && x.item === it); const g = Math.max(0, ...got.map(x => x.grade || 3)); return `<td>${got.length ? (g >= 4 ? '✅' : g >= 3 ? '☑️' : '🔄') : ''}</td>`; }).join('')}</tr>`).join('')}</table>`; });
  return h + '<div class="small muted">✅ متقن — ☑️ جيد — 🔄 يحتاج متابعة</div>';
}
function errorsReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return ''; const st = repStuds(cid);
  let h = repHeader('تقرير الأخطاء والتصويب', lbl) + `<div class="rep-meta"><span>الفصل: <b>${esc(c.name)}</b></span></div>`;
  const rows = []; st.forEach(s => recsOf(s.id, from, to).forEach(r => recErrs(r).forEach(e => rows.push({ s, r, e }))));
  const fixed = rows.filter(x => x.e.fixed).length;
  h += kpis([[rows.length, 'إجمالي الأخطاء'], [fixed, '✅ تم تصويبها'], [rows.length - fixed, '❌ تحتاج متابعة'], [rows.length ? Math.round(fixed / rows.length * 100) + '%' : '—', 'نسبة التصويب']]);
  const types = {}; rows.forEach(x => types[x.e.type] = (types[x.e.type] || 0) + 1);
  if (rows.length) h += `<div class="small" style="margin-bottom:8px">أكثر الأخطاء: ${Object.entries(types).sort((a, b) => b[1] - a[1]).map(([t, n]) => `<span class="chip red">${esc(t)}: ${n}</span>`).join(' ')}</div>`;
  h += rows.length ? `<table class="tbl"><tr><th>التاريخ</th><th>الطالب</th>${xTh(cid)}<th>الخطأ والتصويب</th></tr>${rows.map(x => `<tr><td>${fmtDate(x.r.date, false)}</td><td class="r">${esc(x.s.name)}</td>${xTd(cid, x.s)}<td class="r">${errText(x.e)}</td></tr>`).join('')}</table>` : '<div class="empty small">لا توجد أخطاء مسجلة ✨</div>';
  return h;
}
function feesReport(cid, o = {}) {
  const rc = o.rcpt != null ? o.rcpt : showRcpt();
  const st = activeStudents().filter(s => (!cid || s.classId === cid) && (!o.ids || o.ids.includes(s.id))); const st0 = sortStuds(st); st.length = 0; st.push(...st0);
  const rows = st.map(s => ({ s, d: discountsOf(s), f: feeOf(s), p: paidOf(s) }));
  const sum = k => rows.reduce((a, x) => a + (k === 'dsc' ? x.d.total : k === 'b' ? x.d.base : x[k]), 0);
  const tf = sum('f'), tp = sum('p');
  let h = repHeader('تقرير الرسوم والسداد', cid ? esc(byId('classes', cid).name) : 'جميع الفصول');
  h += kpis([[num(sum('b')), 'الرسوم الأساسية'], [num(sum('dsc')), 'الخصومات والإعفاءات'], [num(tf), 'صافي المستحق'], [num(tp), 'المسدد'], [num(Math.max(0, tf - tp)), 'المتبقي'], [tf ? Math.round(tp / tf * 100) + '%' : '—', 'نسبة التحصيل'], [rows.filter(x => x.s.feeExempt).length, '🎓 معفى'], [rows.filter(x => x.d.sib).length, '👨‍👦 خصم أخوة'], [rows.filter(x => x.d.spec).length, '⭐ خصم خاص']]);
  const disc = x => `${x.d.total ? '<b>' + num(x.d.total) + '</b> ' : ''}${x.s.feeExempt ? 'معفى' + (x.s.exemptNote ? ' (' + esc(x.s.exemptNote) + ')' : '') : [x.d.sib ? 'أخوة' : '', x.d.spec ? 'خاص' + (x.s.specDisc.note ? ' (' + esc(x.s.specDisc.note) + ')' : '') : ''].filter(Boolean).join('، ')}`;
  const ac = /^age/.test(REP.sort) ? 4 : 3;
  if (!rc) {
    h += `<table class="tbl"><tr><th>م</th><th>الطالب</th><th>الفصل</th>${xTh('')}<th class="xo">جوال ولي الأمر</th><th>الرسوم</th><th>الخصم / الإعفاء</th><th>الصافي</th><th>المسدد</th><th>المتبقي</th><th>الدفعات</th></tr>${rows.map((x, i) => `<tr><td>${i + 1}</td><td class="r">${esc(x.s.name)}</td><td>${esc((classOf(x.s) || {}).name || '')}</td>${xTd('', x.s)}<td class="xo" dir="ltr">${esc(x.s.guardianPhone || '')}</td><td>${num(x.d.base)}</td><td class="small">${disc(x)}</td><td><b>${num(x.f)}</b></td><td>${num(x.p)}</td><td style="font-weight:700;color:${x.f - x.p > 0 ? 'var(--red)' : ''}">${num(Math.max(0, x.f - x.p))}</td><td class="small">${T('payments').filter(p => p.studentId === x.s.id).map(p => num(p.amount) + ' (' + fmtDate(p.date, false) + ')' + (rcpUrl(p) ? ' <a class="rcp-link" href="' + esc(rcpUrl(p)) + '" target="_blank"' + (p.receiptUrl ? ' data-u="1"' : ' data-f="' + payFileId(p) + '"') + '>🧾 إيصال</a>' : '')).join('، ')}</td></tr>`).join('')}<tr style="font-weight:800"><td colspan="${ac}">الإجمالي</td><td class="xo"></td><td>${num(sum('b'))}</td><td>${num(sum('dsc'))}</td><td>${num(tf)}</td><td>${num(tp)}</td><td>${num(Math.max(0, tf - tp))}</td><td></td></tr></table>`;
    return h;
  }
  // كشف واحد: صف لكل دفعة، وبيانات الطالب مدمجة على دفعاته، والإيصال أمام كل دفعة
  const npay = rows.reduce((n, x) => n + T('payments').filter(p => p.studentId === x.s.id).length, 0);
  h += `<table class="tbl rcp-tbl one-sheet"><tr><th>م</th><th>الطالب</th><th>الفصل</th>${xTh('')}<th class="xo">جوال ولي الأمر</th><th>الرسوم</th><th>الخصم / الإعفاء</th><th>الصافي</th><th>المسدد</th><th>المتبقي</th><th>مبلغ الدفعة</th><th>تاريخ الدفعة</th><th>طريقة السداد</th><th>ملاحظة / المحوِّل</th><th>الإيصال</th></tr>
  ${rows.map((x, i) => { const ps = T('payments').filter(p => p.studentId === x.s.id).sort((a, b) => a.date < b.date ? -1 : 1); const n = Math.max(1, ps.length), rs = n > 1 ? ` rowspan="${n}"` : '';
    const stu = `<td${rs}>${i + 1}</td><td${rs} class="r">${esc(x.s.name)}</td><td${rs}>${esc((classOf(x.s) || {}).name || '')}</td>${xTd('', x.s, rs)}<td${rs} class="xo" dir="ltr">${esc(x.s.guardianPhone || '')}</td><td${rs}>${num(x.d.base)}</td><td${rs} class="small">${disc(x)}</td><td${rs}><b>${num(x.f)}</b></td><td${rs}>${num(x.p)}</td><td${rs} style="font-weight:700;color:${x.f - x.p > 0 ? 'var(--red)' : ''}">${num(Math.max(0, x.f - x.p))}</td>`;
    const pay = p => p ? `<td><b>${num(p.amount)}</b></td><td>${fmtDate(p.date, false)}</td><td>${esc(p.method || '')}</td><td class="small r">${esc(p.note || '')}</td><td class="rcp-cell">${rcpThumb(p)}</td>` : '<td>—</td><td></td><td></td><td></td><td class="rcp-cell"><span class="rcp-none">—</span></td>';
    return `<tr data-grp="${x.s.id}">${stu}${pay(ps[0])}</tr>` + ps.slice(1).map(p => `<tr data-grp="${x.s.id}" data-cont="1">${pay(p)}</tr>`).join(''); }).join('')}
  <tr style="font-weight:800"><td colspan="${ac}">الإجمالي (${npay} دفعة)</td><td class="xo"></td><td>${num(sum('b'))}</td><td>${num(sum('dsc'))}</td><td>${num(tf)}</td><td>${num(tp)}</td><td>${num(Math.max(0, tf - tp))}</td><td>${num(tp)}</td><td colspan="4"></td></tr></table>`;
  return h;
}

/* ——— تقارير الاختبارات ——— */
function examsForReport() { const my = myClasses().map(c => c.id); return T('exams').filter(e => canAdmin() || (e.classIds || []).some(c => my.includes(c))).sort((a, b) => a.date < b.date ? 1 : -1); }
/* ——— تجميع اختبارات النوع الواحد (مثل: كل اختبارات الفصل الدراسي الأول لكل الفصول والمواد) في كشف واحد ——— */
const examGroupKey = e => e.kind + (e.kind === 'monthly' ? '|' + String(e.date || '').slice(0, 7) : '');
function examGroups() { const G = {}; examsForReport().forEach(e => { const k = examGroupKey(e); (G[k] = G[k] || []).push(e); }); return G; }
function examGroupLabel(k, list) { const kind = k.split('|')[0]; const m = k.split('|')[1]; return `📚 جميع ${(EXAM_KINDS[kind] || 'اختبارات').replace(/^اختبار /, 'اختبارات ')}${m ? ' — ' + new Date(m + '-15').toLocaleDateString('ar-SA-u-ca-gregory-nu-arab', { month: 'long', year: 'numeric' }) : ''} مجمّعة (${toAr(list.length)} ${list.length > 2 && list.length < 11 ? 'اختبارات' : 'اختبار'} — كل المواد والفصول)`; }
function mergedExam(k) {
  const list = (examGroups()[k] || []).slice().sort((a, b) => a.date < b.date ? -1 : 1); if (!list.length) return null;
  list.forEach(examTotals);
  const subKey = sb => sb.book || sb.name; const subs = []; const seen = {};
  list.forEach(e => (e.subjects || []).forEach(sb => { const sk = subKey(sb); if (!seen[sk]) { seen[sk] = { id: 'v_' + sk, name: sb.name, icon: sb.icon, total: 0 }; subs.push(seen[sk]); } seen[sk].total = Math.max(seen[sk].total, +sb.total || 0); }));
  const kind = k.split('|')[0];
  const ex = { id: 'grp:' + k, _merged: true, kind, title: (EXAM_KINDS[kind] || 'الاختبارات') + ' — جميع المواد', date: list[list.length - 1].date, classIds: [...new Set(list.flatMap(e => e.classIds || []))], subjects: subs, _list: list };
  ex.total = r05(subs.reduce((a, s) => a + s.total, 0));
  /* درجة الطالب في كل مادة من اختبار فصله (إن تكرر فالأحدث المرصود) */
  ex._res = st => { const r = { absent: false }, subj = {}; let total = 0, max = 0, any = false, absAll = true, inAny = false;
    subs.forEach(vs => { let got = null, tot = null;
      list.filter(e => (e.classIds || []).includes(st.classId)).forEach(e => { const sb = (e.subjects || []).find(x => 'v_' + subKey(x) === vs.id); if (!sb) return; inAny = true; const rr = getRes(e.id, st.id); if (!rr) { absAll = false; if (tot == null) tot = +sb.total || 0; return; } if (!rr.absent) absAll = false; const t = resTotals(e, rr); const sid2 = Object.keys(t.subj).find(id => id === sb.id); const v = sid2 ? t.subj[sid2] : null; tot = +sb.total || 0; if (v != null) { got = v; } });
      subj[vs.id] = got; if (tot != null) { max += tot; } if (got != null) { total += got; any = true; } });
    r.absent = inAny && absAll && !any && list.some(e => (e.classIds || []).includes(st.classId) && (getRes(e.id, st.id) || {}).absent);
    return { r, t: { subj, total: r05(total), max, pct: any && max ? total / max * 100 : null } }; };
  return ex;
}
function examReportControls() {
  const exs = examsForReport(); const G = examGroups(); if (!exs.some(e => e.id === REP.exam) && !(String(REP.exam).startsWith('grp:') && G[REP.exam.slice(4)])) REP.exam = (exs[0] || {}).id || '';
  REP.show = REP.show || examShowOpts();
  return `<div class="grid g3" style="margin-top:6px"><div class="field"><label>الاختبار</label><select class="inp" id="rexam">${Object.entries(G).filter(([, l]) => l.length > 1 || l.some(e => (e.classIds || []).length > 1)).map(([k, l]) => `<option value="grp:${esc(k)}" ${REP.exam === 'grp:' + k ? 'selected' : ''}>${examGroupLabel(k, l)}</option>`).join('')}${exs.map(e => `<option value="${e.id}" ${REP.exam === e.id ? 'selected' : ''}>${EXAM_KIND_ICON[e.kind] || ''} ${esc(e.title)} (${fmtDate(e.date, false)})</option>`).join('') || '<option value="">لا توجد اختبارات</option>'}</select></div>${(() => { const ex = String(REP.exam).startsWith('grp:') ? mergedExam(REP.exam.slice(4)) : byId('exams', REP.exam); if (!ex) return ''; if (!(ex.subjects || []).some(s => s.id === REP.exSub)) REP.exSub = ''; return `<div class="field"><label>المادة</label><select class="inp" id="rexsub"><option value="">📚 جميع المواد في كشف واحد</option>${(ex.subjects || []).map(s => `<option value="${s.id}" ${REP.exSub === s.id ? 'selected' : ''}>${s.icon} ${esc(s.name)} فقط</option>`).join('')}</select></div>`; })()}</div>
    <div class="row small" style="margin-top:6px"><b>يُعرض في التقرير:</b>${REPORT_SHOW.filter(([k]) => REP.type === 'exam' || ['mark', 'pct', 'grade', 'rank', 'notes'].includes(k)).map(([k, t]) => `<label class="chip"><input type="checkbox" class="rshow" value="${k}" ${REP.show[k] ? 'checked' : ''}> ${t}</label>`).join('')}${REP.type === 'exam' ? `<label class="chip gold"><input type="checkbox" id="rall" ${REP.allStu ? 'checked' : ''}> جميع طلاب الفصل</label>` : ''}</div>`;
}
function mergedReportOut(studs, perStudent) {
  let ex = mergedExam(REP.exam.slice(4)); if (!ex) return '<div class="card empty">لا توجد اختبارات</div>';
  const show = REP.show || examShowOpts();
  if (REP.exSub && ex.subjects.some(s => s.id === REP.exSub)) { const keep = REP.exSub; const res0 = ex._res; ex.subjects = ex.subjects.filter(s => s.id === keep); ex._subName = ex.subjects[0].icon + ' ' + ex.subjects[0].name; ex.total = ex.subjects[0].total;
    ex._res = st => { const o = res0(st); const v = o.t.subj[keep]; const tot = ex.total; return { r: o.r, t: { subj: { [keep]: v }, total: v || 0, pct: v != null && tot ? v / tot * 100 : null } }; }; }
  if (!perStudent) { if (REP.cls !== '*' && !ex.classIds.includes(REP.cls)) return '<div class="card empty">الفصل المختار ليس ضمن هذه الاختبارات</div>'; return `<div class="report">${examClassSheet(ex, REP.cls, show)}</div>`; }
  const list = REP.allStu ? studs : studs.filter(s => s.id === REP.stu);
  return list.map((s, i) => { const exs = ex._list.filter(e => (e.classIds || []).includes(s.classId)); return exs.map((e, j) => `<div class="report ${i < list.length - 1 || j < exs.length - 1 ? 'page-break' : ''}" style="margin-bottom:14px">${examStudentBlock(e, s, show)}</div>`).join(''); }).join('') || '<div class="card empty">لا يوجد طلاب</div>';
}
function examReportOut(studs, perStudent) {
  if (String(REP.exam).startsWith('grp:')) return mergedReportOut(studs, perStudent);
  let ex = byId('exams', REP.exam); if (!ex) return '<div class="card empty"><span class="e">📝</span>لا توجد اختبارات — أنشئ اختباراً من شاشة الاختبارات</div>';
  examTotals(ex); const show = REP.show || examShowOpts();
  if (REP.exSub && (ex.subjects || []).some(s => s.id === REP.exSub)) { ex = JSON.parse(JSON.stringify(ex)); ex.subjects = ex.subjects.filter(s => s.id === REP.exSub); ex._subName = ex.subjects[0].icon + ' ' + ex.subjects[0].name; examTotals(ex); }
  if (REP.cls !== '*' && !(ex.classIds || []).includes(REP.cls)) return `<div class="card empty">الفصل المختار ليس ضمن فصول هذا الاختبار</div>`;
  if (!perStudent) return `<div class="report">${examClassSheet(ex, REP.cls, show)}</div>`;
  const list = REP.allStu ? studs : studs.filter(s => s.id === REP.stu);
  return list.map((s, i) => `<div class="report ${i < list.length - 1 ? 'page-break' : ''}" style="margin-bottom:14px">${examStudentBlock(ex, s, show)}</div>`).join('') || '<div class="card empty">لا يوجد طلاب</div>';
}

/* الطباعة أفقية دائماً (A4 بالعرض) لتتسع الخانات، وتبقى حتى ينتهي الطباعة */
function printLandscape() {
  let st = document.getElementById('landscape');
  if (!st) { st = document.createElement('style'); st.id = 'landscape'; st.textContent = '@page{size:A4 landscape;margin:7mm}'; document.head.appendChild(st); }
  const done = () => { window.removeEventListener('afterprint', done); setTimeout(() => { const x = document.getElementById('landscape'); if (x) x.remove(); }, 500); };
  window.addEventListener('afterprint', done);
  window.print();
}
/* الجوال: الجداول البسيطة تتحول إلى بطاقات مرتبة، والكشوف الكبيرة تُمرَّر أفقياً مع تثبيت اسم الطالب */
function mobileTables(root) {
  $$('table.tbl', root).forEach(t => {
    if (!t.parentElement.classList.contains('tbl-wrap')) { const w = document.createElement('div'); w.className = 'tbl-wrap'; t.parentNode.insertBefore(w, t); w.appendChild(t); }
    if (t.classList.contains('no-stack') || t.querySelector('td[rowspan]')) return;
    const head = t.querySelector('tr'); if (!head || !head.querySelector('th')) return;
    const labels = []; $$('th', head).forEach(th => { const n = +(th.getAttribute('colspan') || 1); for (let i = 0; i < n; i++) labels.push(th.textContent.trim()); });
    head.classList.add('stack-head'); t.classList.add('stackable');
    $$('tr', t).forEach(tr => { if (tr === head) return; let i = 0; $$('td', tr).forEach(td => { td.setAttribute('data-l', +(td.getAttribute('colspan') || 1) > 1 ? '' : (labels[i] || '')); i += +(td.getAttribute('colspan') || 1); }); });
  });
}

/* ——— 👥 كشف بيانات الطلاب (منسق للطباعة والتصدير) ——— */
const STU_COLS = () => STU_FIELDS.map(f => [f[0], f[0] === 'name' ? 'اسم الطالب' : f[0] === 'guardianPhone' ? 'جوال ولي الأمر' : f[0] === 'phone2' ? 'جوال آخر' : f[0] === 'background' ? 'الخلفية السابقة' : f[0] === 'health' ? 'الحالة الصحية' : f[0] === 'idNumber' ? 'السجل المدني' : f[0] === 'guardianId' ? 'هوية ولي الأمر' : f[1]]).concat([['age', 'العمر'], ['cls', 'الفصل'], ['teacher', 'المعلم'], ['fee', 'المتبقي من الرسوم'], ['regDate', 'تاريخ التسجيل']]);
function studentsDataReport(cids, fields, one) {
  const cols = STU_COLS().filter(([k]) => fields.includes(k));
  const val = (s, k) => k === 'age' ? ageFrom(s.birthDate) : k === 'cls' ? (classOf(s) || {}).name || '' : k === 'teacher' ? (teacherOf(classOf(s)) || {}).name || '' : k === 'fee' ? num(Math.max(0, feeOf(s) - paidOf(s))) : k === 'regDate' ? (s.createdAt ? fmtDate(new Date(s.createdAt).toISOString().slice(0, 10), false) : '') : k === 'birthDate' && s.birthDate ? fmtDate(s.birthDate, false) : s[k] || '';
  const multi = cids.length > 1;
  let h = repHeader('كشف بيانات الطلاب', multi ? 'جميع الفصول' : esc((byId('classes', cids[0]) || {}).name || ''));
  const total = cids.reduce((n, id) => n + studentsOfClass(id).length, 0);
  h += `<div class="rep-meta"><span>عدد الطلاب: <b>${total}</b></span>${multi ? `<span>عدد الفصول: <b>${cids.length}</b></span>` : `<span>المعلم: <b>${esc((teacherOf(byId('classes', cids[0])) || {}).name || '')}</b></span>`}<span>التاريخ: <b>${fmtDate(todayISO(), false)}</b></span></div>`;
  if (one) { REP._cids = cids; const st = repStuds(ALL_CID); const cols2 = cols.some(x => x[0] === 'cls') ? cols : [cols[0], ['cls', 'الفصل'], ...cols.slice(1)];
    h += `<table class="tbl stu-tbl"><thead><tr><th>م</th>${cols2.map(([, t]) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${st.map((s, i) => `<tr><td>${i + 1}</td>${cols2.map(([k]) => `<td class="${['name', 'guardianName', 'background', 'health', 'work', 'cls', 'teacher'].includes(k) ? 'r' : ''}"${['guardianPhone', 'phone2', 'idNumber', 'guardianId'].includes(k) ? ' dir="ltr"' : ''}>${esc(String(val(s, k)))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return h + '<div class="rep-foot"><span>مدير المجمع: ..................</span><span>الختم</span></div>'; }
  cids.forEach(id => {
    const c = byId('classes', id); const st = repStuds(id); if (!c) return;
    if (multi) h += `<div class="rep-sec">🏫 ${esc(c.name)} — ${st.length} طالب${(teacherOf(c) || {}).name ? ' · المعلم: ' + esc(teacherOf(c).name) : ''}</div>`;
    h += `<table class="tbl stu-tbl"><thead><tr><th>م</th>${cols.map(([, t]) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${st.map((s, i) => `<tr><td>${i + 1}</td>${cols.map(([k]) => `<td class="${['name', 'guardianName', 'background', 'health', 'work', 'cls', 'teacher'].includes(k) ? 'r' : ''}"${['guardianPhone', 'phone2', 'idNumber', 'guardianId'].includes(k) ? ' dir="ltr"' : ''}>${esc(String(val(s, k)))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}">لا يوجد طلاب</td></tr>`}</tbody></table>`;
  });
  return h + '<div class="rep-foot"><span>مدير المجمع: ..................</span><span>الختم</span></div>';
}

/* ——— 📋 كشف واحد لجميع الطلاب + ترتيب (الفصول / الأسماء / العمر) ——— */
const ALL_CID = '__ALL__';
const REP_SORTS = [['cls', '🏫 حسب الفصول'], ['name', '🔤 حسب الأسماء (أ ← ي)'], ['age', '🎂 حسب العمر (الأصغر أولاً)'], ['ageD', '🎂 حسب العمر (الأكبر أولاً)']];
function repClass(cid) {
  if (cid !== ALL_CID) return byId('classes', cid);
  const cs = (REP._cids || []).map(id => byId('classes', id)).filter(Boolean);
  return { id: ALL_CID, name: 'جميع الفصول (' + cs.length + ')', all: true, subjects: [...new Set(cs.flatMap(c => classSubjects(c)))] };
}
function sortStuds(list) {
  const k = REP.sort || 'cls', ids = REP._cids || T('classes').map(c => c.id);
  const ci = id => { const i = ids.indexOf(id); return i < 0 ? 999 : i; }, nm = (a, b) => a.name.localeCompare(b.name, 'ar'), bd = s => s.birthDate && !isNaN(new Date(s.birthDate)) ? s.birthDate : '';
  if (k === 'name') return list.slice().sort(nm);
  if (k === 'age' || k === 'ageD') return list.slice().sort((a, b) => { const x = bd(a), y = bd(b); if (!x || !y) return x ? -1 : y ? 1 : nm(a, b); return (k === 'age' ? (x > y ? -1 : x < y ? 1 : 0) : (x < y ? -1 : x > y ? 1 : 0)) || nm(a, b); });
  return list.slice().sort((a, b) => ci(a.classId) - ci(b.classId) || nm(a, b));
}
function repStuds(cid) {
  if (cid === ALL_CID) return sortStuds((REP._cids || []).flatMap(id => studentsOfClass(id)));
  const l = studentsOfClass(cid); return (REP.sort || 'cls') === 'cls' ? l : sortStuds(l);
}
function rankList(cid, from, to) {
  const l = repStuds(cid).map(s => ({ s, o: statsOf(s.id, from, to) }));
  l.slice().sort((a, b) => (b.o.total - a.o.total) || (b.o.points - a.o.points)).forEach((x, i) => x.rank = i + 1);
  return cid !== ALL_CID && (REP.sort || 'cls') === 'cls' ? l.sort((a, b) => a.rank - b.rank) : l;
}
function xTh(cid) { return (cid === ALL_CID ? '<th>الفصل</th>' : '') + (/^age/.test(REP.sort || '') ? '<th>العمر</th>' : ''); }
function xTd(cid, s, at = '') { return (cid === ALL_CID ? `<td${at}>${esc((classOf(s) || {}).name || '')}</td>` : '') + (/^age/.test(REP.sort || '') ? `<td${at}>${ageFrom(s.birthDate) || '—'}</td>` : ''); }

/* ——— 📅 كشف الرسوم حسب شهر السداد (كل الأشهر مرتبة، أو شهر واحد) ——— */
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const monthKey = d => String(d || '').slice(0, 7);
const monthName = k => { const [y, m] = String(k).split('-'); return m ? AR_MONTHS[+m - 1] + ' ' + y : 'بدون تاريخ'; };
function feesMonthReport(cid, o = {}) {
  const st = activeStudents().filter(s => (!cid || s.classId === cid) && (!o.ids || o.ids.includes(s.id)));
  const ids = new Set(st.map(s => s.id));
  let pays = T('payments').filter(p => ids.has(p.studentId)).map(p => ({ p, s: byId('students', p.studentId) }));
  if (o.month) pays = pays.filter(x => monthKey(x.p.date) === o.month);
  pays.sort((a, b) => (a.p.date || '') < (b.p.date || '') ? -1 : (a.p.date || '') > (b.p.date || '') ? 1 : a.s.name.localeCompare(b.s.name, 'ar'));
  const months = [...new Set(pays.map(x => monthKey(x.p.date)))];
  const total = pays.reduce((a, x) => a + (+x.p.amount || 0), 0);
  let h = repHeader(o.month ? 'كشف سداد شهر ' + monthName(o.month) : 'كشف الرسوم حسب شهر السداد', cid ? esc(byId('classes', cid).name) : 'جميع الفصول');
  h += kpis([[num(pays.length), 'عدد الدفعات'], [num(new Set(pays.map(x => x.s.id)).size), 'عدد الطلاب المسددين'], [num(total), 'مجموع المسدد'], ...(o.month ? [] : [[num(months.length), 'عدد الأشهر']])]);
  if (!pays.length) return h + '<div class="empty">لا توجد دفعات' + (o.month ? ' في هذا الشهر' : '') + '</div>';
  const C = 14; let i = 0;
  h += `<table class="tbl rcp-tbl one-sheet"><tr><th>م</th><th>شهر السداد</th><th>تاريخ الدفعة</th><th>الطالب</th><th>الفصل</th><th class="xo">جوال ولي الأمر</th><th>مبلغ الدفعة</th><th>طريقة السداد</th><th>ملاحظة / المحوِّل</th><th>الإيصال</th><th>صافي الرسوم</th><th>إجمالي المسدد</th><th>المتبقي</th><th>الحالة</th></tr>
  ${months.map(mk => { const L = pays.filter(x => monthKey(x.p.date) === mk); const sm = L.reduce((a, x) => a + (+x.p.amount || 0), 0);
    return L.map(x => { const f = feeOf(x.s), pd = paidOf(x.s), rem = Math.max(0, f - pd);
      return `<tr><td>${++i}</td><td>${monthName(mk)}</td><td>${fmtDate(x.p.date, false)}</td><td class="r">${esc(x.s.name)}</td><td>${esc((classOf(x.s) || {}).name || '')}</td><td class="xo" dir="ltr">${esc(x.s.guardianPhone || '')}</td><td><b>${num(x.p.amount)}</b></td><td>${esc(x.p.method || '')}</td><td class="small r">${esc(x.p.note || '')}</td><td class="rcp-cell">${rcpThumb(x.p)}</td><td>${num(f)}</td><td>${num(pd)}</td><td style="font-weight:700;color:${rem > 0 ? 'var(--red)' : ''}">${num(rem)}</td><td>${f && rem <= 0 ? '✅ مكتمل' : pd ? 'جزئي' : '—'}</td></tr>`; }).join('')
      + (o.month ? '' : `<tr class="subtot" style="font-weight:800;background:#e8f4f1"><td colspan="6">مجموع ${monthName(mk)} (${L.length} دفعة)</td><td>${num(sm)}</td><td colspan="7"></td></tr>`); }).join('')}
  <tr style="font-weight:800"><td colspan="6">الإجمالي (${pays.length} دفعة)</td><td>${num(total)}</td><td colspan="7"></td></tr></table>`;
  if (o.unpaid) { const paidIds = new Set(T('payments').map(p => p.studentId)); const un = st.filter(s => !paidIds.has(s.id) && feeOf(s) > 0);
    if (un.length) h += `<div class="rep-sec">⏳ طلاب لم يسددوا بعد (${un.length})</div><table class="tbl"><tr><th>م</th><th>الطالب</th><th>الفصل</th><th class="xo">جوال ولي الأمر</th><th>صافي الرسوم</th></tr>${un.map((s, k) => `<tr><td>${k + 1}</td><td class="r">${esc(s.name)}</td><td>${esc((classOf(s) || {}).name || '')}</td><td class="xo" dir="ltr">${esc(s.guardianPhone || '')}</td><td>${num(feeOf(s))}</td></tr>`).join('')}</table>`; }
  return h;
}
/* نافذة اختيار نوع كشف الرسوم قبل التصدير */
function feesExportStart(cid, ids, baseName) {
  const sts = activeStudents().filter(s => (!cid || s.classId === cid) && (!ids || ids.includes(s.id))); const sid = new Set(sts.map(s => s.id));
  const months = [...new Set(T('payments').filter(p => sid.has(p.studentId) && p.date).map(p => monthKey(p.date)))].sort().reverse();
  const cnt = mk => T('payments').filter(p => sid.has(p.studentId) && monthKey(p.date) === mk).length;
  const m = modal({ title: '📤 تصدير كشف الرسوم', body: `
    <div class="field"><label>نوع الكشف</label>
      <label class="list-item" style="cursor:pointer;gap:10px"><input type="radio" name="fx" value="stu" checked> <span><b>👦 حسب الطلاب</b><div class="small muted">كل طالب ودفعاته وإيصالاته</div></span></label>
      <label class="list-item" style="cursor:pointer;gap:10px"><input type="radio" name="fx" value="all"> <span><b>📅 حسب شهر السداد — كشف كامل</b><div class="small muted">كل الدفعات مرتبة شهراً شهراً مع مجموع كل شهر</div></span></label>
      <label class="list-item" style="cursor:pointer;gap:10px"><input type="radio" name="fx" value="one" ${months.length ? '' : 'disabled'}> <span><b>🗓️ شهر سداد محدد</b><div class="small muted">دفعات شهر واحد تختاره</div></span></label></div>
    <div class="field" id="fx-mw" style="display:none"><label>الشهر</label><select class="inp" id="fx-m">${months.map(k => `<option value="${k}">${monthName(k)} — ${cnt(k)} دفعة</option>`).join('')}</select></div>
    <label class="row small" id="fx-uw" style="display:none"><input type="checkbox" id="fx-u"> إضافة قائمة الطلاب الذين لم يسددوا بعد</label>`, foot: '<button class="btn" data-ok>التالي ◀ اختيار البنود والصيغة</button>' });
  const el = m.el; const sync = () => { const v = $('[name="fx"]:checked', el).value; $('#fx-mw', el).style.display = v === 'one' ? '' : 'none'; $('#fx-uw', el).style.display = v === 'stu' ? 'none' : ''; };
  $$('[name="fx"]', el).forEach(r => r.onchange = sync);
  $('[data-ok]', el).onclick = () => {
    const v = $('[name="fx"]:checked', el).value, mk = $('#fx-m', el) ? $('#fx-m', el).value : '', un = $('#fx-u', el).checked; m.close();
    const mk2 = () => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1100px';
      box.innerHTML = `<div class="report">${v === 'stu' ? feesReport(cid, { ids, rcpt: true }) : feesMonthReport(cid, { ids, month: v === 'one' ? mk : '', unpaid: un })}</div>`; document.body.appendChild(box); setTimeout(() => box.remove(), 180000); return box; };
    const nm = v === 'stu' ? baseName : v === 'all' ? 'كشف الرسوم حسب شهر السداد' + (baseName.includes(' — ') ? ' — ' + baseName.split(' — ').slice(1).join(' — ') : '') : 'كشف سداد ' + monthName(mk);
    const yr = academicYear();
    exportMenu(mk2, nm, { title: (S.settings.feesSheetTitle || 'ملف رسوم الحلقات الصباحية بمجمع ابن تيمية {العام}').replace('{العام}', yr), sheet: v === 'stu' ? 'حسب الطلاب' + (cid && byId('classes', cid) ? ' - ' + byId('classes', cid).name : '') : v === 'all' ? 'حسب شهر السداد' : 'سداد ' + monthName(mk) });
  };
}
