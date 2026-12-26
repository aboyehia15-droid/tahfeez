/* ===================== 🔍 المتابعة الداخلية =====================
   متابعة يجريها المشرف/المدير/المعلم على الطلاب في أي مادة.
   — لا تظهر لولي الأمر ولا في صفحته، ولا تدخل في النقاط أو الترتيب أو النتائج.
   — المعلم يرى ما يخص طلاب فصوله فقط. وتظهر في «التقارير» كنوع مستقل. */
function intSubjects() {
  const f = features();
  return [['quran', '📖 القرآن الكريم'], ['noor', '🔤 القاعدة النورانية'], ['zad', '🌸 زاد الطفل']].filter(([k]) => f[k])
    .concat(curricula().map(c => [c.id, c.icon + ' ' + c.name]))
    .concat([['beh', '🌟 السلوك والانضباط'], ['read', '📚 القراءة والتلاوة'], ['general', '📋 عامة / أخرى']]);
}
const intSubName = k => (intSubjects().find(x => x[0] === k) || [k, k])[1];
function intFollowers() {
  const us = T('users').filter(u => u.active !== false && u.name && isFollower(u)).sort((a, b) => (a.role === 'teacher') - (b.role === 'teacher') || a.name.localeCompare(b.name, 'ar'));
  if (S.me && !us.some(u => u.id === S.me.id)) us.unshift(S.me);
  if (!us.some(u => u.role !== 'teacher')) us.unshift({ id: 'admin', name: 'إدارة المجمع', role: 'admin' });
  return us;
}
const ROLE_AR = { admin: 'مدير', supervisor: 'مشرف', teacher: 'معلم' };
/* ما يراه المستخدم: الإدارة كل شيء، والمعلم ما يخص طلاب فصوله أو ما سجّله هو */
function intVisibleAll() {
  const all = T('internal'); if (!S.me || S.me.role !== 'teacher' || can('intView')) return all;
  const my = myClasses().map(c => c.id); return all.filter(x => my.includes(x.classId) || x.fid === S.me.id || x.enteredBy === S.me.id || x.kind === 'ttg');
}
/* بيانات «وحدة علاج التعثر» (kind: tt / ttg) لها شاشتها الخاصة، ولا تدخل في قائمة المتابعات ولا تقريرها */
function intVisible() { return intVisibleAll().filter(x => x.kind !== 'tt' && x.kind !== 'ttg'); }
function intSessions(rows) {
  const g = {}; rows.forEach(x => { (g[x.sid] = g[x.sid] || []).push(x); });
  return Object.values(g).map(list => ({ sid: list[0].sid, date: list[0].date, fid: list[0].fid, fname: list[0].fname, frole: list[0].frole, subs: [...new Set(list.flatMap(x => Object.keys(x.subjects || {})))], topics: list[0].topics || {}, rows: list, classes: [...new Set(list.map(x => x.classId))] }))
    .sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.rows[0].updatedAt || 0) - (a.rows[0].updatedAt || 0));
}
const intAvg = rows => { const gs = rows.flatMap(x => Object.values(x.subjects || {}).map(s => +s.g).filter(Boolean)); return gs.length ? gs.reduce((a, b) => a + b, 0) / gs.length : 0; };
const intCanEdit = ss => can('follower') && (canAdmin() || (S.me && ss.rows.every(x => x.enteredBy === S.me.id || x.fid === S.me.id)));

let INT = { cls: '', fid: '', sub: '', from: '', to: '' };
function viewInternal(v, sub) {
  if (sub === 'tt') return viewTaathur(v);
  const cls = intClasses();
  const draw = () => {
    let rows = intVisible().filter(x => (!INT.cls || x.classId === INT.cls) && (!INT.fid || x.fid === INT.fid) && (!INT.sub || (x.subjects || {})[INT.sub]) && (!INT.from || x.date >= INT.from) && (!INT.to || x.date <= INT.to));
    const ss = intSessions(rows);
    $('#intlist', v).innerHTML = ss.map(s => { const a = intAvg(s.rows); const notes = s.rows.filter(x => x.note).length;
      return `<div class="card int-card" style="margin-bottom:10px;padding:12px"><div class="row" style="gap:8px;flex-wrap:wrap">
        <b style="font-size:18px">📅 ${fmtDate(s.date)}</b><span class="chip">👤 ${esc(s.fname || '')}${s.frole ? ' (' + (ROLE_AR[s.frole] || '') + ')' : ''}</span>
        ${s.subs.map(k => `<span class="chip gold">${esc(intSubName(k))}${s.topics[k] ? ' — ' + esc(s.topics[k]) : ''}</span>`).join('')}
        <span class="chip gray">🏫 ${s.classes.map(id => esc((byId('classes', id) || {}).name || '—')).join('، ')}</span><span class="chip blue">👦 ${s.rows.length} طالب</span>${a ? `<span class="chip">المتوسط: ${gradeLabel(Math.round(a))}</span>` : ''}${notes ? `<span class="chip">📝 ${notes} ملاحظة</span>` : ''}${(() => { const n = s.rows.reduce((t, x) => t + ((x.rec && x.rec.errors) || []).length, 0); return n ? `<span class="chip red" style="cursor:pointer" data-iv="${s.sid}" title="عرض الأخطاء">✏️ ${toAr(n)} ${n > 2 && n < 11 ? 'أخطاء' : 'خطأ'} — اضغط للعرض</span>` : ''; })()}
        <span class="sp"></span>${cmtBtn('int:' + s.sid, { classId: s.classes[0], to: s.fid, label: 'متابعة داخلية ' + fmtDate(s.date, false) + ' — ' + (s.fname || '') })}<button class="btn sm light" data-iv="${s.sid}">👁️ عرض</button>${intCanEdit(s) ? `<button class="btn sm light" data-ie="${s.sid}">✏️ تعديل</button><button class="btn sm ghost" data-id="${s.sid}" style="color:var(--red)">🗑️</button>` : ''}</div></div>`; }).join('') || `<div class="card empty">لا توجد متابعات داخلية${INT.cls || INT.fid || INT.sub || INT.from ? ' بهذا التصفية' : ' بعد — اضغط «➕ متابعة داخلية جديدة»'}</div>`;
    $('#intcount', v).textContent = ss.length + ' متابعة · ' + rows.length + ' تقييم طالب';
  };
  v.innerHTML = `${intTabs('int')}<div class="page-head"><h2>🔍 المتابعة الداخلية</h2><span class="sp"></span>${canAssignFollowers() ? '<button class="btn light" id="intasg">👤 المتابِعون</button>' : ''}${can('follower') ? '<button class="btn gold" id="intnew">➕ متابعة داخلية جديدة</button>' : ''}<a class="btn light" href="#/reports" id="intrep">📊 التقرير</a></div>
    ${intAssignSummary()}
    <div class="card small" style="background:#fdf8ea;border:1px solid #f0dfa8">🔒 متابعة داخلية للإدارة والمعلمين فقط: <b>لا تظهر لولي الأمر ولا في صفحة الطالب، ولا تؤثر على النقاط أو الترتيب أو النتائج.</b> ${S.me && S.me.role === 'teacher' ? 'ترى هنا ما يخص طلاب فصولك.' : ''}</div>
    <div class="card"><div class="grid g4">
      <div class="field"><label>الفصل</label><select class="inp" id="if-c"><option value="">كل الفصول</option>${cls.map(c => `<option value="${c.id}" ${INT.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field"><label>المتابِع</label><select class="inp" id="if-f"><option value="">الكل</option>${[...new Map(intVisible().map(x => [x.fid, x.fname])).entries()].map(([id, n]) => `<option value="${id}" ${INT.fid === id ? 'selected' : ''}>${esc(n || '')}</option>`).join('')}</select></div>
      <div class="field"><label>المادة</label><select class="inp" id="if-s"><option value="">كل المواد</option>${intSubjects().map(([k, t]) => `<option value="${k}" ${INT.sub === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
      <div class="field"><label>من تاريخ / إلى تاريخ</label><div class="row" style="gap:4px"><input type="date" class="inp" id="if-from" value="${INT.from}"><input type="date" class="inp" id="if-to" value="${INT.to}"></div></div>
    </div><div class="small muted" id="intcount"></div></div><div id="intlist"></div>`;
  [['#if-c', 'cls'], ['#if-f', 'fid'], ['#if-s', 'sub'], ['#if-from', 'from'], ['#if-to', 'to']].forEach(([s, k]) => $(s, v).onchange = e => { INT[k] = e.target.value; draw(); });
  if ($('#intnew', v)) $('#intnew', v).onclick = () => internalForm(null, draw);
  if ($('#intasg', v)) $('#intasg', v).onclick = () => followerAssignDialog();
  $('#intrep', v).onclick = () => { REP.type = 'internal'; REP.cls = INT.cls || '*'; };
  $('#intlist', v).onclick = async e => {
    const b = e.target.closest('button,[data-iv]'); if (!b) return; const ss = intSessions(intVisible());
    const s = ss.find(x => x.sid === (b.dataset.iv || b.dataset.ie || b.dataset.id)); if (!s) return;
    if (b.dataset.iv) intShow(s);
    if (b.dataset.ie) internalForm(s, draw);
    if (b.dataset.id && await confirmBox(`حذف متابعة ${fmtDate(s.date, false)} (${s.rows.length} طالب)؟`, '🗑️ حذف')) { s.rows.forEach(x => remove('internal', x.id)); toast('🗑️ حُذفت'); draw(); }
  };
  draw();
}
function intSessionHTML(s) {
  return `<div class="rep-meta"><span>التاريخ: <b>${fmtDate(s.date)}</b></span><span>المتابِع: <b>${esc(s.fname || '')}</b></span><span>المواد: <b>${s.subs.map(intSubName).join('، ')}</b></span></div>
  <table class="tbl"><tr><th>م</th><th>الطالب</th><th>الفصل</th>${s.subs.map(k => `<th>${esc(intSubName(k))}${s.topics[k] ? `<div class="small" style="font-weight:400">${esc(s.topics[k])}</div>` : ''}</th>`).join('')}<th>ملاحظات المتابِع</th>${s.rows.some(x => x.rec) ? '<th>تفاصيل المتابعة</th>' : ''}${S.me && S.me.role === 'teacher' ? '' : '<th class="no-print">اطلاع المعلم</th>'}</tr>
  ${s.rows.map(x => ({ x, st: byId('students', x.studentId) })).filter(o => o.st).sort((a, b) => a.st.name.localeCompare(b.st.name, 'ar')).map((o, i) => `<tr><td>${i + 1}</td><td class="r"><b>${esc(o.st.name)}</b></td><td>${esc((byId('classes', o.x.classId) || {}).name || '')}</td>${s.subs.map(k => { const g = ((o.x.subjects || {})[k] || {}).g; return `<td>${g ? `<span class="chip g${g}">${gradeLabel(g)}</span>` : '—'}</td>`; }).join('')}<td class="r small">${esc(o.x.note || '')}</td>${s.rows.some(x => x.rec) ? `<td class="r small">${o.x.rec ? intRecDetails(o.x.rec) : ''}</td>` : ''}${S.me && S.me.role === 'teacher' ? '' : `<td class="small no-print">${intAckText(o.x)}</td>`}</tr>`).join('')}</table>`;
}
/* تفاصيل المتابعة مع الأخطاء نفسها (لا عددها فقط) */
function intRecDetails(rec) {
  const lines = dailySummaryText(rec).split('\n').filter(x => x && !/^✏️ أخطاء تحتاج مراجعة/.test(x));
  const errs = rec.errors || [];
  return `${lines.map(l => `<div>${esc(l)}</div>`).join('')}${errs.length ? `<div class="int-errs"><b style="color:#b4232f">✏️ الأخطاء (${toAr(errs.length)}${errs.some(e => e.fixed) ? ' — صُوِّب ' + toAr(errs.filter(e => e.fixed).length) : ''}):</b>${errs.map(e => `<div class="slog-e ${e.fixed ? 'fixed' : ''}">${errLine(e, true)}</div>`).join('')}</div>` : ''}`;
}
function intShow(s) {
  if (S.me && S.me.role === 'teacher') intAck(s.rows);
  const m = modal({ title: '🔍 متابعة داخلية — ' + fmtDate(s.date, false), body: `<div class="report" id="intsh">${repHeader('متابعة داخلية', '🔒 للاستخدام الداخلي')}${intSessionHTML(s)}</div>`, foot: '<button class="btn" data-p>🖨️ طباعة</button><button class="btn light" data-x>📤 تصدير</button>', wide: true });
  $('[data-p]', m.el).onclick = () => printEl($('#intsh', m.el), true);
  $('[data-x]', m.el).onclick = () => exportMenu(() => $('#intsh', m.el), 'متابعة داخلية ' + s.date);
}

/* ——— نموذج المتابعة: المتابِع، المواد، الفصل أو كل الطلاب، ثم تقييم وملاحظة لكل طالب ——— */
function internalForm(edit, after) {
  const cls = intClasses(); const fol = intFollowers();
  const st = { date: edit ? edit.date : todayISO(), fid: edit ? edit.fid : (S.me || {}).id, cls: edit ? (edit.classes.length === 1 ? edit.classes[0] : '*') : (cls.length === 1 ? cls[0].id : myAssignedClasses().length > 1 && cls.length === myAssignedClasses().length ? '*' : ''), subs: edit ? edit.subs.slice() : [], topics: edit ? Object.assign({}, edit.topics) : {}, data: {} };
  if (edit) edit.rows.forEach(x => st.data[x.studentId] = { on: true, subjects: JSON.parse(JSON.stringify(x.subjects || {})), note: x.note || '', id: x.id, rec: x.rec ? JSON.parse(JSON.stringify(x.rec)) : null });
  const m = modal({ title: edit ? '✏️ تعديل متابعة داخلية' : '➕ متابعة داخلية جديدة', wide: true, body: `
    <div class="grid g3">
      <div class="field"><label>التاريخ</label><input type="date" class="inp" id="in-d" value="${st.date}"></div>
      <div class="field"><label>المتابِع (المعلم أو المستخدم)</label><select class="inp" id="in-f">${fol.map(u => `<option value="${u.id}" ${st.fid === u.id ? 'selected' : ''}>${esc(u.name)}${ROLE_AR[u.role] ? ' — ' + ROLE_AR[u.role] : ''}</option>`).join('')}</select></div>
      <div class="field"><label>الطلاب</label><select class="inp" id="in-c"><option value="">— اختر الفصل —</option><option value="*" ${st.cls === '*' ? 'selected' : ''}>🏫 جميع الطلاب (${cls.length} فصل)</option>${cls.map(c => `<option value="${c.id}" ${st.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>المواد التي تتم متابعتها <span class="small muted">(اختر مادة أو أكثر)</span></label><div class="row" id="in-s" style="flex-wrap:wrap;gap:6px">${intSubjects().map(([k, t]) => `<label class="chip" style="padding:6px 10px;cursor:pointer"><input type="checkbox" value="${k}" ${st.subs.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div></div>
    <div class="small muted" style="margin:4px 0">💡 لكل طالب: قيّمه سريعاً من القوائم، أو اضغط <b>📖 تفصيلي</b> لمتابعته كالمتابعة اليومية تماماً (عدة سور، عدة دروس، الأخطاء، التسجيل الصوتي) — والتقدير يُحسب تلقائياً.</div>
    <div id="in-top"></div><div id="in-body"></div>`, foot: '<button class="btn" data-save>💾 حفظ المتابعة</button><span class="small muted" id="in-cnt"></span>' });
  const el = m.el;
  const studs = () => st.cls === '*' ? sortStuds(cls.flatMap(c => studentsOfClass(c.id))) : st.cls ? studentsOfClass(st.cls) : [];
  const drawTop = () => { $('#in-top', el).innerHTML = st.subs.length ? `<div class="grid g3">${st.subs.map(k => `<div class="field"><label>ما تمت متابعته في «${esc(intSubName(k))}» <span class="small muted">(اختياري)</span></label><input class="inp" data-top="${k}" value="${esc(st.topics[k] || '')}" placeholder="مثال: سورة الملك / الدرس الخامس"></div>`).join('')}</div>` : ''; };
  const opt = (k, sid) => { const g = ((st.data[sid] || {}).subjects || {})[k] ? st.data[sid].subjects[k].g : ''; return `<select class="inp in-g g${g}" data-s="${sid}" data-k="${k}" style="padding:4px;min-width:96px"><option value="">—</option>${[5, 4, 3, 2, 1].map(x => `<option value="${x}" ${g == x ? 'selected' : ''}>${gradeLabel(x)}</option>`).join('')}</select>`; };
  const drawBody = () => {
    const L = studs();
    if (!st.cls) { $('#in-body', el).innerHTML = '<div class="card empty">اختر الفصل أو «جميع الطلاب»</div>'; return cnt(); }
    if (!st.subs.length) { $('#in-body', el).innerHTML = '<div class="card empty">اختر مادة واحدة على الأقل</div>'; return cnt(); }
    $('#in-body', el).innerHTML = `<div class="row small" style="margin:6px 0;gap:6px;flex-wrap:wrap"><b>تعبئة سريعة للجميع:</b>${st.subs.map(k => `<select class="inp" data-all="${k}" style="width:auto;padding:4px"><option value="">${esc(intSubName(k))}…</option>${[5, 4, 3, 2, 1].map(x => `<option value="${x}">${gradeLabel(x)}</option>`).join('')}</select>`).join('')}<span class="sp"></span><label><input type="checkbox" id="in-alln" checked> تحديد الكل</label></div>
      <div style="overflow-x:auto"><table class="tbl int-tbl"><tr><th>✔</th><th>الطالب</th><th title="متابعة تفصيلية كالمتابعة اليومية: عدة سور، عدة دروس، الأخطاء، التسجيل">📖 تفصيلي</th>${st.cls === '*' ? '<th>الفصل</th>' : ''}${st.subs.map(k => `<th>${esc(intSubName(k))}</th>`).join('')}<th style="min-width:200px">ملاحظة المتابِع</th></tr>
      ${L.map(s => { const d = st.data[s.id] || {}; const on = d.on !== false && (edit ? !!d.on : true); return `<tr class="${on ? '' : 'off'}" data-row="${s.id}"><td><input type="checkbox" class="in-on" data-s="${s.id}" ${on ? 'checked' : ''}></td><td class="r"><b>${esc(s.name)}</b>${d.rec ? `<div class="small muted" style="white-space:pre-line;font-weight:400">${esc(dailySummaryText(d.rec))}</div>` : ''}</td><td><button type="button" class="btn sm ${d.rec ? '' : 'light'}" data-det="${s.id}">${d.rec ? '✏️' : '📖'}</button></td>${st.cls === '*' ? `<td>${esc((classOf(s) || {}).name || '')}</td>` : ''}${st.subs.map(k => `<td>${opt(k, s.id)}</td>`).join('')}<td><input class="inp in-n" data-s="${s.id}" value="${esc(d.note || '')}" placeholder="ملاحظة…"></td></tr>`; }).join('') || `<tr><td colspan="9">لا يوجد طلاب</td></tr>`}</table></div>`;
    L.forEach(s => { if (!st.data[s.id]) st.data[s.id] = { on: !edit, subjects: {}, note: '' }; });
    cnt();
  };
  const cnt = () => { const n = studs().filter(s => (st.data[s.id] || {}).on).length; $('#in-cnt', el).textContent = n ? ` ${n} طالب مشمول` : ''; };
  drawTop(); drawBody();
  $('#in-d', el).onchange = e => st.date = e.target.value;
  $('#in-f', el).onchange = e => st.fid = e.target.value;
  $('#in-c', el).onchange = e => { st.cls = e.target.value; drawBody(); };
  $('#in-s', el).onchange = () => { st.subs = $$('#in-s input:checked', el).map(x => x.value); drawTop(); drawBody(); };
  el.addEventListener('input', e => { const t = e.target;
    if (t.dataset.top) st.topics[t.dataset.top] = t.value;
    if (t.classList.contains('in-n')) { const d = st.data[t.dataset.s]; d.note = t.value; if (t.value && !d.on) { d.on = true; t.closest('tr').classList.remove('off'); $('.in-on', t.closest('tr')).checked = true; cnt(); } } });
  el.addEventListener('change', e => { const t = e.target;
    if (t.classList.contains('in-g')) { const d = st.data[t.dataset.s]; if (t.value) { d.subjects[t.dataset.k] = { g: +t.value }; d.on = true; t.closest('tr').classList.remove('off'); $('.in-on', t.closest('tr')).checked = true; } else delete d.subjects[t.dataset.k]; t.className = 'inp in-g g' + t.value; cnt(); }
    if (t.classList.contains('in-on')) { st.data[t.dataset.s].on = t.checked; t.closest('tr').classList.toggle('off', !t.checked); cnt(); }
    if (t.id === 'in-alln') { studs().forEach(s => st.data[s.id].on = t.checked); drawBody(); $('#in-alln', el).checked = t.checked; }
    if (t.dataset.all) { const k = t.dataset.all; if (!t.value) return; studs().forEach(s => { const d = st.data[s.id]; if (d.on) d.subjects[k] = { g: +t.value }; }); const v0 = t.value; drawBody(); $(`[data-all="${k}"]`, el).value = v0; }
  });
  const recSubs = () => { const ok = st.subs.filter(k => ['quran', 'noor', 'zad'].includes(k) || isCur(k)); return ok.length ? ok : null; };
  const gFrom = (r, k) => { const av = a => { a = a.filter(Boolean); return a.length ? Math.round(a.reduce((p, q) => p + q, 0) / a.length) : 0; };
    if (k === 'quran' || k === 'read') return av(['hifz', 'review', 'far'].map(x => (r[x] || {}).grade));
    if (k === 'noor') return av([(r.noor || {}).grade, (r.noorRev || {}).grade]);
    if (k === 'zad') return av((r.zad || []).map(z => z.grade).concat([(r.zadRev || {}).grade]));
    if (k === 'beh') return r.behavior || 0;
    if (isCur(k)) return av([((r.cur || {})[k] || {}).grade, ((r.curRev || {})[k] || {}).grade]);
    return 0; };
  const openDet = sid => {
    const s = byId('students', sid); if (!s) return; const d = st.data[sid] = st.data[sid] || { on: true, subjects: {}, note: '' };
    const L = studs().filter(x => (st.data[x.id] || {}).on !== false); const f = fol.find(u => u.id === st.fid) || {};
    recordEditor(s, st.date, { rec: d.rec || { id: 'ir_' + sid, studentId: sid, classId: s.classId, date: st.date }, subj: recSubs(), list: L, by: f.name || '',
      onSave: r => { d.rec = r; d.on = true; st.subs.forEach(k => { const g = gFrom(r, k); if (g) d.subjects[k] = { g }; }); if (r.note && !d.note) d.note = r.note; drawBody(); const sb = $('[data-save]', el); if (sb) sb.click(); },
      openNext: n => n && openDet(n.id), onDelete: () => { d.rec = null; drawBody(); } });
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-det]'); if (b) openDet(b.dataset.det); });
  $('[data-save]', el).onclick = () => {
    if (!st.cls) return toast('اختر الفصل أو جميع الطلاب'); if (!st.subs.length) return toast('اختر المادة');
    const L = studs().filter(s => (st.data[s.id] || {}).on); if (!L.length) return toast('لم تحدد أي طالب');
    const f = fol.find(u => u.id === st.fid) || S.me || {}; const sid = edit ? edit.sid : (st.sid = st.sid || 'is_' + uid()); let n = 0;
    const keep = new Set();
    L.forEach(s => { const d = st.data[s.id]; const subjects = {}; st.subs.forEach(k => { if (d.subjects[k]) subjects[k] = d.subjects[k]; });
      if (!Object.keys(subjects).length && !d.note.trim() && !d.rec) return;
      const row = { id: d.id || 'in_' + uid(), sid, date: st.date, fid: f.id || '', fname: f.name || '', frole: f.role || '', classId: s.classId, studentId: s.id, subjects, topics: st.topics, note: d.note.trim(), enteredBy: (S.me || {}).id || '' }; if (d.rec) { d.rec.date = st.date; row.rec = d.rec; }
      save('internal', row, true); d.id = row.id; keep.add(row.id); n++; });
    if (!n) return toast('قيّم طالباً واحداً على الأقل أو اكتب ملاحظة');
    T('internal').filter(x => x.sid === sid && !keep.has(x.id)).forEach(x => remove('internal', x.id));
    toast('✔️ حُفظت المتابعة الداخلية (' + n + ' طالب) — يمكنك المتابعة أو الخروج'); if (after) after();
    const sb = $('[data-save]', el); if (sb) { sb.textContent = '✔️ تم الحفظ'; clearTimeout(sb._t); sb._t = setTimeout(() => sb.textContent = '💾 حفظ المتابعة', 1600); }
  };
}

/* ——— 📊 تقرير المتابعة الداخلية (يُستدعى من التقارير) ——— */
function internalReport(cid, from, to, lbl) {
  const c = repClass(cid); if (!c) return '';
  const st = repStuds(cid); const ids = new Set(st.map(s => s.id));
  const rows = intVisible().filter(x => ids.has(x.studentId) && x.date >= from && x.date <= to);
  const subs = [...new Set(rows.flatMap(x => Object.keys(x.subjects || {})))];
  let h = repHeader('تقرير المتابعة الداخلية', esc(c.name) + ' — ' + lbl);
  h += `<div class="rep-meta"><span>🔒 <b>للاستخدام الداخلي — لا يُرسل لولي الأمر</b></span><span>عدد المتابعات: <b>${new Set(rows.map(x => x.sid)).size}</b></span><span>الطلاب المتابَعون: <b>${new Set(rows.map(x => x.studentId)).size}</b> من ${st.length}</span></div>`;
  if (!rows.length) return h + '<div class="empty">لا توجد متابعات داخلية في هذه الفترة</div>';
  h += `<div class="rep-sec">📋 ملخص الطلاب</div><table class="tbl"><tr><th>م</th><th>الطالب</th>${xTh(cid)}<th>مرات المتابعة</th>${subs.map(k => `<th>${esc(intSubName(k))}</th>`).join('')}<th>المتوسط</th></tr>
  ${st.map((s, i) => { const my = rows.filter(x => x.studentId === s.id); const av = intAvg(my);
    return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td>${xTd(cid, s)}<td>${my.length || '—'}</td>${subs.map(k => { const gs = my.map(x => ((x.subjects || {})[k] || {}).g).filter(Boolean); const a = gs.length ? gs.reduce((p, q) => p + q, 0) / gs.length : 0; return `<td>${a ? gradeLabel(Math.round(a)) + (gs.length > 1 ? ` <small class="muted">(${gs.length})</small>` : '') : '—'}</td>`; }).join('')}<td>${av ? `<b>${gradeLabel(Math.round(av))}</b>` : '—'}</td></tr>`; }).join('')}</table>`;
  const ord = new Map(st.map((s, i) => [s.id, i]));
  h += `<div class="rep-sec">📝 تفاصيل المتابعات وملاحظات المتابِعين</div><table class="tbl"><tr><th>التاريخ</th><th>الطالب</th>${xTh(cid)}<th>المادة والتقدير</th><th>الملاحظة</th><th>المتابِع</th></tr>
  ${rows.slice().sort((a, b) => (ord.get(a.studentId) - ord.get(b.studentId)) || (a.date < b.date ? -1 : 1)).map(x => { const s = byId('students', x.studentId);
    return `<tr><td>${fmtDate(x.date, false)}</td><td class="r">${esc(s.name)}</td>${xTd(cid, s)}<td class="r small">${Object.entries(x.subjects || {}).map(([k, v]) => `${esc(intSubName(k))}${(x.topics || {})[k] ? ' (' + esc(x.topics[k]) + ')' : ''}: <b>${gradeLabel(v.g)}</b>`).join('<br>') || '—'}${x.rec ? `<div style="margin-top:3px">${intRecDetails(x.rec)}</div>` : ''}</td><td class="r small">${esc(x.note || '')}</td><td class="small">${esc(x.fname || '')}</td></tr>`; }).join('')}</table>`;
  return h + '<div class="rep-foot"><span>المشرف: ..................</span><span>مدير المجمع: ..................</span></div>';
}

/* ===================== 📨 اطلاع معلم الفصل على ملاحظات المتابِع =====================
   المعلم يرى تنبيهاً بالملاحظات الجديدة على طلاب فصله (من غيره)، ويضغط «اطلعت»
   فيُسجَّل اطلاعه وتراه الإدارة ✓ بجانب كل ملاحظة. */
function intAckText(x) { const t = (x.ack || {}); const cls = byId('classes', x.classId); const tid = cls && cls.teacherId; const ts = tid ? t[tid] : Object.values(t)[0]; return ts ? `<span style="color:#2e7d32">✓ اطلع ${fmtDate(new Date(ts).toISOString().slice(0, 10), false)}</span>` : '<span class="muted">لم يطلع بعد</span>'; }
function intNewForMe() {
  if (!S.me || S.me.role !== 'teacher') return [];
  const my = myClasses().map(c => c.id);
  return T('internal').filter(x => my.includes(x.classId) && x.fid !== S.me.id && x.enteredBy !== S.me.id && !(x.ack || {})[S.me.id] && (x.note || Object.keys(x.subjects || {}).length || x.rec));
}
async function intAck(rows) {
  if (!S.me || S.me.role !== 'teacher') return;
  const ids = rows.filter(x => !(x.ack || {})[S.me.id]).map(x => x.id); if (!ids.length) return;
  const now = Date.now(); rows.forEach(x => { if (ids.includes(x.id)) { x.ack = Object.assign({}, x.ack || {}, { [S.me.id]: now }); } });
  if (typeof persist === 'function') persist();
  if (!isLocal()) { try { await api('intAck', { ids }); } catch (e) {} }
}
function intNoticeInject(v) {
  const L = intNewForMe(); if (!L.length || !v) return;
  const byStu = {}; L.forEach(x => { (byStu[x.studentId] = byStu[x.studentId] || []).push(x); });
  const card = document.createElement('div'); card.className = 'card int-notice';
  card.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><span style="font-size:26px">🔍</span><div style="flex:1"><b>ملاحظات جديدة من المتابعة الداخلية على طلابك</b><div class="small muted">${L.length} ملاحظة على ${Object.keys(byStu).length} طالب — من ${esc([...new Set(L.map(x => x.fname))].join('، '))}</div></div><button class="btn gold sm" data-in="show">👁️ عرض الملاحظات</button></div>`;
  v.prepend(card); card.querySelector('[data-in]').onclick = () => intNotesDialog();
}
function intNotesDialog(list) {
  const L = (list || intNewForMe()).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const m = modal({ title: '🔍 ملاحظات المتابعة الداخلية على طلابك', wide: true, body: L.length ? `<p class="small muted" style="margin-top:0">🔒 هذه الملاحظات للمعلم والإدارة فقط ولا تظهر لولي الأمر.</p>` + L.map(x => { const st = byId('students', x.studentId) || { name: '—' };
    return `<div class="card" style="margin:8px 0;padding:10px"><div class="row" style="gap:6px;flex-wrap:wrap"><b style="font-size:17px">👦 ${esc(st.name)}</b><span class="chip">📅 ${fmtDate(x.date, false)}</span><span class="chip gold">👤 المتابِع: ${esc(x.fname || '')}</span></div>
      ${Object.keys(x.subjects || {}).length ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:6px">${Object.entries(x.subjects).map(([k, v]) => `<span class="chip g${v.g}">${esc(intSubName(k))}${(x.topics || {})[k] ? ' (' + esc(x.topics[k]) + ')' : ''}: ${gradeLabel(v.g)}</span>`).join('')}</div>` : ''}
      ${x.note ? `<div style="margin-top:6px;background:#fdf8ea;border-radius:8px;padding:8px">📝 ${esc(x.note)}</div>` : ''}
      ${x.rec ? `<div class="small" style="margin-top:6px">${intRecDetails(x.rec)}</div>` : ''}</div>`; }).join('') : '<div class="empty">لا توجد ملاحظات جديدة</div>',
    foot: L.length ? '<button class="btn" data-ack>✔️ اطلعت على الملاحظات</button>' : false });
  const b = $('[data-ack]', m.el); if (b) b.onclick = async () => { await intAck(L); m.close(); toast('✔️ تم تسجيل اطلاعك — شكراً لك'); render(); };
}
/* آخر ملاحظات المتابعة الداخلية على الطالب (تظهر للمعلم في نافذة المتابعة اليومية) */
function intStudentNotesHTML(sid) {
  if (!S.me || !(S.me.role === 'teacher' || canIntPage())) return '';
  const L = intVisible().filter(x => x.studentId === sid && (x.note || Object.keys(x.subjects || {}).length)).sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 3);
  if (!L.length) return '';
  const nw = L.filter(x => S.me.role === 'teacher' && !(x.ack || {})[S.me.id] && x.enteredBy !== S.me.id).length;
  return `<details class="sec int-mini" ${nw ? 'open' : ''}><summary class="sec-h" style="cursor:pointer">🔍 ملاحظات المتابعة الداخلية${nw ? ` <span class="badge">${nw} جديدة</span>` : ''}</summary>${L.map(x => `<div class="small" style="padding:5px 0;border-bottom:1px dashed #e3ebe9"><b>${fmtDate(x.date, false)}</b> — ${esc(x.fname || '')}: ${Object.entries(x.subjects || {}).map(([k, v]) => esc(intSubName(k)) + ' ' + gradeLabel(v.g)).join('، ')}${x.note ? ` <div style="background:#fdf8ea;border-radius:6px;padding:4px 6px;margin-top:3px">📝 ${esc(x.note)}</div>` : ''}</div>`).join('')}
    ${nw ? `<button type="button" class="btn sm light" style="margin-top:6px" data-intack="${sid}">✔️ اطلعت</button>` : ''}</details>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-intack]'); if (!b) return; const L = intVisible().filter(x => x.studentId === b.dataset.intack); intAck(L).then(() => { b.closest('details').querySelector('.badge') && b.closest('details').querySelector('.badge').remove(); b.remove(); toast('✔️ تم تسجيل اطلاعك'); }); });

/* ——— صلاحيات المتابعة الداخلية ———
   الإدارة والمشرف والمتابِع المختار يفتحون صفحة المتابعة. بقية المعلمين لا تظهر لهم الصفحة،
   ويرون فقط ملاحظات المتابِعين على طلاب فصولهم (صفحة «ملاحظات المتابعة» والتنبيه). */
function canIntPage() { return isLocal() || can('follower') || can('intView'); }
/* وحدة علاج التعثر: يراها المعلمون للاطلاع فقط (طلاب فصولهم)، والإضافة والتعديل للمتابِع */
function canTT() { return canIntPage() || (S.me && S.me.role === 'teacher'); }
function isFollower(u) { return !!u && (u.role === 'admin' || permOf(u.role, u.id, 'follower')); }
function intClasses() { if (!S.me || S.me.role === 'admin' || S.me.role === 'supervisor' && canAssignFollowers()) return myClasses().length ? myClasses() : T('classes'); const asg = myAssignedClasses(); if (asg.length) return asg; return S.me.role === 'teacher' && can('follower') ? T('classes').slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')) : myClasses(); }
function viewIntNotes(v) {
  const my = myClasses().map(c => c.id);
  const L = T('internal').filter(x => my.includes(x.classId) && (x.note || Object.keys(x.subjects || {}).length || x.rec)).sort((a, b) => a.date < b.date ? 1 : -1);
  const nw = intNewForMe();
  v.innerHTML = `<div class="page-head"><h2>🔍 ملاحظات المتابعة على طلابي</h2><span class="sp"></span>${nw.length ? `<button class="btn gold" id="in-ackall">✔️ اطلعت على الجديد (${nw.length})</button>` : ''}</div>
    <div class="card small" style="background:#fdf8ea;border:1px solid #f0dfa8">🔒 ملاحظات المتابِعين على طلاب فصلك — للمعلم والإدارة فقط ولا تظهر لولي الأمر.</div>
    ${L.map(x => { const st = byId('students', x.studentId) || { name: '—' }; const isNew = nw.includes(x);
      return `<div class="card" style="margin:8px 0;padding:10px;${isNew ? 'border:2px solid #d4a017' : ''}"><div class="row" style="gap:6px;flex-wrap:wrap"><b style="font-size:17px">👦 ${esc(st.name)}</b><span class="chip">📅 ${fmtDate(x.date, false)}</span><span class="chip gold">👤 ${esc(x.fname || '')}</span>${isNew ? '<span class="badge">جديدة</span>' : '<span class="small" style="color:#2e7d32">✓ اطلعت</span>'}</div>
      ${Object.keys(x.subjects || {}).length ? `<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:6px">${Object.entries(x.subjects).map(([k, g]) => `<span class="chip g${g.g}">${esc(intSubName(k))}${(x.topics || {})[k] ? ' (' + esc(x.topics[k]) + ')' : ''}: ${gradeLabel(g.g)}</span>`).join('')}</div>` : ''}
      ${x.note ? `<div style="margin-top:6px;background:#fdf8ea;border-radius:8px;padding:8px">📝 ${esc(x.note)}</div>` : ''}${x.rec ? `<div class="small" style="margin-top:6px">${intRecDetails(x.rec)}</div>` : ''}</div>`; }).join('') || '<div class="card empty">لا توجد ملاحظات متابعة على طلابك</div>'}`;
  const b = $('#in-ackall', v); if (b) b.onclick = async () => { await intAck(nw); toast('✔️ تم تسجيل اطلاعك'); render(); };
}

/* ===================== 👤 تعيين المتابِع لكل فصل (أو لجميع الطلاب) =====================
   تختاره الإدارة من زر «المتابِعون» في المتابعة الداخلية، فيُمنح صلاحية «متابِع» تلقائياً،
   ويصله على جهازه تنبيه بأنه المتابِع لتلك الفصول، وتفتح له المتابعة على فصوله مباشرة. */
const intAssign = () => S.settings.intAssign || {};
function canAssignFollowers() { return isLocal() || canAdmin() || (S.me && S.me.role === 'supervisor'); }
function myAssignedClasses() { if (!S.me) return []; const a = intAssign(); return T('classes').filter(c => a[c.id] === S.me.id).sort((x, y) => x.name.localeCompare(y.name, 'ar')); }
function intAssignSummary() {
  const a = intAssign(); const L = T('classes').filter(c => a[c.id]);
  const mine = myAssignedClasses();
  if (mine.length && !canAssignFollowers()) return `<div class="card small" style="background:#e8f4f1;border:1px solid #b9dcd4">👤 أنت المتابِع المختار لـ: <b>${mine.map(c => esc(c.name)).join('، ')}</b></div>`;
  if (!L.length) return canAssignFollowers() ? '<div class="card small muted">لم يُحدَّد متابِع للفصول بعد — اضغط «👤 المتابِعون» لاختيار متابِع لكل فصل.</div>' : '';
  return `<div class="card small"><b>👤 المتابِعون:</b> ${L.map(c => `<span class="chip" style="margin:2px">${esc(c.name)}: <b>${esc((byId('users', a[c.id]) || {}).name || '—')}</b></span>`).join('')}</div>`;
}
function followerAssignDialog() {
  const a = Object.assign({}, intAssign());
  const users = T('users').filter(u => u.active !== false && u.name && u.role !== 'admin').sort((x, y) => (x.role === 'teacher') - (y.role === 'teacher') || x.name.localeCompare(y.name, 'ar'));
  const cls = T('classes').slice().sort((x, y) => x.name.localeCompare(y.name, 'ar'));
  const opts = sel => `<option value="">— بدون متابِع —</option>${users.map(u => `<option value="${u.id}" ${sel === u.id ? 'selected' : ''}>${esc(u.name)} — ${ROLE_AR[u.role] || ''}</option>`).join('')}`;
  const m = modal({ title: '👤 اختيار المتابِع لكل فصل', body: `
    <p class="small muted" style="margin-top:0">اختر متابِعاً لكل فصل (أو متابِعاً واحداً لجميع الطلاب). يُمنح صلاحية «متابِع» تلقائياً، ويصله تنبيه على جهازه بأنه المتابِع، وتفتح له المتابعة الداخلية على فصوله.</p>
    <div class="row" style="gap:6px;margin-bottom:10px;background:#f6faf9;padding:8px;border-radius:10px"><b>🏫 لجميع الفصول:</b><select class="inp" id="fa-all" style="flex:1">${opts('')}</select><button class="btn sm light" id="fa-apply">تطبيق على الكل</button></div>
    ${cls.map(c => `<div class="row" style="gap:8px;margin-bottom:6px"><span style="flex:1;font-weight:700">${esc(c.name)} <span class="small muted">(${studentsOfClass(c.id).length} طالب)</span></span><select class="inp" data-fa="${c.id}" style="flex:1.3">${opts(a[c.id])}</select></div>`).join('')}`, foot: '<button class="btn" data-ok>💾 حفظ وإرسال التنبيه</button>' });
  $('#fa-apply', m.el).onclick = () => { const v = $('#fa-all', m.el).value; $$('[data-fa]', m.el).forEach(x => x.value = v); };
  $('[data-ok]', m.el).onclick = () => {
    const na = {}; $$('[data-fa]', m.el).forEach(x => { if (x.value) na[x.dataset.fa] = x.value; });
    const pu = Object.assign({}, S.settings.permsUser || {}); [...new Set(Object.values(na))].forEach(uid => { const u = byId('users', uid); if (u && u.role !== 'admin') pu[uid] = Object.assign({}, pu[uid] || {}, { follower: true }); });
    const stamp = Object.assign({}, S.settings.intAssignAt || {}); Object.keys(na).forEach(cid => { if (na[cid] !== a[cid]) stamp[cid] = Date.now(); });
    saveSettings({ intAssign: na, intAssignAt: stamp, permsUser: pu }); m.close(); toast('✔️ حُفظ المتابِعون — سيصل التنبيه لكل متابِع على جهازه'); render();
  };
}
/* التنبيه على جهاز المتابِع بأنه اختير متابِعاً */
function intAssignNotice(v) {
  const mine = myAssignedClasses(); if (!mine.length || !v) return;
  const at = S.settings.intAssignAt || {}; const last = Math.max(0, ...mine.map(c => at[c.id] || 0));
  let seen = 0; try { seen = +(localStorage.getItem('tz_intasg_' + S.me.id) || 0); } catch (e) {}
  if (last <= seen) return;
  const card = document.createElement('div'); card.className = 'card int-notice'; card.style.border = '2px solid #0f5c55';
  card.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><span style="font-size:28px">👤</span><div style="flex:1"><b>تم اختيارك متابِعاً في المتابعة الداخلية</b><div class="small">${mine.map(c => esc(c.name) + ' (' + studentsOfClass(c.id).length + ' طالب)').join('، ')}</div></div><button class="btn sm" data-a="open">🔍 فتح المتابعة</button><button class="btn sm ghost" data-a="ok">حسناً</button></div>`;
  v.prepend(card);
  const ack = () => { try { localStorage.setItem('tz_intasg_' + S.me.id, String(last)); } catch (e) {} card.remove(); };
  card.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; ack(); if (b.dataset.a === 'open') { INT.cls = mine.length === 1 ? mine[0].id : ''; location.hash = '#/internal'; } };
  if (!card._rang) { card._rang = 1; try { if (typeof rcaSysNotify === 'function' && 'Notification' in window && Notification.permission === 'granted') navigator.serviceWorker.ready.then(reg => reg.showNotification('👤 تم اختيارك متابِعاً في المتابعة الداخلية', { body: mine.map(c => c.name).join('، '), tag: 'tz-intasg', icon: 'assets/icon-192.png', data: { url: location.href.split('#')[0] + '#/internal' } })); } catch (e) {} }
}
