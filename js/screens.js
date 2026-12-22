/* ===== الشاشات: الهيكل، الرئيسية، الطلاب، التسجيل، الفصول والمعلمون، الرسوم، الأوائل، الإعدادات ===== */
function NAV() {
  const f = features(); const pend = T('students').filter(s => s.status === 'pending').length;
  return [
    { k: 'home', t: 'الرئيسية', ic: '🏠' },
    can('daily') && { k: 'daily', t: 'المتابعة اليومية', ic: '📖' },
    can('students') && { k: 'students', t: 'الطلاب', ic: '👦', badge: can('register') && pend ? pend : '' },
    can('register') && { k: 'register', t: 'رابط التسجيل', ic: '📨' },
    can('classes') && { k: 'classes', t: 'الفصول والمعلمون', ic: '🏫' },
    can('exams') && { k: 'exams', t: 'الاختبارات', ic: '📝' },
    can('reports') && { k: 'reports', t: 'التقارير', ic: '📊' },
    canAdmin() && { k: 'monitor', t: 'متابعة تسجيل المعلمين', ic: '👁️' },
    canIntPage() && { k: 'internal', t: 'المتابعة الداخلية', ic: '🔍', badge: intNewForMe().length || '' },
    !canIntPage() && canTT() && { k: 'internal/tt', t: 'وحدة علاج التعثر', ic: '🩺' },
    !canIntPage() && S.me && S.me.role === 'teacher' && { k: 'intnotes', t: 'ملاحظات المتابعة', ic: '🔍', badge: intNewForMe().length || '' },
    f.certs !== false && can('certs') && { k: 'certs', t: 'الشهادات', ic: '🎓' },
    can('outbox') && (S.settings.waMode === 'center' || T('outbox').length) && { k: 'outbox', t: 'صندوق رسائل الواتساب', ic: '📮', badge: T('outbox').filter(x => x.status !== 'sent').length || '' },
    f.leaders && can('leaders') && { k: 'leaders', t: 'الأوائل والترتيب', ic: '🏆' },
    can('fees') && f.fees && { k: 'fees', t: 'الرسوم', ic: '💰', badge: can('receipts') ? T('receipts').filter(x => x.status === 'pending').length || '' : '' },
    can('settings') && { k: 'settings', t: 'الإعدادات', ic: '⚙️' }
  ].filter(Boolean);
}
function shell(active) {
  const st = S.settings; const nav = NAV();
  const bottom = ['home', 'daily', 'reports', 'leaders', 'students'].map(k => nav.find(n => n.k === k)).filter(Boolean);
  return `<div class="layout">
    <aside class="side"><div class="brand"><img src="${logoL()}" alt=""><div><b>${esc(st.complexName)}</b><small>منصة متابعة الحلقات الصباحية</small></div></div>
      <nav class="nav">${nav.map(n => `<a href="#/${n.k}" class="${active === n.k ? 'on' : ''}"><span class="ic">${n.ic}</span>${n.t}${n.badge ? `<span class="badge">${n.badge}</span>` : ''}</a>`).join('')}${installNavItem()}
      <a href="#" id="logout-lnk" style="margin-top:20px;opacity:.8"><span class="ic">🚪</span>${isLocal() ? 'وضع محلي' : 'تسجيل الخروج'}</a></nav></aside>
    <div class="main">
      ${isLocal() ? `<div class="mode-banner no-print">💾 يعمل التطبيق الآن على هذا الجهاز فقط. ليصل المعلمون وأولياء الأمور من أجهزتهم ${window.DEFAULT_SERVER ? '<button class="btn sm" style="margin:4px 6px 0" onclick="reconnectServer()">🔗 الربط بخادم المجمع الآن</button>' : '<a href="#/settings/server">اربطه بالخادم من هنا</a>'}</div>` : ''}
      ${viewingArchive() ? `<div class="mode-banner no-print" style="background:#e4ecfb;color:#24427e">🔒 تعرض الآن بيانات العام الدراسي <b>${esc(S.viewYear)}</b> (مغلق — للعرض والتقارير فقط) <a href="#" id="back-year" style="color:#24427e">↩️ العودة للعام الحالي ${esc(curYear())}</a></div>` : ''}
      <div class="topbar"><button class="btn sm light nav-back" onclick="goBack()" title="الرجوع للصفحة السابقة">➡️ السابق</button><div><h1>${esc(st.programName)} <button class="chip gold" id="year-chip" style="border:0;cursor:pointer;font-size:14px;vertical-align:middle">📅 ${esc(S.viewYear || curYear())}${viewingArchive() ? ' 🔒' : ''}</button><button class="chip upd-top" onclick="updateDialog()" title="تحديث التطبيق" style="border:0;cursor:pointer;font-size:15px;vertical-align:middle;margin-inline-start:4px">🔄</button></h1><div class="who">${S.me ? '👤 ' + esc(S.me.name) + ' · ' : ''}<span id="sync-st"></span></div></div>
        ${fsBtn()}<div class="logos"><img src="${logoR()}" alt="جمعية تعلم"><img src="${logoL()}" alt="مجمع ابن تيمية"></div></div>
      <div class="content" id="view"></div>
    </div>
    <nav class="bottom-nav">${bottom.map(n => `<a href="#/${n.k}" class="${active === n.k ? 'on' : ''}"><span class="ic">${n.ic}</span>${n.t.split(' ')[0]}</a>`).join('')}<a href="#" id="more-lnk"><span class="ic">☰</span>المزيد</a></nav>
  </div>`;
}
function bindShell() {
  updateSyncBadge();
  const yc = $('#year-chip'); if (yc) yc.onclick = yearDialog;
  const by = $('#back-year'); if (by) by.onclick = e => { e.preventDefault(); S.viewYear = ''; render(); };
  const lo = $('#logout-lnk'); if (lo) lo.onclick = async e => { e.preventDefault(); if (isLocal()) { location.hash = '#/settings/server'; return; } if (await confirmBox('تسجيل الخروج من التطبيق؟', 'خروج')) { S.me = null; S.token = null; saveSession(); render(); } };
  const mo = $('#more-lnk'); if (mo) mo.onclick = e => { e.preventDefault(); const m = modal({ title: 'القائمة', body: `<div class="row" style="gap:8px;margin-bottom:10px"><a class="btn gold" style="flex:1" href="#" onclick="event.preventDefault();updateDialog()">🔄 تحديث التطبيق</a>${isStandalone() ? '' : `<a class="btn light" style="flex:1" href="#" onclick="event.preventDefault();installNow()">📲 تثبيت التطبيق</a>`}</div><div class="grid g3">${NAV().map(n => `<a class="btn light" style="flex-direction:column;padding:14px" href="#/${n.k}"><span style="font-size:27.5px">${n.ic}</span>${n.t}</a>`).join('')}</div>`, foot: false }); $$('a', m.body).forEach(a => a.addEventListener('click', () => m.close())); };
}

/* ——— إحصاءات الطالب ——— */
function statsOf(sid, from, to) {
  const rs = recsOf(sid, from, to);
  const o = { hifz: 0, review: 0, far: 0, cur: 0, curItems: 0, total: 0, p: 0, a: 0, l: 0, e: 0, days: 0, gsum: 0, gcnt: 0, noor: 0, noorItems: 0, zad: 0, beh: 0, behN: 0, errors: 0, fixed: 0, points: 0, recs: rs };
  rs.forEach(r => {
    if (r.att) { o[r.att]++; o.days++; }
    if (r.att === 'a' || r.att === 'e') return;
    if (r.hifz && r.hifz.s1) { o.hifz += +r.hifz.pages || 0; if (r.hifz.grade) { o.gsum += r.hifz.grade; o.gcnt++; } }
    if (r.review && r.review.s1) { o.review += +r.review.pages || 0; if (r.review.grade) { o.gsum += r.review.grade; o.gcnt++; } }
    if (r.far && r.far.s1) { o.far += +r.far.pages || 0; if (r.far.grade) { o.gsum += r.far.grade; o.gcnt++; } }
    Object.values(r.cur || {}).forEach(x => { if (x && x.lesson) { o.cur++; o.curItems += (x.items || []).length; if (x.grade) { o.gsum += x.grade; o.gcnt++; } } });
    if (r.noorRev) o.lessonRev = (o.lessonRev || 0) + (r.noorRev.lessons || []).length;
    if (r.zadRev) o.lessonRev = (o.lessonRev || 0) + (r.zadRev.items || []).length;
    Object.values(r.curRev || {}).forEach(v => o.lessonRev = (o.lessonRev || 0) + (v.lessons || []).length);
    if (r.noor && r.noor.lesson) { o.noor++; o.noorItems += noorSegs(r.noor).reduce((a, g) => a + Math.abs((g.to || 0) - (g.from || 0)) + 1, 0) - (Math.abs((r.noor.to || 0) - (r.noor.from || 0)) + 1); if (r.noor.grade) { o.gsum += r.noor.grade; o.gcnt++; } }
    (r.zad || []).forEach(z => { if (z.item) { o.zad++; if (z.grade) { o.gsum += z.grade; o.gcnt++; } } });
    if (r.behavior) { o.beh += r.behavior; o.behN++; }
    recErrs(r).forEach(e => { o.errors++; if (e.fixed) o.fixed++; });
  });
  o.reviewAll = o.review + o.far;
  const exr = T('results').filter(r => r.studentId === sid && (!from || r.date >= from) && (!to || r.date <= to)).map(r => { const ex = byId('exams', r.examId); return ex ? resTotals(ex, r).pct : null; }).filter(x => x != null);
  o.exams = exr.length; o.examPct = exr.length ? Math.round(exr.reduce((a, b) => a + b, 0) / exr.length) : 0;
  o.total = o.hifz + o.review + o.far;
  o.gavg = o.gcnt ? o.gsum / o.gcnt : 0;
  o.attPct = o.days ? Math.round((o.p + o.l) / o.days * 100) : 0;
  o.points = Math.round(o.hifz * 10 + o.review * 3 + o.far * 2 + o.curItems * .5 + (o.lessonRev || 0) * .5 + o.gsum * 2 + (o.p + o.l * .5) * 2 + o.noorItems * .2 + o.zad * 3 + o.beh);
  return o;
}
function levelOf(o) { const g = o.gavg; if (!o.gcnt) return '—'; return g >= 4.5 ? '🏅 متميز' : g >= 3.8 ? '🌟 ممتاز' : g >= 3 ? '👍 جيد جداً' : g >= 2.3 ? '🙂 جيد' : '📌 يحتاج متابعة'; }
function rankClass(cid, from, to, by = 'total') {
  return studentsOfClass(cid).map(s => ({ s, o: statsOf(s.id, from, to) })).sort((a, b) => (b.o[by] - a.o[by]) || (b.o.points - a.o.points)).map((x, i) => (x.rank = i + 1, x));
}
function periodRange(kind, ref, f, t) {
  ref = ref || todayISO();
  if (kind === 'day') return [ref, ref];
  if (kind === 'week') { const w = weekStart(ref); return [w, addDays(w, 6)]; }
  if (kind === 'month') return monthRange(ref);
  if (kind === 'all') return ['', ''];
  return [f || ref, t || ref];
}

/* ===================== الرئيسية ===================== */
function viewHome(v) {
  const st = S.settings; const today = todayISO();
  const act = activeStudents(); const pend = T('students').filter(s => s.status === 'pending');
  const classes = myClasses(); const teachers = T('users').filter(u => u.role === 'teacher');
  const myStu = S.me && S.me.role === 'teacher' ? act.filter(s => classes.some(c => c.id === s.classId)) : act;
  // الحضور بدقة: طلاب الفصول فقط، ولكل طالب سجل واحد لليوم
  const clsIds = new Set(classes.map(c => c.id)); const inCls = myStu.filter(s => clsIds.has(s.classId));
  const todayRecs = inCls.map(s => getRec(s.id, today)).filter(Boolean);
  const A = k => todayRecs.filter(r => r.att === k).length;
  const present = A('p') + A('l'), absent = A('a'), excused = A('e'), late = A('l'), notYet = inCls.length - present - absent - excused;
  const pagesToday = todayRecs.reduce((a, r) => a + (+(r.hifz || {}).pages || 0) + (+(r.review || {}).pages || 0), 0);
  const steps = [
    { done: !!st.programName && (S.data.settings || []).length, t: 'ضبط بيانات البرنامج والشعارات', l: '#/settings' },
    { done: !!S.server, t: 'ربط التطبيق بالخادم (ليصل المعلمون وأولياء الأمور)', l: '#/settings/server' },
    { done: T('invites').some(i => i.sentAt), t: 'إرسال رابط التسجيل لأولياء الأمور بالواتساب', l: '#/register' },
    { done: act.length > 0, t: 'تفعيل الطلاب المسجلين (أو إضافتهم يدوياً / من Excel)', l: '#/students' },
    { done: teachers.length > 0, t: 'إضافة المعلمين', l: '#/classes/teachers' },
    { done: T('classes').length > 0 && act.some(s => s.classId), t: 'إنشاء الفصول وتوزيع الطلاب عليها', l: '#/classes' },
    { done: T('records').length > 0, t: 'بدء المتابعة اليومية', l: '#/daily' }
  ];
  const doneN = steps.filter(s => s.done).length;
  const [ws, we] = periodRange('week');
  v.innerHTML = `
    <div class="page-head"><h2>السلام عليكم${S.me ? ' ' + esc(S.me.name.split(' ')[0]) : ''} 👋</h2><span class="sp"></span><span class="muted">${fmtDate(today)} · ${hijri(today)}</span></div>
    <div class="grid g4">
      <div class="stat"><span class="i">👦</span><div class="n">${myStu.length}</div><div class="l">طالب نشط</div></div>
      ${canAdmin() ? `<a class="stat" href="#/students/pending" style="text-decoration:none"><span class="i">📝</span><div class="n" style="color:${pend.length ? 'var(--gold)' : ''}">${pend.length}</div><div class="l">بانتظار التفعيل</div></a>` : ''}
      <div class="stat"><span class="i">🏫</span><div class="n">${classes.length}</div><div class="l">فصل</div></div>
      <a class="stat" href="#/daily" style="text-decoration:none"><span class="i">✅</span><div class="n" style="color:#1b7a4c">${present}<span class="small muted" style="font-size:.5em"> / ${inCls.length}</span></div><div class="l">حاضر اليوم${late ? ` (منهم ${late} متأخر)` : ''}</div></a>
      <a class="stat" href="#/daily" style="text-decoration:none"><span class="i">❌</span><div class="n" style="color:${absent ? '#c62828' : ''}">${absent}</div><div class="l">غائب اليوم${excused ? ` · مستأذن ${excused}` : ''}${notYet > 0 ? `<br><span style="color:#b07d10">لم يُسجَّل حضورهم: ${notYet}</span>` : ''}</div></a>
      <div class="stat"><span class="i">📖</span><div class="n">${num(pagesToday, 1)}</div><div class="l">وجه اليوم (حفظ+مراجعة)</div></div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      ${canAdmin() && doneN < steps.length ? `<div class="card"><h3>🚀 خطوات البدء <span class="chip gold">${doneN}/${steps.length}</span></h3><div class="steps">${steps.map((s, i) => `<div class="st ${s.done ? 'done' : ''}"><div class="num">${s.done ? '✓' : i + 1}</div><div class="tx">${s.t}</div>${s.done ? '' : `<a class="btn sm light" href="${s.l}">ابدأ</a>`}</div>`).join('')}</div></div>` : ''}
      <div class="card"><h3>⚡ وصول سريع</h3><div class="grid g2">
        <a class="btn" href="#/daily">📖 تسجيل اليوم</a><a class="btn light" href="#/reports">📊 التقارير</a>
        ${features().leaders ? '<a class="btn gold" href="#/leaders">🏆 الأوائل</a><a class="btn light" href="#/tv">📺 شاشة الأوائل</a>' : ''}
        ${can('register') ? '<a class="btn light" href="#/register">📨 رابط التسجيل</a>' : ''}${can('studentsEdit') ? '<a class="btn light" href="#/students/new">➕ طالب جديد</a>' : ''}
      </div></div>
      ${classes.map(c => { const rk = rankClass(c.id, ws, we).slice(0, 3); return `<div class="card"><h3>🏆 أوائل الأسبوع — ${esc(c.name)}</h3>${rk.length && rk[0].o.total + rk[0].o.points > 0 ? rk.map((x, i) => `<div class="rank-row"><div class="r">${['🥇', '🥈', '🥉'][i]}</div><div style="flex:1"><b>${esc(x.s.name)}</b><div class="small muted">${num(x.o.total)} وجه · ${x.o.points} نقطة</div></div></div>`).join('') : '<div class="empty small">لا توجد تسجيلات هذا الأسبوع بعد</div>'}</div>`; }).join('')}
    </div>`;
}

/* ===================== الطلاب ===================== */
const STU_FIELDS = [
  ['name', 'اسم الطالب رباعياً', 'text', 1], ['idNumber', 'السجل المدني / الإقامة', 'text'], ['nationality', 'الجنسية', 'text'], ['birthDate', 'تاريخ الميلاد', 'date'],
  ['guardianName', 'اسم ولي الأمر', 'text'], ['guardianId', 'رقم هوية ولي الأمر', 'text'], ['guardianPhone', 'جوال ولي الأمر (واتساب)', 'tel', 1], ['phone2', 'جوال آخر عند الضرورة', 'tel'],
  ['relation', 'صلة القرابة', 'select:أب|أم|أخ|جد|عم|خال|أخرى'], ['work', 'جهة العمل', 'text'],
  ['background', 'هل لدى الطالب خلفية سابقة عن الحروف والأرقام وبعض السور؟', 'textarea'],
  ['health', 'هل يعاني الطالب من أمراض أو حساسية من أنواع الطعام أو الحلويات؟', 'textarea']
];
function fieldHTML(f, val) {
  const [k, l, type, req] = f; const id = 'f_' + k;
  let inp;
  if (type.startsWith('select:')) inp = `<select class="inp" id="${id}" name="${k}" ${req ? 'required' : ''}><option value="">—</option>${type.slice(7).split('|').map(o => `<option ${val === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  else if (type === 'textarea') inp = `<textarea class="inp" id="${id}" name="${k}" rows="2" ${req ? 'required placeholder="اكتب «لا يوجد» إن لم يكن"' : ''}>${esc(val || '')}</textarea>`;
  else inp = `<input class="inp" id="${id}" name="${k}" type="${type}" value="${esc(val || '')}" ${type === 'tel' ? 'inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"' : ''} ${req ? 'required' : ''}>`;
  return `<div class="field"><label for="${id}" class="${req ? 'req' : ''}">${l}</label>${inp}</div>`;
}
function readForm(root) { const o = {}; $$('[name]', root).forEach(i => { o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); }); return o; }
function classOptions(sel, empty = '— بدون فصل —') { return `<option value="">${empty}</option>` + T('classes').map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(c.name)}${teacherOf(c) ? ' — ' + esc(teacherOf(c).name) : ''}</option>`).join(''); }
function studentForm(st) {
  st = st || { status: 'active', direction: S.settings.directionDefault };
  const body = document.createElement('div');
  body.innerHTML = `<div class="grid g2">${STU_FIELDS.map(f => fieldHTML(f, st[f[0]])).join('')}</div>
    <div class="grid g3">
      <div class="field"><label>الفصل / الحلقة</label><select class="inp" name="classId">${classOptions(st.classId)}</select></div>
      <div class="field"><label>الحالة</label><select class="inp" name="status"><option value="active" ${st.status === 'active' ? 'selected' : ''}>نشط</option><option value="pending" ${st.status === 'pending' ? 'selected' : ''}>بانتظار التفعيل</option><option value="archived" ${st.status === 'archived' ? 'selected' : ''}>مؤرشف</option></select></div>
      <div class="field"><label>اتجاه الحفظ</label><select class="inp" name="direction"><option value="desc" ${st.direction !== 'asc' ? 'selected' : ''}>من الناس صعوداً (جزء عم أولاً)</option><option value="asc" ${st.direction === 'asc' ? 'selected' : ''}>من الفاتحة والبقرة نزولاً</option></select></div>
      ${features().fees ? `<div class="field"><label>الرسوم المقررة (${S.settings.currency})</label><input class="inp" type="number" name="fee" value="${st.fee != null && st.fee !== '' ? st.fee : (S.settings.feeDefault || '')}"></div>` : ''}
      <div class="field"><label>ملاحظات إدارية</label><input class="inp" name="adminNote" value="${esc(st.adminNote || '')}"></div>
    </div>
    <div class="field"><label>📱 أرقام إضافية لاستلام التقارير (رقم في كل سطر، ويمكن كتابة الاسم بعده)</label><textarea class="inp" name="reportPhones" rows="2" dir="ltr" placeholder="0551234567 الأم&#10;0559876543 الأخ الأكبر">${esc(st.reportPhones || '')}</textarea></div>`;
  const m = modal({ title: st.id ? 'تعديل بيانات الطالب' : 'إضافة طالب', body, wide: true, foot: `<button class="btn" data-save>💾 حفظ</button><button class="btn ghost" data-close2>إلغاء</button>` });
  $('[data-close2]', m.el).onclick = () => m.close();
  $('[data-save]', m.el).onclick = () => {
    const o = readForm(body);
    if (!o.name) return toast('اكتب اسم الطالب');
    const dup = T('students').find(x => x.id !== st.id && x.idNumber && o.idNumber && x.idNumber === o.idNumber);
    if (dup) return toast('⚠️ رقم السجل مكرر مع: ' + dup.name);
    const obj = Object.assign({}, st, o);
    if (!obj.id) { obj.id = uid('s'); obj.createdAt = Date.now(); obj.source = 'manual'; }
    if (!obj.parentToken) obj.parentToken = token20();
    obj.fee = o.fee === '' || o.fee == null ? '' : +o.fee;
    save('students', obj); m.close(); toast('✔️ تم الحفظ'); render();
  };
}
function studentCard(st) {
  const c = classOf(st); const age = ageFrom(st.birthDate);
  return `<div class="list-item" data-id="${st.id}">
    <input type="checkbox" class="sel" data-id="${st.id}" style="width:18px;height:18px">
    <div class="avatar" style="background:${colorOf(st.name)}">${initials(st.name)}</div>
    <div style="flex:1;min-width:0"><b>${esc(st.name)}</b>
      <div class="row small" style="margin-top:3px">${c ? `<span class="chip">🏫 ${esc(c.name)}</span>` : '<span class="chip gray">بدون فصل</span>'}${age !== '' ? `<span class="chip gray">${age} سنوات</span>` : ''}${st.guardianPhone ? `<span class="muted" dir="ltr">${esc(st.guardianPhone)}</span>` : ''}${st.health && !/^(لا|لايوجد|لا يوجد|-)$/.test(st.health.trim()) ? '<span class="chip red" title="' + esc(st.health) + '">⚕️ تنبيه صحي</span>' : ''}${st.source === 'form' ? '<span class="chip blue">سجّل بالرابط</span>' : ''}</div></div>
    <div class="row">
      ${st.status === 'pending' ? `<button class="btn sm gold" data-act="activate">✔️ تفعيل</button>` : ''}
      <button class="btn sm light" data-act="menu">⋯</button>
    </div></div>`;
}
function studentMenu(st) {
  const f = features();
  const m = modal({ title: esc(st.name), body: `<div class="grid g2">
    ${can('studentsEdit') ? '<button class="btn light" data-a="edit">✏️ تعديل البيانات</button>' : ''}
    ${f.parentPage && can('parentLink') ? `<button class="btn light" data-a="page">👁️ صفحة الطالب</button><button class="btn wa" data-a="wa">💬 إرسال الرابط لولي الأمر</button><button class="btn light" data-a="copy">📋 نسخ رابط ولي الأمر</button>` : ''}
    <button class="btn light" data-a="log">📒 سجل الطالب</button>
    ${can('reports') ? '<button class="btn light" data-a="report">📊 تقرير الطالب</button>' : ''}
    ${can('recsDel') ? '<button class="btn light" data-a="recs">🗂️ سجلات المتابعة (حذف/تنظيف)</button>' : ''}
    ${canAdmin() && features().fees ? '<button class="btn light" data-a="rcp">📤 رفع إيصال سداد</button>' : ''}
    ${can('wa') ? '<button class="btn wa" data-a="msg">✉️ رسالة خاصة لولي الأمر</button>' : ''}
    ${can('certs') && features().certs !== false ? '<button class="btn light" data-a="cert">🎓 شهادة</button>' : ''}
    ${!can('studentsArchive') ? '' : st.status !== 'active' ? '<button class="btn gold" data-a="activate">✔️ تفعيل</button>' : '<button class="btn ghost" data-a="archive">🗄️ أرشفة</button>'}
    ${f.fees && canAdmin() ? '<button class="btn light" data-a="fees">💰 الرسوم</button>' : ''}
    ${isAdmin() ? '<button class="btn red" data-a="del">🗑️ حذف نهائي</button>' : ''}
  </div>
  <div class="card" style="margin-top:12px;font-size:15px">${st.birthDate ? `<div><span class="muted">العمر:</span> <b>${ageFrom(st.birthDate)} سنوات</b>${st.birthDateHijri ? ` <span class="muted">(الميلاد هجري: ${esc(st.birthDateHijri)})</span>` : ''}</div>` : ''}${STU_FIELDS.filter(x => st[x[0]]).map(x => `<div><span class="muted">${x[1]}:</span> ${esc(st[x[0]])}</div>`).join('')}</div>`, foot: false });
  m.body.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (!st.parentToken) { st.parentToken = token20(); save('students', st); }
    if (a === 'edit') { m.close(); studentForm(st); }
    if (a === 'cert') { m.close(); CERT.stu = st.id; CERT.cls = st.classId; location.hash = '#/certs'; }
    if (a === 'page') window.open(parentLink(st), '_blank');
    if (a === 'copy') copyText(parentLink(st));
    if (a === 'wa') { m.close(); waCompose('parent', [st]); }
    if (a === 'report') { m.close(); location.hash = '#/reports/student/' + st.id; }
    if (a === 'log') { m.close(); studentLog(st); }
    if (a === 'recs') { m.close(); recordsManager([st]); }
    if (a === 'rcp') { m.close(); if (isLocal()) return toast('يحتاج الربط بالخادم'); parentReceiptDialog(st); }
    if (a === 'msg') { m.close(); waCompose('custom', [st]); }
    if (a === 'activate') { m.close(); activateDialog([st]); }
    if (a === 'archive') { st.status = 'archived'; save('students', st); m.close(); render(); }
    if (a === 'fees') { m.close(); paymentDialog(st); }
    if (a === 'del') { if (await confirmBox('حذف الطالب «' + st.name + '» وكل سجلاته نهائياً؟')) { T('records').filter(r => r.studentId === st.id).forEach(r => remove('records', r.id)); remove('students', st.id); m.close(); render(); } }
  };
}
function activateDialog(list) {
  const m = modal({ title: 'تفعيل ' + (list.length > 1 ? list.length + ' طلاب' : 'الطالب: ' + esc(list[0].name)), body: `<div class="field"><label>اختر الفصل</label><select class="inp" id="act-cls">${classOptions(list[0].classId, '— اختر لاحقاً —')}</select></div>
    ${!T('classes').length ? '<p class="muted small">لم تُنشأ فصول بعد — يمكنك التفعيل الآن وتوزيعهم لاحقاً من «الفصول والمعلمون».</p>' : ''}
    <label class="row small"><input type="checkbox" id="act-wa"> إرسال رابط متابعة الطالب لولي الأمر بعد التفعيل</label>`,
    foot: `<button class="btn" data-ok>✔️ تفعيل</button>` });
  $('[data-ok]', m.el).onclick = () => {
    const cid = $('#act-cls').value; const sendWa = $('#act-wa').checked;
    list.forEach(st => { st.status = 'active'; if (cid) st.classId = cid; if (!st.parentToken) st.parentToken = token20(); st.activatedAt = Date.now(); save('students', st); });
    m.close(); toast('✔️ تم تفعيل ' + list.length);
    if (sendWa) waCompose('parent', list);
    render();
  };
}
/* قائمة إرسال واتساب متتابعة (رسالة لكل رقم) */
function waQueueDialog(items, title) {
  items = items.filter(x => x.phone);
  if (!items.length) return toast('لا توجد أرقام جوال');
  let i = 0;
  const m = modal({ title: title || 'إرسال واتساب', body: '<div class="wa-q"></div>', foot: `<button class="btn wa" data-next>▶️ إرسال التالي</button>${S.server && S.settings.waAuto ? '<button class="btn gold" data-auto>⚡ إرسال تلقائي للجميع</button>' : ''}<span class="muted small" style="align-self:center" data-c></span>` });
  const draw = () => { $('.wa-q', m.body).innerHTML = items.map((x, j) => `<div class="it ${x.sent ? 'sent' : ''}"><b style="flex:1">${esc(x.name || '')}</b><span dir="ltr" class="muted small">${esc(x.phone)}</span>${x.sent ? '<span class="chip green">✓ أُرسل</span>' : `<a class="btn sm wa" target="_blank" data-j="${j}" href="${waLink(x.phone, x.text)}">إرسال</a>`}</div>`).join(''); $('[data-c]', m.el).textContent = items.filter(x => x.sent).length + ' / ' + items.length; };
  draw();
  m.body.addEventListener('click', e => { const a = e.target.closest('a[data-j]'); if (!a) return; const x = items[+a.dataset.j]; x.sent = true; x.onSent && x.onSent(); setTimeout(draw, 300); });
  $('[data-next]', m.el).onclick = () => { const x = items.find(y => !y.sent); if (!x) return toast('✔️ تم الإرسال للجميع'); window.open(waLink(x.phone, x.text), '_blank'); x.sent = true; x.onSent && x.onSent(); draw(); };
  // الإرسال الآلي: دفعات صغيرة (10 رسائل) مع مهلة عشوائية بين كل رسالة في الخادم، حتى لا يُحظر الرقم
  const au = $('[data-auto]', m.el); if (au) au.onclick = async () => {
    au.disabled = true;
    try {
      while (true) {
        const batch = items.filter(x => !x.sent && !x.failed).slice(0, 10); if (!batch.length) break;
        au.textContent = `⏳ جاري الإرسال… ${items.filter(x => x.sent).length} / ${items.length}`;
        const r = await api('sendWA', { messages: batch.map(x => ({ to: '+' + normPhone(x.phone), body: x.text })) }); if (!r.ok) throw new Error(r.error);
        batch.forEach(x => { const res = r.results.find(y => y.to === '+' + normPhone(x.phone)); if (res && res.ok) { x.sent = true; x.onSent && x.onSent(); } else x.failed = true; });
        draw();
      }
      const bad = items.filter(x => x.failed && !x.sent).length; toast(bad ? `⚠️ تعذر إرسال ${bad} — أرسلها يدوياً` : '✔️ تم الإرسال التلقائي'); items.forEach(x => delete x.failed); draw();
    } catch (e) { toast('⚠️ ' + e.message); }
    au.disabled = false; au.textContent = '⚡ إرسال تلقائي للجميع';
  };
}
function viewStudents(v, sub) {
  if (sub === 'new') { setTimeout(() => studentForm(), 50); history.replaceState(null, '', '#/students'); }
  const tab = ['pending', 'archived'].includes(sub) ? sub : 'active';
  const counts = { active: 0, pending: 0, archived: 0 }; T('students').forEach(s => counts[s.status] = (counts[s.status] || 0) + 1);
  const my = myClasses().map(c => c.id);
  v.innerHTML = `
    <div class="page-head"><h2>👦 الطلاب</h2><span class="sp"></span>
      ${can('studentsEdit') ? `<button class="btn" id="add-stu">➕ طالب</button><button class="btn light" id="imp-stu">📥 استيراد Excel</button><button class="btn light" id="exp-stu">🖨️ كشف الطلاب (طباعة / تصدير)</button>` : ''}</div>
    <div class="tabs"><button data-t="active" class="${tab === 'active' ? 'on' : ''}">نشط (${counts.active})</button>${canAdmin() ? `<button data-t="pending" class="${tab === 'pending' ? 'on' : ''}">بانتظار التفعيل (${counts.pending})</button><button data-t="archived" class="${tab === 'archived' ? 'on' : ''}">مؤرشف (${counts.archived})</button>` : ''}</div>
    <div class="card" style="padding:10px"><div class="row"><div class="search grow"><input class="inp" id="q" placeholder="بحث بالاسم أو الجوال أو السجل"></div>
      <select class="inp" id="fcls" style="width:auto">${classOptions('', 'كل الفصول')}<option value="none">بدون فصل</option></select></div>
      <div class="row" style="margin-top:8px"><label class="row small"><input type="checkbox" id="selall"> تحديد الكل</label><span class="sp" style="flex:1"></span>
      ${canAdmin() ? `${tab === 'pending' ? '<button class="btn sm gold" id="bulk-act">✔️ تفعيل المحدد</button>' : ''}<button class="btn sm light" id="bulk-cls">🏫 نقل لفصل</button>` : ''}<button class="btn sm wa" id="bulk-wa">💬 إرسال روابط المتابعة</button><button class="btn sm wa" id="bulk-msg">✉️ رسالة خاصة</button></div></div>
    <div class="card" style="padding:4px 6px" id="stu-list"></div>`;
  const draw = () => {
    const q = Q.norm($('#q').value); const fc = $('#fcls').value;
    let list = T('students').filter(s => (s.status || 'active') === tab);
    if (S.me && S.me.role === 'teacher') list = list.filter(s => my.includes(s.classId));
    if (fc) list = list.filter(s => fc === 'none' ? !s.classId : s.classId === fc);
    if (q) list = list.filter(s => Q.norm(s.name).includes(q) || String(s.guardianPhone || '').includes(q) || String(s.idNumber || '').includes(q));
    list.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    $('#stu-list').innerHTML = list.length ? list.map(studentCard).join('') : `<div class="empty"><span class="e">${tab === 'pending' ? '📭' : '👦'}</span>${tab === 'pending' ? 'لا توجد طلبات تسجيل جديدة. أرسل رابط التسجيل لأولياء الأمور من «رابط التسجيل».' : 'لا يوجد طلاب'}</div>`;
  };
  draw();
  $('#q').oninput = draw; $('#fcls').onchange = draw;
  $$('.tabs button', v).forEach(b => b.onclick = () => location.hash = '#/students/' + b.dataset.t);
  const selected = () => $$('.sel:checked', v).map(c => byId('students', c.dataset.id)).filter(Boolean);
  $('#selall').onchange = e => $$('.sel', v).forEach(c => c.checked = e.target.checked);
  $('#stu-list').onclick = e => { const b = e.target.closest('[data-act]'); const it = e.target.closest('.list-item'); if (!it) return; const st = byId('students', it.dataset.id); if (b && b.dataset.act === 'activate') activateDialog([st]); else if (b || !e.target.classList.contains('sel')) studentMenu(st); };
  const ba = $('#bulk-act'); if (ba) ba.onclick = () => { const s = selected(); if (!s.length) return toast('حدد طلاباً أولاً'); activateDialog(s); };
  const bc = $('#bulk-cls'); if (bc) bc.onclick = () => { const s = selected(); if (!s.length) return toast('حدد طلاباً أولاً'); const m = modal({ title: 'نقل ' + s.length + ' طالب إلى فصل', body: `<select class="inp" id="mv">${classOptions('')}</select>`, foot: '<button class="btn" data-ok>نقل</button>' }); $('[data-ok]', m.el).onclick = () => { s.forEach(x => { x.classId = $('#mv').value; save('students', x); }); m.close(); render(); }; };
  $('#bulk-wa').onclick = () => { let s = selected(); if (!s.length) s = T('students').filter(x => x.status === tab); waCompose('parent', s); };
  $('#bulk-msg').onclick = () => { let s = selected(); if (!s.length) s = T('students').filter(x => x.status === tab && (!S.me || S.me.role !== 'teacher' || my.includes(x.classId))); waCompose('custom', s); };
  const ad = $('#add-stu'); if (ad) ad.onclick = () => studentForm();
  const im = $('#imp-stu'); if (im) im.onclick = importStudentsDialog;
  const ex = $('#exp-stu'); if (ex) ex.onclick = () => { REP.type = 'students'; REP.cls = '*'; location.hash = '#/reports'; }; // كشف منسق للطباعة والتصدير
}
function importStudentsDialog() {
  const m = modal({ title: '📥 استيراد الطلاب من Excel', body: `
    <p class="small muted">يقبل ملف «كشف بيانات الطلاب» (ردود نموذج التسجيل) كما هو، أو أي ملف فيه عمود «الإسم». يتعرف التطبيق على الأعمدة تلقائياً.</p>
    <input type="file" class="inp" id="xf" accept=".xlsx,.xls,.csv">
    <div class="grid g2" style="margin-top:10px"><div class="field"><label>حالة الطلاب المستوردين</label><select class="inp" id="xst"><option value="active">نشط مباشرة</option><option value="pending">بانتظار التفعيل</option></select></div>
    <div class="field"><label>إلحاقهم بفصل</label><select class="inp" id="xcls">${classOptions('')}</select></div></div>
    <div id="xprev"></div>`, foot: '<button class="btn" data-ok disabled>استيراد</button>' });
  let rows = [];
  $('#xf', m.el).onchange = async e => {
    await loadXLSX(); const f = e.target.files[0]; if (!f) return;
    const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true });
    rows = [];
    wb.SheetNames.forEach(sn => {
      const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' });
      let hi = aoa.findIndex(r => r.some(c => /اسم الطالب|الإسم|الاسم/.test(String(c))));
      if (hi < 0) return;
      const H = aoa[hi].map(h => String(h).trim());
      const col = re => H.findIndex(h => re.test(h));
      const map = { name: col(/اسم الطالب|^الإسم|^الاسم/), idNumber: col(/السجل|الاقامة|الإقامة/), nationality: col(/الجنسية/), birthDate: col(/تاريخ الميلاد/), guardianName: col(/اسم ولي/), guardianId: col(/هوية ولي/), guardianPhone: col(/جوال ولي|جوال الأب|الجوال/), phone2: col(/جوال آخر|جوال اخر/), relation: col(/صلة/), work: col(/جهة العمل/), background: col(/خلفية/), health: col(/أمراض|امراض|حساسية/), className: col(/الفصل|الحلقة/), teacher: col(/اسم المعلم|^المعلم/) };
      for (let i = hi + 1; i < aoa.length; i++) {
        const r = aoa[i]; const o = {};
        for (const k in map) if (map[k] >= 0) { let val = r[map[k]]; if (val instanceof Date) val = toISO(val); o[k] = String(val == null ? '' : val).trim(); }
        if (!o.name || /^\d+$/.test(o.name)) continue;
        if (rows.some(x => Q.norm(x.name) === Q.norm(o.name))) continue;
        rows.push(o);
      }
    });
    const exist = rows.filter(o => T('students').some(s => Q.norm(s.name) === Q.norm(o.name) || (o.idNumber && s.idNumber === o.idNumber)));
    $('#xprev', m.el).innerHTML = `<div class="card"><b>${rows.length}</b> طالب في الملف${exist.length ? ` — <span class="chip gold">${exist.length} موجود مسبقاً سيتم تحديثه</span>` : ''}<div class="small muted" style="margin-top:6px;max-height:160px;overflow:auto">${rows.slice(0, 80).map(r => esc(r.name)).join('، ')}</div></div>`;
    $('[data-ok]', m.el).disabled = !rows.length;
  };
  $('[data-ok]', m.el).onclick = () => {
    const stt = $('#xst', m.el).value; const cid = $('#xcls', m.el).value; let n = 0;
    rows.forEach(o => {
      let cls = cid; if (!cls && o.className) { const c = T('classes').find(c => Q.norm(c.name) === Q.norm(o.className)); if (c) cls = c.id; }
      delete o.className;
      if (!cls && o.teacher) { let u = T('users').find(x => Q.norm(x.name) === Q.norm(o.teacher)); if (!u) u = save('users', { id: uid('u'), name: o.teacher, role: 'teacher', active: true, username: '' }); let c = T('classes').find(c => c.teacherId === u.id); if (!c) c = save('classes', { id: uid('c'), name: 'حلقة الأستاذ ' + o.teacher, teacherId: u.id, track: 'mixed', subjects: ['quran', 'noor', 'zad'] }); cls = c.id; }
      delete o.teacher;
      const ex = T('students').find(s => Q.norm(s.name) === Q.norm(o.name) || (o.idNumber && s.idNumber === o.idNumber));
      const obj = Object.assign(ex || { id: uid('s'), createdAt: Date.now(), source: 'excel', status: stt, parentToken: token20(), direction: S.settings.directionDefault }, Object.fromEntries(Object.entries(o).filter(([k, v]) => v)));
      if (cls) obj.classId = cls; save('students', obj); n++;
    });
    m.close(); toast('✔️ تم استيراد ' + n + ' طالب'); render();
  };
}

/* ===================== رابط التسجيل والدعوات ===================== */
function viewRegister(v) {
  const st = S.settings; const link = regLink();
  const inv = T('invites').slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const regPhones = new Set(T('students').map(s => normPhone(s.guardianPhone)));
  v.innerHTML = `
    <div class="page-head"><h2>📨 رابط التسجيل لأولياء الأمور</h2></div>
    ${isLocal() ? '<div class="card" style="background:#fff8e1"><b>⚠️ تنبيه:</b> التطبيق في الوضع المحلي، ولن تصل بيانات من يسجل بالرابط إلى جهازك. <a href="#/settings/server">اربطه بالخادم أولاً</a> ثم أرسل الرابط.</div>' : ''}
    <div class="grid g2">
      <div class="card"><h3>🔗 رابط نموذج التسجيل</h3>
        <p class="small muted">نموذج التسجيل مبني على أعمدة «كشف بيانات الطلاب»: الاسم رباعياً، السجل المدني، الجنسية، تاريخ الميلاد (والعمر يُحسب تلقائياً)، بيانات ولي الأمر وجوالاته، صلة القرابة، جهة العمل، الخلفية السابقة، الحالة الصحية.</p>
        <div class="row"><input class="inp grow" value="${esc(link)}" readonly dir="ltr" style="font-size:14px"><button class="btn sm" id="cp">📋 نسخ</button><a class="btn sm light" target="_blank" href="${esc(link)}">👁️ معاينة</a></div>
        <div class="toggle-row"><span>استقبال التسجيلات <span class="small muted">(إغلاقه يوقف النموذج)</span></span><label class="switch"><input type="checkbox" id="regopen" ${st.regClosed ? '' : 'checked'}><span></span></label></div>
        <div class="row" style="margin-top:10px"><button class="btn gold" id="poster">🖨️ طباعة ملصق بالباركود QR</button></div>
      </div>
      <div class="card"><h3>✉️ نص رسالة الدعوة</h3><textarea class="inp" id="tpl" rows="6">${esc(st.waInvite)}</textarea><div class="small muted">المتغيرات: {link} الرابط، {complex} اسم المجمع، {program} اسم البرنامج، {name} اسم المستلم</div><button class="btn sm light" id="savetpl" style="margin-top:6px">💾 حفظ النص</button></div>
    </div>
    <div class="card"><h3>📱 أرقام أولياء الأمور</h3>
      <div class="grid g2">
        <div><textarea class="inp" id="nums" rows="5" placeholder="الصق الأرقام هنا — رقم في كل سطر، ويمكن كتابة الاسم قبله:&#10;0551234567&#10;أبو خالد 0559876543"></textarea>
        <div class="row" style="margin-top:6px"><button class="btn" id="addnums">➕ إضافة للقائمة</button><button class="btn light" id="impnums">📥 من ملف Excel</button></div></div>
        <div class="card" style="background:#f3faf8;margin:0"><b>كيف يعمل الإرسال؟</b><ol class="small" style="margin:6px 0;padding-inline-start:18px;line-height:1.9">
          <li>أضف الأرقام (لصقاً أو من Excel).</li><li>اضغط «▶️ إرسال التالي» — يفتح الواتساب برسالة جاهزة، اضغط إرسال ثم عد للتطبيق للرقم التالي.</li>
          <li>للإرسال الآلي الكامل دون تدخل: فعّل «مزود الواتساب» من الإعدادات.</li><li>من يسجل يظهر في «الطلاب ← بانتظار التفعيل»، وتظهر علامة ✓ سجّل بجانب رقمه هنا.</li></ol></div>
      </div>
      <div class="row" style="margin:12px 0 6px"><b>القائمة (${inv.length})</b><span class="chip green">أُرسل ${inv.filter(i => i.sentAt).length}</span><span class="chip blue">سجّل ${inv.filter(i => regPhones.has(normPhone(i.phone))).length}</span><span style="flex:1"></span>
        <button class="btn wa sm" id="sendall">▶️ إرسال للجميع</button><button class="btn ghost sm" id="clearinv">🗑️ مسح القائمة</button></div>
      <div class="wa-q">${inv.length ? inv.map(i => `<div class="it ${i.sentAt ? 'sent' : ''}"><span style="flex:1">${esc(i.name || '—')}</span><span dir="ltr" class="small">${esc(i.phone)}</span>${regPhones.has(normPhone(i.phone)) ? '<span class="chip blue">✓ سجّل</span>' : ''}${i.sentAt ? '<span class="chip green">أُرسل</span>' : ''}<a class="btn sm wa" target="_blank" data-inv="${i.id}" href="${waLink(i.phone, fillTpl(st.waInvite, { link, name: i.name || '' }))}">${i.sentAt ? 'إعادة' : 'إرسال'}</a><button class="btn sm ghost" data-delinv="${i.id}">✕</button></div>`).join('') : '<div class="empty small">لم تُضف أرقام بعد</div>'}</div>
    </div>`;
  $('#cp').onclick = () => copyText(link);
  $('#regopen').onchange = e => { saveSettings({ regClosed: !e.target.checked }); toast(e.target.checked ? 'التسجيل مفتوح' : 'التسجيل مغلق'); };
  $('#savetpl').onclick = () => { saveSettings({ waInvite: $('#tpl').value }); toast('✔️ حُفظ النص'); };
  const addLines = lines => { let n = 0; lines.forEach(l => { const m = String(l).match(/(\+?\d[\d\s-]{7,})/); if (!m) return; const phone = normPhone(m[1]); if (phone.length < 9 || T('invites').some(i => normPhone(i.phone) === phone)) return; const name = String(l).replace(m[1], '').replace(/[,،:-]/g, ' ').trim(); save('invites', { id: uid('i'), phone, name, createdAt: Date.now() }); n++; }); toast('✔️ أُضيف ' + n + ' رقم'); render(); };
  $('#addnums').onclick = () => addLines($('#nums').value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).split(/\n/));
  $('#impnums').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xls,.csv'; i.onchange = async () => { await loadXLSX(); const wb = XLSX.read(await i.files[0].arrayBuffer()); const lines = []; wb.SheetNames.forEach(sn => XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '' }).forEach(r => { const ph = r.find(c => /^\+?\d[\d\s-]{7,}$/.test(String(c).trim()) && /^(\+?966|05|5|00966)/.test(String(c).trim())); if (ph) { const nm = r.find(c => /[؀-ۿ]{3,}/.test(String(c))); lines.push((nm || '') + ' ' + ph); } })); addLines(lines); }; i.click(); };
  v.querySelector('.wa-q').onclick = async e => { const a = e.target.closest('[data-inv]'); if (a) { const i = byId('invites', a.dataset.inv); i.sentAt = Date.now(); save('invites', i); setTimeout(render, 400); } const d = e.target.closest('[data-delinv]'); if (d) { remove('invites', d.dataset.delinv); render(); } };
  $('#sendall').onclick = () => waQueueDialog(T('invites').filter(i => !i.sentAt).map(i => ({ name: i.name, phone: i.phone, text: fillTpl(S.settings.waInvite, { link, name: i.name || '' }), onSent: () => { i.sentAt = Date.now(); save('invites', i); } })), 'إرسال رابط التسجيل');
  $('#clearinv').onclick = async () => { if (await confirmBox('مسح كل الأرقام من القائمة؟')) { T('invites').slice().forEach(i => remove('invites', i.id)); render(); } };
  $('#poster').onclick = async () => {
    await loadQR();
    const w = window.open('', '_blank');
    w.document.write(`<html dir="rtl"><head><title>ملصق التسجيل</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;800&display=swap" rel="stylesheet"><style>body{font-family:Tajawal;text-align:center;padding:30px;color:#0f5c55}.lg{display:flex;justify-content:space-between}.lg img{height:110px}h1{font-size:46px;margin:20px 0 6px}h2{color:#c9a227;margin:0 0 20px}#qr{display:inline-block;padding:16px;border:6px solid #c9a227;border-radius:20px}p{font-size:23px;color:#333}</style></head><body><div class="lg"><img src="${new URL(logoR(), location.href)}"><img src="${new URL(logoL(), location.href)}"></div><h1>سجّل ابنك الآن</h1><h2>${esc(st.programName)} — ${esc(st.complexName)}</h2><div id="qr"></div><p>امسح الرمز بكاميرا الجوال لفتح نموذج التسجيل</p><p style="font-size:15px;direction:ltr">${esc(link)}</p></body></html>`);
    w.document.close();
    const s = w.document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js'; s.onload = () => { new w.QRCode(w.document.getElementById('qr'), { text: link, width: 280, height: 280, colorDark: '#0f5c55' }); setTimeout(() => w.print(), 700); }; w.document.body.appendChild(s);
  };
}

/* ===================== الفصول والمعلمون ===================== */
const TRACKS = { quran: 'قرآن', noor: 'نورانية', mixed: 'قرآن ونورانية' };
function viewClasses(v, sub) {
  const tab = sub === 'teachers' ? 'teachers' : 'classes';
  v.innerHTML = `<div class="page-head"><h2>🏫 الفصول والمعلمون</h2><span class="sp"></span><button class="btn" id="addbtn">${tab === 'teachers' ? '➕ معلم / مستخدم' : '➕ فصل'}</button></div>
    <div class="tabs"><button class="${tab === 'classes' ? 'on' : ''}" data-t="classes">الفصول (${T('classes').length})</button><button class="${tab === 'teachers' ? 'on' : ''}" data-t="teachers">المعلمون والمستخدمون (${T('users').length})</button></div><div id="cl"></div>`;
  $$('.tabs button', v).forEach(b => b.onclick = () => location.hash = '#/classes/' + b.dataset.t);
  const box = $('#cl');
  if (tab === 'classes') {
    $('#addbtn').onclick = () => classForm();
    const cls = T('classes').slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const noCls = activeStudents().filter(s => !s.classId).length;
    box.innerHTML = (noCls ? `<div class="card" style="background:#fff8e1">⚠️ يوجد <b>${noCls}</b> طالب نشط بدون فصل. افتح الفصل واضغط «👦 الطلاب» لإضافتهم.</div>` : '') + (cls.length ? `<div class="grid g3">${cls.map(c => { const t = teacherOf(c); const n = studentsOfClass(c.id).length; return `<div class="card"><h3><span class="avatar" style="width:36px;height:36px;font-size:16px;background:${colorOf(c.name)}">${initials(c.name)}</span>${esc(c.name)}</h3>
      <div class="small">👨‍🏫 ${t ? esc(t.name) : '<span class="muted">لم يُحدد معلم</span>'}</div><div class="row small" style="margin:8px 0"><span class="chip">${TRACKS[c.track] || 'قرآن'}</span><span class="chip gold">${n} طالب</span>${(c.subjects || ['quran', 'noor', 'zad']).map(x => `<span class="chip gray">${{ quran: 'القرآن', noor: 'النورانية', zad: 'زاد الطفل' }[x] || (curById(x) ? curById(x).icon + ' ' + curById(x).name : '')}</span>`).join('')}</div>
      <div class="row"><button class="btn sm light" data-stu="${c.id}">👦 الطلاب</button><button class="btn sm light" data-edit="${c.id}">✏️ تعديل</button><a class="btn sm" href="#/daily/${c.id}">📖 المتابعة</a></div></div>`; }).join('')}</div>` : '<div class="card empty"><span class="e">🏫</span>أنشئ أول فصل واكتب اسمه واختر معلمه</div>');
    box.onclick = e => { const s = e.target.closest('[data-stu]'); if (s) classStudentsDialog(byId('classes', s.dataset.stu)); const ed = e.target.closest('[data-edit]'); if (ed) classForm(byId('classes', ed.dataset.edit)); };
  } else {
    $('#addbtn').onclick = () => userForm();
    const us = T('users').slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const loginLink = appBase() + (S.server && S.server !== window.DEFAULT_SERVER ? '?s=' + encodeURIComponent(S.server) : '');
    box.innerHTML = `${S.server ? `<div class="card"><b>🔑 دخول المعلمين:</b> أسهل طريقة: زر <b>«💬 رابط الدخول»</b> بجانب كل معلم — يرسل له رابطاً شخصياً يدخل به مباشرة بلمسة دون اسم مستخدم أو كلمة مرور. أو أرسل هذا الرابط العام مع اسم المستخدم وكلمة المرور:<div class="row" style="margin-top:6px"><input class="inp grow" readonly dir="ltr" value="${esc(loginLink)}" style="font-size:14px"><button class="btn sm" id="cpl">📋 نسخ</button></div></div>` : '<div class="card" style="background:#fff8e1">في الوضع المحلي تُستخدم أسماء المعلمين للفصول والتقارير فقط. بعد الربط بالخادم يدخل كل معلم بحسابه ويرى فصوله فقط.</div>'}
      <div class="card" style="padding:4px 8px">${us.length ? us.map(u => `<div class="list-item"><div class="avatar" style="background:${colorOf(u.name)}">${initials(u.name)}</div><div style="flex:1"><b>${esc(u.name)}</b><div class="small muted">${{ admin: '👑 مدير', supervisor: '🧭 مشرف', teacher: '👨‍🏫 معلم' }[u.role] || ''} · ${esc(u.username || '')} ${u.phone ? '· <span dir="ltr">' + esc(u.phone) + '</span>' : ''} ${u.active === false ? '<span class="chip red">موقوف</span>' : ''}</div>
      <div class="row small">${T('classes').filter(c => c.teacherId === u.id).map(c => `<span class="chip">${esc(c.name)}</span>`).join('')}</div></div>
      ${S.server && (u.role !== 'admin' || isAdmin()) ? `${u.phone ? `<button class="btn sm wa" data-wal="${u.id}" title="إرسال رابط الدخول المباشر بالواتساب">💬 رابط الدخول</button>` : ''}<button class="btn sm light" data-kcopy="${u.id}" title="نسخ رابط الدخول المباشر">🔗</button>` : ''}<button class="btn sm light" data-u="${u.id}">✏️</button></div>`).join('') : '<div class="empty"><span class="e">👨‍🏫</span>أضف المعلمين ليتم ربطهم بالفصول</div>'}</div>`;
    const cpl = $('#cpl'); if (cpl) cpl.onclick = () => copyText(loginLink);
    box.onclick = async e => {
      const b = e.target.closest('[data-u]'); if (b) return userForm(byId('users', b.dataset.u));
      const w = e.target.closest('[data-wal]'), kc = e.target.closest('[data-kcopy]'); if (!w && !kc) return;
      const u = byId('users', (w || kc).dataset.wal || (w || kc).dataset.kcopy);
      const win = w ? window.open('', '_blank') : null; // يُفتح فوراً حتى لا يمنعه الجوال
      try {
        const link = await directLink(u);
        if (kc) return copyText(link);
        const msg = 'السلام عليكم أستاذ ' + u.name + '\nهذا رابط دخولك المباشر إلى منصة متابعة الحلقات الصباحية (خاص بك فلا تشاركه):\n' + link + '\n\nاضغطه مرة واحدة فتدخل مباشرة، ثم اختر «📲 تثبيت التطبيق» ليبقى على شاشة جوالك.';
        if (win) win.location.href = waLink(u.phone, msg); else window.open(waLink(u.phone, msg), '_blank');
      } catch (er) { if (win) win.close(); toast('⚠️ ' + er.message); }
    };
  }
}
/* رابط الدخول المباشر للمعلم: يدخل بلمسة دون كتابة اسم المستخدم وكلمة المرور */
async function directLink(u, renew) {
  toast('⏳ جاري تجهيز الرابط…', 2000);
  const r = await api('makeKey', { id: u.id, renew: !!renew }); if (!r.ok) throw new Error(r.error || 'تعذر إنشاء الرابط');
  return appBase() + '?k=' + r.key + serverParam().replace('&', '&');
}
function classForm(c) {
  c = c || { subjects: ['quran', 'noor', 'zad'].concat(curricula().map(x => x.id)), track: 'mixed' };
  const teachers = T('users').filter(u => u.role !== 'admin' || true);
  const m = modal({ title: c.id ? 'تعديل الفصل' : 'فصل جديد', body: `
    <div class="field"><label class="req">اسم الفصل / الحلقة</label><input class="inp" id="cn" value="${esc(c.name || '')}" placeholder="مثال: فصل الصديق — براعم ١"></div>
    <div class="field"><label>المعلم</label><div class="row"><select class="inp grow" id="ct"><option value="">— اختر —</option>${teachers.map(u => `<option value="${u.id}" ${c.teacherId === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select><button class="btn sm light" id="newt">➕ معلم جديد</button></div></div>
    <div class="field"><label>المسار</label><select class="inp" id="ctr">${Object.entries(TRACKS).map(([k, t]) => `<option value="${k}" ${c.track === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label>المواد التي تُتابَع في هذا الفصل</label><div class="row">${[['quran', '📖 القرآن (حفظ ومراجعة)'], ['noor', '🔤 القاعدة النورانية'], ['zad', '🌸 زاد الطفل المسلم']].concat(curricula().map(c => [c.id, c.icon + ' ' + c.name])).map(([k, t]) => `<label class="chip" style="padding:7px 12px"><input type="checkbox" class="csub" value="${k}" ${(c.subjects || []).includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div></div>
    <div class="field"><label>وقت الحلقة (اختياري)</label><input class="inp" id="ctime" value="${esc(c.time || '')}" placeholder="مثال: ٤:٠٠ – ٦:٠٠ عصراً"></div>`,
    foot: `<button class="btn" data-ok>💾 حفظ</button>${c.id ? '<button class="btn red" data-del>🗑️ حذف</button>' : ''}` });
  $('#newt', m.el).onclick = () => { const n = prompt('اسم المعلم'); if (!n) return; const u = save('users', { id: uid('u'), name: n.trim(), role: 'teacher', active: true, username: '' }); $('#ct', m.el).insertAdjacentHTML('beforeend', `<option value="${u.id}" selected>${esc(u.name)}</option>`); toast('أُضيف المعلم — أكمل بياناته من تبويب المعلمين'); };
  $('[data-ok]', m.el).onclick = () => {
    const name = $('#cn', m.el).value.trim(); if (!name) return toast('اكتب اسم الفصل');
    Object.assign(c, { name, teacherId: $('#ct', m.el).value, track: $('#ctr', m.el).value, time: $('#ctime', m.el).value, subjects: $$('.csub:checked', m.el).map(x => x.value) });
    if (!c.id) c.id = uid('c'); save('classes', c); m.close(); render(); if (!studentsOfClass(c.id).length && activeStudents().some(s => !s.classId)) classStudentsDialog(c);
  };
  const d = $('[data-del]', m.el); if (d) d.onclick = async () => { if (await confirmBox('حذف الفصل؟ (لن يُحذف الطلاب ولا سجلاتهم)')) { activeStudents().filter(s => s.classId === c.id).forEach(s => { s.classId = ''; save('students', s); }); remove('classes', c.id); m.close(); render(); } };
}
function classStudentsDialog(c) {
  const list = activeStudents().slice().sort((a, b) => (a.classId === c.id ? -1 : 0) - (b.classId === c.id ? -1 : 0) || a.name.localeCompare(b.name, 'ar'));
  const m = modal({ title: '👦 طلاب ' + esc(c.name), body: `<div class="search" style="margin-bottom:8px"><input class="inp" id="cq" placeholder="بحث"></div><div id="cs">${list.map(s => `<label class="list-item" data-n="${esc(Q.norm(s.name))}"><input type="checkbox" value="${s.id}" ${s.classId === c.id ? 'checked' : ''} style="width:20px;height:20px"><b style="flex:1">${esc(s.name)}</b>${s.classId && s.classId !== c.id ? `<span class="chip gray">${esc((classOf(s) || {}).name || '')}</span>` : ''}</label>`).join('') || '<div class="empty">لا يوجد طلاب نشطون — فعّل الطلاب أولاً</div>'}</div>`, foot: '<button class="btn" data-ok>💾 حفظ</button><span class="muted small" style="align-self:center" id="ccount"></span>' });
  const cnt = () => $('#ccount', m.el).textContent = $$('#cs input:checked', m.el).length + ' طالب';
  cnt(); $('#cs', m.el).onchange = cnt;
  $('#cq', m.el).oninput = e => { const q = Q.norm(e.target.value); $$('#cs .list-item', m.el).forEach(l => l.style.display = l.dataset.n.includes(q) ? '' : 'none'); };
  $('[data-ok]', m.el).onclick = () => { $$('#cs input', m.el).forEach(i => { const s = byId('students', i.value); if (i.checked && s.classId !== c.id) { s.classId = c.id; save('students', s); } else if (!i.checked && s.classId === c.id) { s.classId = ''; save('students', s); } }); m.close(); render(); };
}
function userForm(u) {
  u = u || { role: 'teacher', active: true };
  const m = modal({ title: u.id ? 'تعديل المستخدم' : 'معلم / مستخدم جديد', body: `<div class="grid g2">
    <div class="field"><label class="req">الاسم</label><input class="inp" id="un" value="${esc(u.name || '')}"></div>
    <div class="field"><label>الجوال (واتساب)</label><input class="inp" id="up" dir="ltr" value="${esc(u.phone || '')}"></div>
    <div class="field"><label>الصلاحية</label><select class="inp" id="ur"><option value="teacher" ${u.role === 'teacher' ? 'selected' : ''}>معلم (يرى فصوله فقط)</option><option value="supervisor" ${u.role === 'supervisor' ? 'selected' : ''}>مشرف (يرى الجميع والتقارير)</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>مدير (كل الصلاحيات)</option><option value="staff" ${u.role === 'staff' ? 'selected' : ''}>موظف (البوابة فقط — لا يدخل الحلقات)</option></select></div>
    <div class="field"><label>إرسال الواتساب لأولياء الأمور</label><select class="inp" id="uwm"><option value="" ${!u.waMode ? 'selected' : ''}>حسب الإعداد العام</option><option value="own" ${u.waMode === 'own' ? 'selected' : ''}>من واتساب المعلم نفسه</option><option value="center" ${u.waMode === 'center' ? 'selected' : ''}>عبر واتساب الإدارة (صندوق الرسائل)</option></select></div>
    <div class="field"><label>اسم المستخدم للدخول</label><input class="inp" id="uu" dir="ltr" value="${esc(u.username || '')}"></div>
    <div class="field"><label>${u.id ? 'كلمة مرور جديدة (اتركها فارغة لعدم التغيير)' : 'كلمة المرور'}</label><input class="inp" id="upw" dir="ltr" type="text"></div>
    <div class="toggle-row"><span>الحساب مفعّل</span><label class="switch"><input type="checkbox" id="ua" ${u.active !== false ? 'checked' : ''}><span></span></label></div></div>`,
    foot: `<button class="btn" data-ok>💾 حفظ</button>${u.id && S.server ? '<button class="btn light" data-renew title="الرابط القديم يتوقف عن العمل">🔄 تجديد رابط الدخول المباشر</button>' : ''}${u.id && isAdmin() ? '<button class="btn red" data-del>🗑️ حذف</button>' : ''}` });
  const rn = $('[data-renew]', m.el); if (rn) rn.onclick = async () => { if (!(await confirmBox('تجديد رابط الدخول المباشر لـ ' + u.name + '؟ الرابط القديم يتوقف عن العمل، وتحتاج إرسال الجديد له.'))) return; try { const l = await directLink(u, true); copyText(l); toast('✔️ تم التجديد ونُسخ الرابط الجديد'); } catch (e) { toast('⚠️ ' + e.message); } };
  $('[data-ok]', m.el).onclick = () => {
    const name = $('#un', m.el).value.trim(); if (!name) return toast('اكتب الاسم');
    const username = $('#uu', m.el).value.trim(); const pw = $('#upw', m.el).value;
    if (username && T('users').some(x => x.id !== u.id && x.username === username)) return toast('اسم المستخدم مستخدم');
    if (!isLocal() && !u.id && username && !pw) return toast('اكتب كلمة المرور');
    Object.assign(u, { name, phone: $('#up', m.el).value.trim(), role: $('#ur', m.el).value, username, active: $('#ua', m.el).checked, waMode: $('#uwm', m.el).value });
    if (!u.id) u.id = uid('u');
    const row = Object.assign({}, u); if (pw) row.password = pw;
    save('users', row); delete row.password; const i = T('users').findIndex(x => x.id === u.id); T('users')[i] = u; persist();
    m.close(); render();
  };
  const d = $('[data-del]', m.el); if (d) d.onclick = async () => { if (S.me && S.me.id === u.id) return toast('لا يمكنك حذف حسابك'); if (await confirmBox('حذف المستخدم؟')) { remove('users', u.id); m.close(); render(); } };
}

/* ===================== الرسوم ===================== */
/* ——— الرسوم: الأساس − (إعفاء / خصم أخوة / خصم خاص) ——— */
function baseFee(st) { return st.fee !== '' && st.fee != null ? +st.fee : (+S.settings.feeDefault || 0); }
function discAmt(base, d) { if (!d || !+d.value) return 0; return d.mode === 'amount' ? +d.value : base * (+d.value) / 100; }
function discountsOf(st) {
  const base = baseFee(st);
  if (st.feeExempt) return { base, exempt: base, sib: 0, spec: 0, total: base };
  const sib = discAmt(base, st.sibDisc), spec = discAmt(base, st.specDisc);
  const total = Math.min(base, sib + spec);
  return { base, exempt: 0, sib, spec, total };
}
function feeOf(st) { const d = discountsOf(st); return Math.max(0, d.base - d.total); }
function paidOf(st) { return T('payments').filter(p => p.studentId === st.id).reduce((a, p) => a + (+p.amount || 0), 0); }
function discLabel(st) {
  if (st.feeExempt) return `<span class="chip gray">🎓 معفى${st.exemptNote ? ' — ' + esc(st.exemptNote) : ''}</span>`;
  const out = [];
  if (st.sibDisc && +st.sibDisc.value) out.push(`<span class="chip blue">👨‍👦 أخوة ${st.sibDisc.mode === 'amount' ? num(st.sibDisc.value) : st.sibDisc.value + '%'}</span>`);
  if (st.specDisc && +st.specDisc.value) out.push(`<span class="chip gold" title="${esc(st.specDisc.note || '')}">⭐ خاص ${st.specDisc.mode === 'amount' ? num(st.specDisc.value) : st.specDisc.value + '%'}</span>`);
  return out.join(' ');
}
function siblingsOf(st) { const keys = [normPhone(st.guardianPhone), String(st.guardianId || '').trim()].filter(k => k && k.length > 5); return activeStudents().filter(x => x.id !== st.id && ([normPhone(x.guardianPhone), String(x.guardianId || '').trim()].some(k => k && keys.includes(k)))); }
function discountDialog(st, after) {
  const d = discountsOf(st); const cur = S.settings.currency; const sib = st.sibDisc || {}, spec = st.specDisc || {};
  const bros = siblingsOf(st);
  const modeSel = (id, m) => `<select class="inp" id="${id}" style="width:auto"><option value="percent" ${m !== 'amount' ? 'selected' : ''}>٪ نسبة</option><option value="amount" ${m === 'amount' ? 'selected' : ''}>${cur} مبلغ</option></select>`;
  const m = modal({ title: '🏷️ الإعفاء والخصومات — ' + esc(st.name), body: `
    <div class="row" style="margin-bottom:8px"><span>الرسوم الأساسية:</span><input class="inp" type="number" id="db" style="width:120px" value="${d.base}"><span class="muted">${cur}</span></div>
    <div class="card"><div class="toggle-row" style="border:0"><span><b>🎓 معفى من الرسوم</b></span><label class="switch"><input type="checkbox" id="dx" ${st.feeExempt ? 'checked' : ''}><span></span></label></div>
      <input class="inp" id="dxn" placeholder="سبب الإعفاء (اختياري)" value="${esc(st.exemptNote || '')}"></div>
    <div class="card" id="dbox" style="${st.feeExempt ? 'opacity:.4;pointer-events:none' : ''}">
      <h3>👨‍👦 خصم الأخوة</h3>
      ${bros.length ? `<div class="small" style="margin-bottom:6px">إخوته المسجلون (بنفس جوال/هوية ولي الأمر): ${bros.map(b => `<span class="chip">${esc(b.name)}</span>`).join(' ')}</div>` : '<div class="small muted" style="margin-bottom:6px">لم يُعثر على إخوة مسجلين بنفس جوال أو هوية ولي الأمر.</div>'}
      <div class="row"><input class="inp" type="number" id="ds" style="width:120px" value="${sib.value || ''}" placeholder="${S.settings.sibDefault || 0}">${modeSel('dsm', sib.mode)}${S.settings.sibDefault ? `<button class="btn sm ghost" id="dsd">النسبة الافتراضية ${S.settings.sibDefault}%</button>` : ''}</div>
      <h3 style="margin-top:14px">⭐ خصم خاص</h3>
      <div class="row"><input class="inp" type="number" id="dp" style="width:120px" value="${spec.value || ''}">${modeSel('dpm', spec.mode)}<input class="inp grow" id="dpn" placeholder="السبب (مثال: ابن معلم، ظروف خاصة…)" value="${esc(spec.note || '')}"></div>
    </div>
    <div class="kpis" id="dk"></div>`, foot: '<button class="btn" data-ok>💾 حفظ</button>' });
  const read = () => ({ fee: +$('#db', m.el).value, feeExempt: $('#dx', m.el).checked, exemptNote: $('#dxn', m.el).value.trim(), sibDisc: { value: +$('#ds', m.el).value || 0, mode: $('#dsm', m.el).value }, specDisc: { value: +$('#dp', m.el).value || 0, mode: $('#dpm', m.el).value, note: $('#dpn', m.el).value.trim() } });
  const calc = () => { const t = Object.assign({}, st, read()); const dd = discountsOf(t); $('#dbox', m.el).style.cssText = t.feeExempt ? 'opacity:.4;pointer-events:none' : ''; $('#dk', m.el).innerHTML = `<div class="kpi"><div class="v">${num(dd.base)}</div><div class="t">الأساسية</div></div><div class="kpi"><div class="v" style="color:var(--blue)">${num(dd.total)}</div><div class="t">إجمالي الخصم</div></div><div class="kpi"><div class="v" style="color:var(--teal)">${num(Math.max(0, dd.base - dd.total))}</div><div class="t">الصافي المستحق</div></div><div class="kpi"><div class="v" style="color:var(--green)">${num(paidOf(st))}</div><div class="t">المسدد</div></div>`; };
  calc(); m.body.addEventListener('input', calc); m.body.addEventListener('change', calc);
  const sd = $('#dsd', m.el); if (sd) sd.onclick = () => { $('#ds', m.el).value = S.settings.sibDefault; $('#dsm', m.el).value = 'percent'; calc(); };
  $('[data-ok]', m.el).onclick = () => { Object.assign(st, read()); save('students', st); m.close(); toast('✔️ حُفظ'); after && after(); };
}
function feesSettingsDialog() {
  const cur = S.settings.currency;
  const m = modal({ title: '⚙️ إعدادات الرسوم', body: `<div class="grid g2"><div class="field"><label>الرسوم الافتراضية لكل طالب (${cur})</label><input class="inp" type="number" id="fd" value="${S.settings.feeDefault || 0}"></div>
    <div class="field"><label>نسبة خصم الأخوة الافتراضية (%)</label><input class="inp" type="number" id="fsd" value="${S.settings.sibDefault || ''}" placeholder="مثال: 10"></div></div>
    <div class="card" style="background:#f3faf8"><b>👨‍👦 تطبيق خصم الأخوة تلقائياً</b><p class="small">يبحث عن الطلاب المسجلين بنفس جوال أو هوية ولي الأمر، ويطبق النسبة على كل أخ بعد الأول (الأكبر سناً يدفع كامل الرسوم). لا يغيّر من عليه خصم أخوة مسبقاً.</p><button class="btn sm gold" id="fauto">تطبيق الآن</button> <span class="small" id="fres"></span></div>`, foot: '<button class="btn" data-ok>💾 حفظ</button>' });
  $('#fauto', m.el).onclick = () => {
    const pct = +$('#fsd', m.el).value; if (!pct) return toast('اكتب نسبة خصم الأخوة أولاً');
    saveSettings({ sibDefault: pct });
    const seen = new Set(); let n = 0;
    activeStudents().forEach(st => { if (seen.has(st.id)) return; const fam = [st].concat(siblingsOf(st)); fam.forEach(x => seen.add(x.id)); if (fam.length < 2) return;
      fam.sort((a, b) => (a.birthDate || '9') < (b.birthDate || '9') ? -1 : 1).slice(1).forEach(x => { if (x.feeExempt || (x.sibDisc && +x.sibDisc.value)) return; x.sibDisc = { value: pct, mode: 'percent' }; save('students', x); n++; }); });
    $('#fres', m.el).textContent = '✔️ طُبق على ' + n + ' طالب';
  };
  $('[data-ok]', m.el).onclick = () => { saveSettings({ feeDefault: +$('#fd', m.el).value || 0, sibDefault: +$('#fsd', m.el).value || 0 }); m.close(); render(); };
}
function viewFees(v, sub) {
  const cur = S.settings.currency;
  const pend = T('receipts').filter(x => x.status === 'pending').length;
  const ftabs = `<div class="tabs"><a href="#/fees" class="${sub !== 'receipts' ? 'on' : ''}" style="text-decoration:none"><button class="${sub !== 'receipts' ? 'on' : ''}">📋 كشف السداد</button></a>${can('receipts') ? `<a href="#/fees/receipts" style="text-decoration:none"><button class="${sub === 'receipts' ? 'on' : ''}">📥 إيصالات أولياء الأمور${pend ? ` <span class="badge" style="position:static;display:inline-block">${pend}</span>` : ''}</button></a>` : ''}</div>`;
  if (sub === 'receipts' && can('receipts')) { v.innerHTML = `<div class="page-head"><h2>📥 إيصالات السداد من أولياء الأمور</h2></div>${ftabs}<div id="rcbox"></div>`; receiptsInbox($('#rcbox')); return; }
  v.innerHTML = `<div class="page-head"><h2>💰 الرسوم والسداد</h2><span class="sp"></span><button class="btn light" id="setfee">⚙️ إعدادات الرسوم (${num(S.settings.feeDefault || 0)} ${cur})</button><button class="btn light" onclick="bankSettingsDialog()">🏦 بيانات الحساب</button></div>${ftabs}
    <div class="grid g4" id="fk"></div>
    <div class="card" style="padding:10px;margin-top:12px"><div class="row"><div class="search grow"><input class="inp" id="fq" placeholder="بحث"></div><select class="inp" id="fc" style="width:auto">${classOptions('', 'كل الفصول')}</select>
      <select class="inp" id="fs" style="width:auto"><option value="">كل الحالات</option><option value="paid">مسدد</option><option value="part">مسدد جزئياً</option><option value="none">غير مسدد</option><option value="free">🎓 معفى</option><option value="disc">🏷️ عليهم خصم</option><option value="sib">👨‍👦 خصم أخوة</option><option value="spec">⭐ خصم خاص</option></select>
      <button class="btn sm wa" id="remind">💬 تذكير غير المسددين</button><label class="chip" style="padding:5px 10px;cursor:pointer"><input type="checkbox" id="frcp" ${showRcpt() ? 'checked' : ''}> 🧾 إظهار الإيصالات</label><button class="btn sm light" id="fprint">🖨️ طباعة</button><button class="btn sm light" id="fexp">📤 تصدير (Excel · Word · PDF)</button></div></div>
    <div class="tbl-wrap"><table class="tbl" id="ft"></table></div>`;
  const rows = () => { const q = Q.norm($('#fq').value), c = $('#fc').value, s = $('#fs').value; return activeStudents().filter(st => (!c || st.classId === c) && (!q || Q.norm(st.name).includes(q))).map(st => { const d = discountsOf(st); const f = Math.max(0, d.base - d.total), p = paidOf(st); return { st, d, f, p, r: Math.max(0, f - p), state: st.feeExempt || f === 0 ? 'free' : p >= f ? 'paid' : p > 0 ? 'part' : 'none' }; })
    .filter(x => !s || (s === 'disc' ? x.d.sib + x.d.spec > 0 : s === 'sib' ? x.d.sib > 0 : s === 'spec' ? x.d.spec > 0 : x.state === s)).sort((a, b) => a.st.name.localeCompare(b.st.name, 'ar')); };
  let draw = () => {
    const all = activeStudents().map(st => { const d = discountsOf(st); return { b: d.base, dsc: d.total, f: Math.max(0, d.base - d.total), p: paidOf(st) }; });
    const sum = k => all.reduce((a, x) => a + x[k], 0); const tf = sum('f'), tp = sum('p');
    $('#fk').innerHTML = `<div class="stat"><span class="i">🧾</span><div class="n">${num(tf, 0)}</div><div class="l">صافي المستحق (${cur})${sum('dsc') ? `<br><small>الأساسي ${num(sum('b'), 0)} − خصومات وإعفاءات ${num(sum('dsc'), 0)}</small>` : ''}</div></div><div class="stat"><span class="i">✅</span><div class="n" style="color:var(--green)">${num(tp, 0)}</div><div class="l">المسدد</div></div><div class="stat"><span class="i">⏳</span><div class="n" style="color:var(--red)">${num(Math.max(0, tf - tp), 0)}</div><div class="l">المتبقي</div></div><div class="stat"><span class="i">📈</span><div class="n">${tf ? Math.round(tp / tf * 100) : 0}%</div><div class="l">نسبة التحصيل</div></div>`;
    const R = rows();
    $('#ft').innerHTML = `<tr><th>م</th><th>الطالب</th><th>الفصل</th><th>الرسوم</th><th>الخصم / الإعفاء</th><th>الصافي</th><th>المسدد</th><th>المتبقي</th><th>الحالة</th><th>الإيصالات</th><th></th></tr>` + R.map((x, i) => `<tr><td>${i + 1}</td><td class="r"><b>${esc(x.st.name)}</b></td><td>${esc((classOf(x.st) || {}).name || '')}</td><td>${num(x.d.base)}</td><td>${x.d.total ? `<b style="color:var(--blue)">${num(x.d.total)}</b><br>` : ''}${discLabel(x.st)}</td><td><b>${num(x.f)}</b></td><td style="color:var(--green);font-weight:700">${num(x.p)}</td><td style="color:${x.r ? 'var(--red)' : ''};font-weight:700">${num(x.r)}${x.p > x.f ? `<br><span class="chip blue" title="مبلغ مدفوع زيادة عن الصافي">زيادة ${num(x.p - x.f)}</span>` : ''}</td><td>${{ paid: '<span class="chip green">مسدد</span>', part: '<span class="chip gold">جزئي</span>', none: '<span class="chip red">غير مسدد</span>', free: '<span class="chip gray">معفى</span>' }[x.state]}</td><td>${showRcpt() ? `<div class="rcp-list">${T('payments').filter(p => p.studentId === x.st.id).sort((a, b) => a.date < b.date ? -1 : 1).map(p => `<div class="rcp-item"><b>${num(p.amount)}</b><small>${fmtDate(p.date, false)}</small>${rcpThumb(p)}</div>`).join('')}</div>` : T('payments').filter(p => p.studentId === x.st.id && (p.receiptUrl || p.receiptFileId)).map(p => p.receiptUrl ? `<a href="${esc(p.receiptUrl)}" target="_blank" title="${num(p.amount)} — ${fmtDate(p.date, false)}" style="text-decoration:none">📎</a>` : `<a href="javascript:void 0" onclick="showReceiptImage({fileId:'${p.receiptFileId}'})" title="${num(p.amount)} — ${fmtDate(p.date, false)}" style="text-decoration:none">🧾</a>`).join(' ')}</td><td style="white-space:nowrap"><button class="btn sm light" data-disc="${x.st.id}" title="الإعفاء والخصومات">🏷️</button> <button class="btn sm" data-pay="${x.st.id}">💰 الدفعات</button><button class="btn sm light" data-rup="${x.st.id}" title="رفع إيصال أرسله ولي الأمر">📤 إيصال</button></td></tr>`).join('');
  };
  const draw0 = draw; draw = () => { draw0(); fillRcpThumbs($('#ft')); };
  draw();
  ['#fq', '#fc', '#fs'].forEach(s => $(s).addEventListener('input', draw));
  $('#frcp').onchange = e => { setShowRcpt(e.target.checked); draw(); };
  const feesDoc = () => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1100px'; box.innerHTML = `<div class="report">${feesReport($('#fc').value, { ids: rows().map(x => x.st.id), rcpt: showRcpt() })}</div>`; document.body.appendChild(box); setTimeout(() => box.remove(), 120000); return box; };
  const feesDocFull = () => { const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1100px'; box.innerHTML = `<div class="report">${feesReport($('#fc').value, { ids: rows().map(x => x.st.id), rcpt: true })}</div>`; document.body.appendChild(box); setTimeout(() => box.remove(), 120000); return box; }; // التصدير: كل البنود متاحة للاختيار دائماً
  $('#fprint').onclick = async () => { const b = feesDoc(); await fillRcpThumbs(b); printEl(b.firstElementChild, true); };
  $('#ft').onclick = e => { const ru = e.target.closest('[data-rup]'); if (ru) return isLocal() ? toast('يحتاج الربط بالخادم') : parentReceiptDialog(byId('students', ru.dataset.rup)); const b = e.target.closest('[data-pay]'); if (b) paymentDialog(byId('students', b.dataset.pay), draw); const d = e.target.closest('[data-disc]'); if (d) discountDialog(byId('students', d.dataset.disc), draw); };
  $('#setfee').onclick = feesSettingsDialog;
  $('#remind').onclick = () => waCompose('fee', rows().filter(x => x.r > 0).map(x => x.st));
  $('#fexp').onclick = () => feesExportStart($('#fc').value, rows().map(x => x.st.id), 'كشف الرسوم والسداد' + ($('#fc').value ? ' — ' + byId('classes', $('#fc').value).name : ''));
}
function fileToDataURL(f) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); }); }
async function uploadReceipt(dataURL, name) {
  if (isLocal()) throw new Error('رفع الإيصالات يحتاج الربط بالخادم');
  const m = String(dataURL).match(/^data:([^;]+);base64,(.*)$/); if (!m) throw new Error('ملف غير صالح');
  const r = await api('upload', { name, mime: m[1], data: m[2] });
  if (!r.ok) throw new Error(r.error || 'تعذر الرفع'); return r.url;
}
async function pickReceiptFile(f) { if (!f) return null; if (f.size > 8e6) { toast('الملف كبير جداً'); return null; } return /^image\//.test(f.type) ? { data: await resizeImage(f, 1600), name: f.name.replace(/\.\w+$/, '') + '.jpg' } : { data: await fileToDataURL(f), name: f.name }; }
function receiptLink(p) { return p.receiptUrl ? `<a class="btn sm light" target="_blank" href="${esc(p.receiptUrl)}" title="${esc(p.receiptName || '')}">📎 الإيصال</a>` : ''; }
function paymentEditDialog(pay, after) {
  const st = byId('students', pay.studentId);
  const m = modal({ title: '✏️ تعديل دفعة — ' + esc(st ? st.name : ''), body: `<div class="grid g2">
    <div class="field"><label>المبلغ (${S.settings.currency})</label><input class="inp" id="ea" type="number" value="${pay.amount}"></div>
    <div class="field"><label>التاريخ</label><input class="inp" id="ed" type="date" value="${pay.date}"></div>
    <div class="field"><label>طريقة السداد</label><select class="inp" id="em">${['نقداً', 'تحويل بنكي', 'شبكة (مدى)', 'أخرى'].map(o => `<option ${pay.method === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
    <div class="field"><label>ملاحظة</label><input class="inp" id="en" value="${esc(pay.note || '')}"></div></div>
    <div class="field"><label>الإيصال (صورة أو PDF)</label><div class="row">${receiptLink(pay) || '<span class="muted small">لا يوجد إيصال مرفق</span>'}<label class="btn sm light">📁 ${pay.receiptUrl ? 'استبدال' : 'إرفاق'}<input type="file" id="ef" accept="image/*,.pdf" hidden></label><span id="efn" class="small muted"></span></div></div>`,
    foot: '<button class="btn" data-ok>💾 حفظ التعديل</button><button class="btn red" data-del>🗑️ حذف الدفعة</button>' });
  let file = null;
  $('#ef', m.el).onchange = async e => { file = await pickReceiptFile(e.target.files[0]); $('#efn', m.el).textContent = file ? '✔️ ' + file.name : ''; };
  $('[data-ok]', m.el).onclick = async () => {
    const amt = +$('#ea', m.el).value; if (!amt) return toast('اكتب المبلغ');
    Object.assign(pay, { amount: amt, date: $('#ed', m.el).value, method: $('#em', m.el).value, note: $('#en', m.el).value });
    if (file) { const b = $('[data-ok]', m.el); b.disabled = true; b.textContent = '⏳ رفع الإيصال…'; try { pay.receiptUrl = await uploadReceipt(file.data, (st ? st.name + ' — ' : '') + file.name); pay.receiptName = file.name; } catch (er) { toast('⚠️ ' + er.message); } b.disabled = false; }
    save('payments', pay); m.close(); toast('✔️ تم التعديل'); after && after();
  };
  $('[data-del]', m.el).onclick = async () => { if (await confirmBox('حذف هذه الدفعة نهائياً؟')) { remove('payments', pay.id); m.close(); after && after(); } };
}
function paymentDialog(st, after) {
  const cur = S.settings.currency;
  const drawBody = () => { const pays = T('payments').filter(p => p.studentId === st.id).sort((a, b) => a.date < b.date ? 1 : -1); const f = feeOf(st), p = paidOf(st); return `
    <div class="kpis"><div class="kpi"><div class="v">${num(f)}</div><div class="t">الرسوم</div></div><div class="kpi"><div class="v" style="color:var(--green)">${num(p)}</div><div class="t">المسدد</div></div><div class="kpi"><div class="v" style="color:var(--red)">${num(Math.max(0, f - p))}</div><div class="t">المتبقي</div></div></div>
    <div class="row"><span class="small muted">الرسوم الأساسية: <b>${num(baseFee(st))}</b>${discountsOf(st).total ? ' — الخصم: <b style="color:var(--blue)">' + num(discountsOf(st).total) + '</b>' : ''}</span> ${discLabel(st)}<button class="btn sm light" id="savefee">🏷️ الرسوم والإعفاء والخصومات</button></div>
    <div class="rep-sec">سجل الدفعات</div>${pays.length ? `<table class="tbl"><tr><th>التاريخ</th><th>المبلغ</th><th>الطريقة</th><th>ملاحظة</th><th>الإيصال</th><th></th></tr>${pays.map(x => `<tr><td>${fmtDate(x.date, false)}</td><td><b>${num(x.amount)}</b></td><td>${esc(x.method || '')}</td><td class="small">${esc(x.note || '')}</td><td>${receiptLink(x) || '<span class="muted small">—</span>'}</td><td style="white-space:nowrap"><button class="btn sm light" data-ep="${x.id}" title="تعديل أو حذف">✏️</button> <button class="btn sm ghost" data-rc="${x.id}" title="سند قبض">🧾</button></td></tr>`).join('')}</table>` : '<div class="empty small">لا توجد دفعات</div>'}
    <div class="card" style="margin-top:10px"><h3>➕ تسجيل دفعة جديدة</h3><div class="grid g2">
      <div class="field"><label>المبلغ (${cur})</label><input class="inp" id="pa" type="number" value="${Math.max(0, f - p) || ''}"></div>
      <div class="field"><label>التاريخ</label><input class="inp" id="pd" type="date" value="${todayISO()}"></div>
      <div class="field"><label>طريقة السداد</label><select class="inp" id="pm"><option>نقداً</option><option>تحويل بنكي</option><option>شبكة (مدى)</option><option>أخرى</option></select></div>
      <div class="field"><label>ملاحظة / رقم السند</label><input class="inp" id="pn"></div></div>
      <div class="row" style="margin-bottom:8px"><label class="btn sm light">📎 إرفاق الإيصال (صورة / PDF)<input type="file" id="pf" accept="image/*,.pdf" hidden></label><span id="pfn" class="small muted"></span></div>
      <button class="btn" id="addpay">💾 تسجيل الدفعة</button></div>`; };
  const m = modal({ title: '💰 رسوم: ' + esc(st.name), body: drawBody(), foot: false, onClose: () => { after ? after() : (location.hash.startsWith('#/fees') && render()); } });
  let file = null;
  const redraw = () => { file = null; m.body.innerHTML = drawBody(); bind(); };
  const bind = () => {
    $('#savefee', m.el).onclick = () => discountDialog(st, redraw);
    $('#pf', m.el).onchange = async e => { file = await pickReceiptFile(e.target.files[0]); $('#pfn', m.el).textContent = file ? '✔️ ' + file.name : ''; };
    $('#addpay', m.el).onclick = async () => {
      const a = +$('#pa', m.el).value; if (!a) return toast('اكتب المبلغ');
      const pay = { id: uid('p'), studentId: st.id, amount: a, date: $('#pd', m.el).value, method: $('#pm', m.el).value, note: $('#pn', m.el).value, receipt: T('payments').length + 1 };
      if (file) { const b = $('#addpay', m.el); b.disabled = true; b.textContent = '⏳ رفع الإيصال…'; try { pay.receiptUrl = await uploadReceipt(file.data, st.name + ' — ' + file.name); pay.receiptName = file.name; } catch (er) { toast('⚠️ ' + er.message); } }
      save('payments', pay); toast('✔️ سُجلت الدفعة'); redraw(); receipt(pay);
    };
    m.body.onclick = e => { const r = e.target.closest('[data-rc]'); if (r) receipt(byId('payments', r.dataset.rc)); const ep = e.target.closest('[data-ep]'); if (ep) paymentEditDialog(byId('payments', ep.dataset.ep), redraw); };
  };
  bind();
}
function receipt(p) {
  const st = byId('students', p.studentId); const s = S.settings; const f = feeOf(st), paid = paidOf(st);
  const m = modal({ title: '🧾 سند قبض', body: `<div class="report" id="rcp">${repHeader('سند قبض رسوم', 'رقم السند: ' + (p.receipt || '') + ' — ' + fmtDate(p.date) + ' — ' + hijri(p.date))}
    <div style="font-size:18.5px;line-height:2.2">استلمنا من ولي أمر الطالب: <b>${esc(st.name)}</b><br>مبلغاً وقدره: <b style="font-size:23px;color:var(--teal)">${num(p.amount)} ${s.currency}</b> — ${esc(p.method || '')}<br>وذلك عن: رسوم ${esc(s.programName)} ${p.note ? '— ' + esc(p.note) : ''}<br>
    <span class="muted">إجمالي الرسوم: ${num(f)} — إجمالي المسدد: ${num(paid)} — المتبقي: ${num(Math.max(0, f - paid))}</span></div>
    <div class="rep-foot"><span>المستلم: ${esc(S.me ? S.me.name : '')}</span><span>الختم</span></div></div>`,
    foot: `<button class="btn" onclick="printEl('#rcp')">🖨️ طباعة</button><a class="btn wa" target="_blank" href="${waLink(st.guardianPhone, 'السلام عليكم ورحمة الله\nتم استلام مبلغ ' + num(p.amount) + ' ' + s.currency + ' رسوم الطالب ' + st.name + ' بتاريخ ' + fmtDate(p.date, false) + '.\nالمتبقي: ' + num(Math.max(0, f - paid)) + ' ' + s.currency + '\nجزاكم الله خيراً — ' + s.complexName)}">💬 إرسال لولي الأمر</a>` });
}
function printEl(sel, land) { const el = typeof sel === 'string' ? $(sel) : sel; const w = window.open('', '_blank'); w.document.write(`<html dir="rtl"><head><title>طباعة</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&family=Amiri+Quran&display=swap" rel="stylesheet"><link rel="stylesheet" href="${new URL('css/style.css', location.href)}"><style>body{background:#fff;padding:10px}${land ? '@page{size:A4 landscape;margin:7mm}' : ''}</style></head><body><div class="report">${el.innerHTML.replace(/src="(?!data:|http)/g, 'src="' + appBase())}</div></body></html>`); w.document.close(); setTimeout(() => w.print(), 900); }

/* ===================== الأوائل والترتيب ===================== */
function viewLeaders(v) {
  const p = JSON.parse(sessionStorage.getItem('ld') || '{"k":"week","by":"total"}');
  const [from, to] = periodRange(p.k, todayISO(), p.f, p.t);
  const classes = myClasses();
  v.innerHTML = `<div class="page-head"><h2>🏆 الأوائل والترتيب</h2><span class="sp"></span><a class="btn gold" href="#/tv">📺 عرض على الشاشة</a></div>
    <div class="card" style="padding:10px"><div class="row">
      <div class="tabs" style="margin:0">${[['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['all', 'منذ البداية'], ['custom', 'من–إلى']].map(([k, t]) => `<button data-k="${k}" class="${p.k === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${p.k === 'custom' ? `<input type="date" class="inp" id="lf" value="${from}" style="width:auto"><input type="date" class="inp" id="lt" value="${to}" style="width:auto">` : ''}
      <select class="inp" id="lby" style="width:auto"><option value="total" ${p.by === 'total' ? 'selected' : ''}>حسب الأوجه (حفظ+مراجعة)</option><option value="points" ${p.by === 'points' ? 'selected' : ''}>حسب النقاط الشاملة</option><option value="hifz" ${p.by === 'hifz' ? 'selected' : ''}>حسب الحفظ فقط</option><option value="noorItems" ${p.by === 'noorItems' ? 'selected' : ''}>حسب النورانية</option><option value="examPct" ${p.by === 'examPct' ? 'selected' : ''}>حسب متوسط الاختبارات</option></select></div>
      <div class="small muted" style="margin-top:6px">النقاط الشاملة = الحفظ×10 + المراجعة×3 + التقديرات + الحضور + النورانية + زاد الطفل + السلوك</div></div>
    ${classes.map(c => { const rk = rankClass(c.id, from, to, p.by); const max = Math.max(1, ...rk.map(x => x.o[p.by])); const u = p.by === 'points' ? 'نقطة' : p.by === 'noorItems' ? 'بند' : p.by === 'examPct' ? '٪' : 'وجه'; return `<div class="card"><h3>${esc(c.name)} <span class="muted small">— ${esc((teacherOf(c) || {}).name || '')}</span></h3>
      ${rk.length >= 1 ? `<div class="podium">${[1, 0, 2].map(i => rk[i] ? `<div class="p p${i + 1}"><div class="nm">${esc(rk[i].s.name.split(' ').slice(0, 2).join(' '))}</div><div class="sc">${num(rk[i].o[p.by])} ${u}</div><div class="blk">${['🥇', '🥈', '🥉'][i]}</div></div>` : '<div class="p"></div>').join('')}</div>` : ''}
      ${rk.map(x => `<div class="rank-row"><div class="r">${x.rank}</div><div style="flex:1"><b>${esc(x.s.name)}</b><div class="small muted">حفظ ${num(x.o.hifz)} · مراجعة ${num(x.o.reviewAll)} · حضور ${x.o.p + x.o.l}/${x.o.days} · ${x.o.points} نقطة · ${levelOf(x.o)}</div><div class="bar"><i style="width:${x.o[p.by] / max * 100}%"></i></div></div></div>`).join('') || '<div class="empty small">لا يوجد طلاب</div>'}</div>`; }).join('') || '<div class="card empty">لا توجد فصول</div>'}`;
  const setP = o => { sessionStorage.setItem('ld', JSON.stringify(Object.assign(p, o))); render(); };
  $$('.tabs button', v).forEach(b => b.onclick = () => setP({ k: b.dataset.k }));
  $('#lby').onchange = e => setP({ by: e.target.value });
  if ($('#lf')) { $('#lf').onchange = e => setP({ f: e.target.value, t: $('#lt').value }); $('#lt').onchange = e => setP({ f: $('#lf').value, t: e.target.value }); }
}
function viewTV(root) {
  const p = JSON.parse(sessionStorage.getItem('ld') || '{"k":"week","by":"total"}');
  const [from, to] = periodRange(p.k, todayISO(), p.f, p.t);
  const classes = myClasses().filter(c => studentsOfClass(c.id).length);
  const st = S.settings; let i = 0;
  const slides = classes.map(c => ({ c, rk: rankClass(c.id, from, to, p.by).slice(0, 3) }));
  const lbl = { day: 'أوائل اليوم', week: 'أوائل الأسبوع', month: 'أوائل الشهر', all: 'الأوائل', custom: 'الأوائل' }[p.k];
  const u = p.by === 'points' ? 'نقطة' : 'وجه';
  root.innerHTML = `<div class="tv"><button class="btn sm light close" onclick="history.back()">✕</button><div class="hd"><img src="${logoR()}"><h1>🏆 ${lbl}<small>${esc(st.programName)} — ${esc(st.complexName)}</small></h1><img src="${logoL()}"></div><div class="body" id="tvb"></div><div class="dots">${slides.map((_, j) => `<i data-j="${j}"></i>`).join('')}</div></div>`;
  const show = () => {
    if (!slides.length) { $('#tvb').innerHTML = '<div class="cls">لا توجد بيانات بعد</div>'; return; }
    const s = slides[i % slides.length];
    $('#tvb').innerHTML = `<div class="cls">${esc(s.c.name)} — ${esc((teacherOf(s.c) || {}).name || '')}</div><div class="podium">${[1, 0, 2].map(k => s.rk[k] ? `<div class="p p${k + 1}"><div class="nm">${esc(s.rk[k].s.name.split(' ').slice(0, 3).join(' '))}</div><div class="sc">${num(s.rk[k].o[p.by])} ${u}</div><div class="blk">${['🥇', '🥈', '🥉'][k]}</div></div>` : '<div class="p"></div>').join('')}</div>`;
    $$('.tv .dots i').forEach((d, j) => d.classList.toggle('on', j === i % slides.length));
    i++;
  };
  show(); clearInterval(window._tvT); window._tvT = setInterval(() => { if (!$('.tv')) return clearInterval(window._tvT); show(); }, 8000);
  try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
}

/* ===================== الإعدادات ===================== */
function viewSettings(v, sub) {
  const st = S.settings; const f = features();
  const FEATS = [['quran', '📖 متابعة القرآن (حفظ ومراجعة)'], ['noor', '🔤 القاعدة النورانية'], ['zad', '🌸 زاد الطفل المسلم'], ['voice', '🎤 الإدخال الصوتي'], ['behavior', '⭐ تقييم السلوك'], ['fees', '💰 الرسوم'], ['leaders', '🏆 الأوائل والترتيب'], ['parentPage', '👨‍👩‍👦 صفحة الطالب لولي الأمر']];
  v.innerHTML = `<div class="page-head"><h2>⚙️ الإعدادات</h2></div>
  <div class="tabs">${[['general', 'عام'], ['server', '☁️ الربط بالخادم'], ['features', 'الخصائص'], ['curricula', '📚 المناهج'], ['exams', '📝 الاختبارات'], ['zad', 'منهج زاد الطفل'], ['wa', 'رسائل الواتساب'], ['certs', '🎓 الشهادات والخطوط'], ['perms', '🔐 الصلاحيات'], ['backup', 'النسخ الاحتياطي']].map(([k, t]) => `<button data-t="${k}" class="${(sub || 'general') === k ? 'on' : ''}">${t}</button>`).join('')}</div><div id="sv"></div>`;
  $$('.tabs button', v).forEach(b => b.onclick = () => location.hash = '#/settings/' + b.dataset.t);
  const box = $('#sv'); sub = sub || 'general';
  if (sub === 'general') {
    box.innerHTML = `<div class="card"><h3>🏷️ بيانات البرنامج</h3><div class="grid g2">
      ${[['year', 'العام الدراسي الحالي'], ['orgName', 'اسم الجمعية'], ['branchName', 'الفرع'], ['complexName', 'اسم المجمع'], ['programName', 'اسم البرنامج'], ['supervisor', 'اسم المشرف'], ['phone', 'جوال التواصل'], ['currency', 'العملة']].map(([k, l]) => `<div class="field"><label>${l}</label><input class="inp" data-k="${k}" value="${esc(st[k] || '')}"></div>`).join('')}
      <div class="field"><label>اتجاه الحفظ الافتراضي للطلاب الجدد</label><select class="inp" data-k="directionDefault"><option value="desc" ${st.directionDefault !== 'asc' ? 'selected' : ''}>من الناس صعوداً</option><option value="asc" ${st.directionDefault === 'asc' ? 'selected' : ''}>من الفاتحة نزولاً</option></select></div></div>
      <div class="field"><label>رسالة ترحيب في نموذج التسجيل</label><textarea class="inp" data-k="regNote">${esc(st.regNote || '')}</textarea></div></div>
    <div class="card"><h3>🖼️ الشعارات</h3><div class="grid g2">${[['logoRight', 'الشعار الأيمن (جمعية تعلم)'], ['logoLeft', 'الشعار الأيسر (مجمع ابن تيمية)']].map(([k, l]) => `<div style="text-align:center"><div class="muted small">${l}</div><img src="${st[k] || DEFAULT_SETTINGS[k]}" style="height:90px;max-width:100%;object-fit:contain;margin:8px"><div class="row" style="justify-content:center"><label class="btn sm light">📁 تغيير<input type="file" accept="image/*" data-logo="${k}" hidden></label><button class="btn sm ghost" data-rl="${k}">↩️ الافتراضي</button></div></div>`).join('')}</div></div>
    <div class="card"><h3>📅 أيام الدراسة</h3><div class="row">${DAY_NAMES.map((d, i) => `<label class="chip" style="padding:7px 12px"><input type="checkbox" class="wd" value="${i}" ${(st.workDays || []).includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</div></div>
    <div class="card"><h3>⭐ مسميات التقديرات</h3><div class="grid g4">${[5, 4, 3, 2, 1].map(g => `<div class="field"><label>التقدير ${g}</label><input class="inp gl" data-g="${g}" value="${esc(gradeLabel(g))}"></div>`).join('')}</div></div>
    <button class="btn" id="saveg">💾 حفظ الإعدادات</button>`;
    $$('[data-logo]', box).forEach(i => i.onchange = async () => { const d = await resizeImage(i.files[0], 300); saveSettings({ [i.dataset.logo]: d }); render(); });
    $$('[data-rl]', box).forEach(b => b.onclick = () => { saveSettings({ [b.dataset.rl]: DEFAULT_SETTINGS[b.dataset.rl] }); render(); });
    $('#saveg').onclick = () => { const o = {}; $$('[data-k]', box).forEach(i => o[i.dataset.k] = i.value); o.workDays = $$('.wd:checked', box).map(x => +x.value); o.gradeLabels = {}; $$('.gl', box).forEach(i => o.gradeLabels[i.dataset.g] = i.value); saveSettings(o); toast('✔️ تم الحفظ'); render(); };
  }
  if (sub === 'features') {
    box.innerHTML = `<div class="card"><h3>🎛️ تشغيل وإيقاف الخصائص</h3>${FEATS.map(([k, t]) => `<div class="toggle-row"><span>${t}</span><label class="switch"><input type="checkbox" data-f="${k}" ${f[k] ? 'checked' : ''}><span></span></label></div>`).join('')}
      <div class="toggle-row"><span>إظهار الرسوم لولي الأمر في صفحة الطالب</span><label class="switch"><input type="checkbox" id="psf" ${st.parentShowFees !== false ? 'checked' : ''}><span></span></label></div>
      <div class="toggle-row"><span>إظهار الإعفاء والخصومات (أخوة / خاص) لولي الأمر <span class="small muted">— عند الإيقاف يرى المبلغ المستحق فقط</span></span><label class="switch"><input type="checkbox" id="psd" ${st.parentShowDisc ? 'checked' : ''}><span></span></label></div>
      <div class="toggle-row"><span>🔗 اختصار روابط أولياء الأمور أكثر (مثل is.gd/AbC12x) <span class="small muted">— يحتاج تحديث كود الخادم</span></span><label class="switch"><input type="checkbox" id="pshort" ${st.shortLinks ? 'checked' : ''}><span></span></label></div>
      <div class="toggle-row"><span>عرض ترتيب الطالب في فصله لولي الأمر</span><label class="switch"><input type="checkbox" id="psr" ${st.parentShowRank !== false ? 'checked' : ''}><span></span></label></div></div>
      <div class="card"><h3>💬 من أين تُرسل رسائل الواتساب لأولياء الأمور؟</h3>
        <label class="toggle-row" style="cursor:pointer"><span><input type="radio" name="wam" value="own" ${st.waMode !== 'center' ? 'checked' : ''}> <b>كل معلم من واتسابه لطلابه</b><br><span class="small muted">يفتح الواتساب على جوال المعلم برسالة جاهزة — الرسائل موزعة على أرقام المعلمين فلا يُحمَّل رقم واحد</span></span></label>
        <label class="toggle-row" style="cursor:pointer"><span><input type="radio" name="wam" value="center" ${st.waMode === 'center' ? 'checked' : ''}> <b>كل الرسائل من واتساب الإدارة</b><br><span class="small muted">رسائل المعلمين تذهب إلى «📮 صندوق رسائل الواتساب» عندك، فترسلها من رقمك (واحدة واحدة أو تلقائياً إن فعّلت المزود أدناه)</span></span></label>
        <p class="small muted" style="margin:6px 0 0">يمكن استثناء معلم بعينه من «الفصول والمعلمون» ← تعديل المعلم ← «إرسال الواتساب».</p>
        <div class="small" style="background:var(--gold-2);border-radius:10px;padding:8px 10px;margin-top:8px">🛡️ <b>لتجنب حظر الرقم:</b> اطلب من أولياء الأمور حفظ الرقم المرسِل، وأرسل على دفعات، ولا ترسل لأرقام لم تتواصل معك من قبل بكثرة. الإرسال التلقائي هنا يرسل 10 رسائل في كل دفعة مع مهلة عشوائية بين كل رسالة.</div></div>
      <div class="card"><h3>📲 مزود الواتساب للإرسال الآلي (اختياري)</h3><p class="small muted">بدونه يعمل الإرسال بفتح الواتساب برسالة جاهزة لكل رقم. للإرسال الآلي الكامل اشترك في خدمة UltraMsg ثم ضع البيانات هنا (تعمل بعد الربط بالخادم).</p>
      <div class="grid g2"><div class="field"><label>Instance ID</label><input class="inp" id="wai" dir="ltr" value="${esc(st.waInstance || '')}"></div><div class="field"><label>Token</label><input class="inp" id="wat" dir="ltr" value="${esc(st.waToken || '')}"></div></div>
      <div class="toggle-row"><span>تفعيل الإرسال الآلي</span><label class="switch"><input type="checkbox" id="waa" ${st.waAuto ? 'checked' : ''}><span></span></label></div></div>`;
    box.onchange = () => { const fe = {}; $$('[data-f]', box).forEach(i => fe[i.dataset.f] = i.checked); saveSettings({ features: fe, parentShowFees: $('#psf').checked, parentShowRank: $('#psr').checked, shortLinks: $('#pshort').checked, parentShowDisc: $('#psd').checked, waInstance: $('#wai').value.trim(), waToken: $('#wat').value.trim(), waAuto: $('#waa').checked, waMode: ($('[name=wam]:checked', box) || {}).value || 'own' }); toast('✔️ حُفظ'); render(); };
  }
  if (sub === 'zad') zadSettings(box);
  if (sub === 'certs') certSettings(box);
  if (sub === 'perms') { if (!isAdmin()) box.innerHTML = '<div class="card empty">🔒 الصلاحيات للمدير فقط</div>'; else permsSettings(box); }
  if (sub === 'wa') {
    box.innerHTML = `<div class="card"><h3>💬 قوالب الرسائل</h3><p class="small muted">المتغيرات: {student} الطالب، {link} الرابط، {date} التاريخ، {summary} ملخص اليوم، {remaining} المتبقي، {complex} المجمع، {program} البرنامج</p>
      ${[['waInvite', 'دعوة التسجيل'], ['waParent', 'إرسال رابط صفحة الطالب'], ['waDaily', 'تقرير اليوم'], ['waAbsent', 'إشعار الغياب'], ['waFee', 'تذكير الرسوم']].map(([k, l]) => `<div class="field"><label>${l}</label><textarea class="inp" data-k="${k}" rows="4">${esc(st[k])}</textarea></div>`).join('')}<button class="btn" id="savew">💾 حفظ</button></div>`;
    $('#savew').onclick = () => { const o = {}; $$('[data-k]', box).forEach(i => o[i.dataset.k] = i.value); saveSettings(o); toast('✔️ حُفظ'); };
  }
  if (sub === 'server') serverSettings(box);
  if (sub === 'curricula') curriculaSettings(box);
  if (sub === 'exams') examSettings(box);
  if (sub === 'backup') {
    box.innerHTML = `<div class="card"><h3>💾 النسخ الاحتياطي</h3><div class="row"><button class="btn" id="bk">⬇️ تنزيل نسخة احتياطية</button><label class="btn light">⬆️ استعادة نسخة<input type="file" id="rs" accept=".json" hidden></label></div></div>
      <div class="card"><h3>📦 استيراد حزمة بيانات جاهزة (دمج)</h3><p class="small muted">لملفات البيانات التي يجهزها Claude (طلاب + معلمون + فصول + رسوم وإيصالات). تُدمج مع الموجود دون حذف شيء، ويمكن إعادة الاستيراد بأمان دون تكرار.</p><label class="btn gold">📦 اختيار ملف الحزمة (.json)<input type="file" id="pack" accept=".json" hidden></label></div>
      <div class="card"><h3>🧪 بيانات تجريبية</h3><p class="small muted">لتجربة التطبيق قبل البدء الفعلي: يضيف فصلين ومعلمين وطلاباً من كشوفك مع سجلات لأسبوعين.</p><button class="btn gold" id="demo">✨ تحميل بيانات تجريبية</button> <button class="btn red" id="wipe">🗑️ مسح كل البيانات المحلية</button></div>`;
    $('#bk').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.data)], { type: 'application/json' })); a.download = 'نسخة-متابعة-الحلقات-' + todayISO() + '.json'; a.click(); };
    $('#rs').onchange = async e => { try { const d = JSON.parse(await e.target.files[0].text()); if (!await confirmBox('استبدال البيانات الحالية بالنسخة؟')) return; TABLE_NAMES.forEach(t => { if (Array.isArray(d[t])) { S.data[t] = []; d[t].forEach(r => save(t, r)); } }); toast('✔️ تمت الاستعادة'); render(); } catch (er) { toast('ملف غير صالح'); } };
    $('#pack').onchange = e => importPack(e.target.files[0]);
    $('#demo').onclick = () => { loadDemo(); toast('✔️ أُضيفت البيانات التجريبية'); location.hash = '#/home'; };
    $('#wipe').onclick = async () => { if (await confirmBox('مسح كل البيانات المحلية على هذا الجهاز؟')) { localStorage.removeItem(LS.data); localStorage.removeItem(LS.queue); loadLocal(); render(); } };
  }
}
function serverSettings(box) {
  box.innerHTML = `<div class="card"><h3>☁️ الربط بالخادم (Google Sheets)</h3>
    ${S.server ? `<div class="row"><span class="chip green">✔️ مرتبط</span><span class="small muted" dir="ltr" style="word-break:break-all">${esc(S.server)}</span></div><div class="row" style="margin-top:10px"><button class="btn" id="syncnow">🔄 مزامنة الآن</button><button class="btn ghost" id="unlink">فصل الربط</button></div>` : `
    <p>الربط يجعل البيانات محفوظة في Google Sheet خاص بالمجمع، ويتيح: دخول المعلمين من جوالاتهم، ووصول طلبات التسجيل، وفتح صفحة الطالب لولي الأمر.</p>
    <ol style="line-height:2" class="small"><li>افتح <a href="https://sheets.new" target="_blank">Google Sheet جديد</a> (يفضل من حساب المجمع ibntymyah@gmail.com).</li>
    <li>من القائمة: الإضافات ← Apps Script، واحذف المحتوى والصق <a href="https://github.com/aboyehia15-droid/tahfeez/blob/main/server/Code.gs" target="_blank">كود الخادم</a> (زر Copy raw file).</li>
    <li>احفظ ثم شغّل الدالة <b>setup</b> مرة واحدة ووافق على الصلاحيات.</li>
    <li>نشر ← نشر جديد ← تطبيق ويب ← التنفيذ: <b>أنا</b>، الوصول: <b>أي شخص</b> ← نشر.</li><li>انسخ رابط تطبيق الويب والصقه هنا:</li></ol>
    <div class="row"><input class="inp grow" id="surl" dir="ltr" placeholder="https://script.google.com/macros/s/…/exec"><button class="btn" id="conn">🔗 ربط</button></div><div id="sres"></div>`}</div>`;
  const sn = $('#syncnow'); if (sn) sn.onclick = () => pull().then(render);
  const ul = $('#unlink'); if (ul) ul.onclick = async () => { if (await confirmBox('فصل التطبيق عن الخادم على هذا الجهاز؟ (تبقى نسخة محلية)')) { localStorage.removeItem(LS.server); localStorage.setItem('tz_local', '1'); S.server = ''; S.token = null; S.me = null; saveSession(); render(); } };
  const cb = $('#conn'); if (cb) cb.onclick = async () => {
    const url = $('#surl').value.trim();
    if (/docs\.google\.com\/spreadsheets/.test(url)) return modal({ title: 'هذا رابط الجدول وليس رابط الخادم', body: '<p>الرابط المطلوب هو <b>رابط تطبيق الويب</b> الذي يظهر بعد النشر، ويبدأ بـ <span dir="ltr">https://script.google.com/macros/s/</span> وينتهي بـ <b dir="ltr">/exec</b></p><ol style="line-height:2"><li>في الجدول: <b>الإضافات ← Apps Script</b></li><li>الصق كود الخادم واحفظ، ثم شغّل الدالة <b>setup</b></li><li>اضغط <b>نشر ← نشر جديد</b> ← نوع: <b>تطبيق ويب</b> ← التنفيذ: <b>أنا</b> ← الوصول: <b>أي شخص</b> ← نشر</li><li>انسخ <b>رابط تطبيق الويب</b> (Web app URL) والصقه هنا</li></ol>', foot: false });
    if (!/^https:\/\/script\.google(usercontent)?\.com\/.*\/exec/.test(url)) return toast('الرابط يجب أن يبدأ بـ script.google.com وينتهي بـ /exec');
    cb.disabled = true; cb.textContent = '⏳';
    try {
      const r = await api('ping', {}, url); if (!r.ok) throw new Error(r.error || 'خطأ');
      if (!r.hasUsers) {
        $('#sres').innerHTML = `<div class="card" style="margin-top:10px"><h3>👑 إنشاء حساب المدير</h3><p class="small muted">سيتم رفع كل البيانات الموجودة على هذا الجهاز إلى الخادم.</p><div class="grid g3"><input class="inp" id="an" placeholder="الاسم" value="${esc(S.settings.supervisor || '')}"><input class="inp" id="au" dir="ltr" placeholder="اسم المستخدم"><input class="inp" id="ap" dir="ltr" placeholder="كلمة المرور"></div><button class="btn" id="boot" style="margin-top:8px">✔️ إنشاء ورفع البيانات</button></div>`;
        $('#boot').onclick = async () => {
          const admin = { id: uid('u'), name: $('#an').value.trim() || 'المدير', username: $('#au').value.trim(), password: $('#ap').value };
          if (!admin.username || !admin.password) return toast('اكتب اسم المستخدم وكلمة المرور');
          const data = {}; TABLE_NAMES.forEach(t => data[t] = S.data[t]);
          if (!data.settings.length) data.settings = [Object.assign({}, DEFAULT_SETTINGS, { updatedAt: Date.now() })];
          const b = await api('bootstrap', { admin, data }, url); if (!b.ok) return toast(b.error);
          S.server = url; localStorage.setItem(LS.server, url); localStorage.removeItem('tz_local'); S.token = b.token; S.me = b.user; saveSession(); await pull(true); toast('✔️ تم الربط'); location.hash = '#/home';
        };
      } else { S.server = url; localStorage.setItem(LS.server, url); localStorage.removeItem('tz_local'); toast('سجّل الدخول'); render(); }
    } catch (e) {
      let why = 'تعذر الاتصال بالخادم.';
      try { const t = await (await fetch(url, { redirect: 'follow' })).text(); if (/"app":"tahfeez"/.test(t)) { let j = {}; try { j = JSON.parse(t); } catch (x) {} why = j.error ? j.error : j.sheet === false ? 'الخادم لا يصل للجدول' : 'الخادم يعمل لكن لم تُمنح صلاحيات الجدول بعد ← في Apps Script اختر الدالة setup واضغط تشغيل ووافق على الصلاحيات، ثم نشر ← إدارة عمليات النشر ← تعديل ← إصدار جديد ← نشر. (' + e.message + ')'; } else if (/accounts\.google|ServiceLogin|signin/i.test(t)) why = 'الخادم يطلب تسجيل دخول Google ← اجعل «من يمكنه الوصول» = أي شخص (Anyone) وانشر إصداراً جديداً.'; else if (/doGet|Script function not found/i.test(t)) why = 'الكود غير محفوظ أو غير منشور ← احفظ الكود ثم انشر إصداراً جديداً.'; else why = 'الرد غير متوقع: ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 160); } catch (e2) { why = 'لا يمكن الوصول للرابط (' + e.message + ') ← غالباً «من يمكنه الوصول» ليس «أي شخص»، أو الرابط منسوخ ناقصاً.'; }
      $('#sres').innerHTML = `<div class="card" style="background:#fde4e7;margin-top:10px"><b>⚠️ ${esc(why)}</b><div class="small" style="margin-top:6px">للتأكد: افتح <a href="${esc(url)}" target="_blank">رابط الخادم</a> في المتصفح — إن كان سليماً ستظهر عبارة فيها <span dir="ltr">"ok":true,"app":"tahfeez"</span></div></div>`;
    }
    cb.disabled = false; cb.textContent = '🔗 ربط';
  };
}
function viewLogin(root) {
  root.innerHTML = `<div class="login"><div class="box"><div class="lg"><img src="${logoR()}"><img src="${logoL()}"></div><h2 style="color:var(--teal);margin:6px 0">منصة متابعة الحلقات الصباحية</h2><p class="muted small">${esc(S.settings.complexName)}</p>
    <input class="inp" id="lu" placeholder="اسم المستخدم (رقم جوالك)" dir="ltr" autocapitalize="off" autocorrect="off" autocomplete="username" inputmode="text" style="margin-bottom:8px"><div style="position:relative;margin-bottom:12px"><input class="inp" id="lp" type="password" placeholder="كلمة المرور" dir="ltr" style="padding-left:44px" autocapitalize="off" autocorrect="off" autocomplete="current-password"><button type="button" id="lpe" title="إظهار كلمة المرور" style="position:absolute;left:8px;top:50%;transform:translateY(-50%);border:0;background:none;font-size:20px;cursor:pointer">👁️</button></div><div id="lerr" hidden style="color:var(--red);font-size:15px;margin:-4px 0 10px;text-align:center"></div><button class="btn block" id="lb">دخول</button>
    ${isStandalone() ? '' : '<button class="btn light block" style="margin-top:8px" onclick="installNow()">📲 تثبيت التطبيق على جهازك</button>'}
    ${URLQ.get('local') ? '<button class="btn ghost block" id="lx" style="margin-top:8px;font-size:14px">العمل محلياً بدون خادم</button>' : ''}</div></div>`;
  const go = async () => { const b = $('#lb'); b.disabled = true; b.textContent = '⏳'; try { const r = await api('login', { username: $('#lu').value.trim(), password: $('#lp').value }); if (!r.ok) throw new Error(r.error); S.token = r.token; S.me = r.user; saveSession(); await pull(true); location.hash = '#/home'; render(); } catch (e) { const msg = e instanceof TypeError ? 'تعذر الاتصال بالخادم — تحقق من الإنترنت ثم أعد المحاولة' : e.message; toast('⚠️ ' + msg, 4000); const le = $('#lerr'); if (le) { le.textContent = '⚠️ ' + msg; le.hidden = false; } } b.disabled = false; b.textContent = 'دخول'; };
  $('#lb').onclick = go; $('#lp').onkeydown = e => e.key === 'Enter' && go();
  $('#lpe').onclick = () => { const p = $('#lp'); p.type = p.type === 'password' ? 'text' : 'password'; };
  if ($('#lx')) $('#lx').onclick = async () => { if (await confirmBox('فصل الربط بالخادم والعمل محلياً على هذا الجهاز؟', 'نعم', false)) { localStorage.removeItem(LS.server); localStorage.setItem('tz_local', '1'); S.server = ''; render(); } };
}

/* ——— استيراد حزمة بيانات (طلاب، معلمون، فصول، رسوم وإيصالات) ——— */
async function importPack(file) {
  if (!file) return;
  let pk; try { pk = JSON.parse(await file.text()); } catch (e) { return toast('ملف غير صالح'); }
  if (pk.kind !== 'tahfeez-pack') return toast('هذا ليس ملف حزمة بيانات');
  const m = modal({ title: '📦 ' + esc(pk.title || 'استيراد حزمة'), body: '<div id="pk-log" style="line-height:2"></div><div class="prog" style="margin-top:10px"><i id="pk-bar" style="width:0%"></i></div>', foot: false });
  const log = h => { $('#pk-log', m.el).insertAdjacentHTML('beforeend', '<div>' + h + '</div>'); };
  const bar = v => { $('#pk-bar', m.el).style.width = Math.round(v * 100) + '%'; };
  if (pk.feeDefault) saveSettings({ feeDefault: pk.feeDefault });
  // المعلمون والفصول (فصل لكل معلم)
  const tmap = {}, cmap = {}; let nt = 0, nc = 0;
  (pk.teachers || []).forEach(nm => {
    let u = T('users').find(x => Q.norm(x.name) === Q.norm(nm));
    if (!u) { u = save('users', { id: uid('u'), name: nm, role: 'teacher', active: true, username: '' }); nt++; }
    tmap[nm] = u;
    let c = T('classes').find(c => c.teacherId === u.id);
    if (!c) { c = save('classes', { id: uid('c'), name: 'حلقة الأستاذ ' + nm, teacherId: u.id, track: 'mixed', subjects: ['quran', 'noor', 'zad'] }); nc++; }
    cmap[nm] = c;
  });
  log(`👨‍🏫 المعلمون: ${(pk.teachers || []).length} (جديد ${nt}) — 🏫 الفصول: ${Object.keys(cmap).length} (جديد ${nc})`);
  // الطلاب
  const smap = {}; let ns = 0, us = 0, noCls = 0;
  (pk.students || []).forEach(o => {
    const ex = T('students').find(x => (o.idNumber && String(x.idNumber) === String(o.idNumber)) || Q.norm(x.name) === Q.norm(o.name));
    const d = Object.assign({}, o); const teacher = d.teacher; delete d.teacher;
    const obj = Object.assign(ex || { id: uid('s'), createdAt: Date.now(), source: 'excel', parentToken: token20(), direction: S.settings.directionDefault }, d);
    obj.status = 'active'; if (pk.feeDefault) obj.fee = pk.feeDefault;
    if (!obj.parentToken) obj.parentToken = token20();
    if (teacher && cmap[teacher]) obj.classId = cmap[teacher].id; else if (!obj.classId) noCls++;
    save('students', obj); smap[o.idNumber || o.name] = obj; ex ? us++ : ns++;
  });
  log(`👦 الطلاب: ${(pk.students || []).length} (جديد ${ns}، تحديث ${us})${noCls ? ` — <span style="color:var(--red)">${noCls} بدون معلم في الكشف (تجدهم في «بدون فصل»)</span>` : ''}`);
  // الرسوم والإيصالات
  const pays = pk.payments || []; let np = 0, up = 0, fail = 0; const urls = {};
  T('payments').forEach(p => { if (p.receiptName && p.receiptUrl) urls[p.receiptName] = p.receiptUrl; });
  if (isLocal() && pays.length) log('⚠️ التطبيق غير مربوط بالخادم: ستُسجَّل المبالغ، أما الإيصالات فتُرفع عند إعادة الاستيراد بعد الربط.');
  log(`💰 الدفعات: <span id="pk-pay">0</span> / ${pays.length}`);
  for (let i = 0; i < pays.length; i++) {
    const p = pays[i]; const st = smap[p.studentKey]; if (!st) { fail++; continue; }
    const key = 'imp|' + (p.studentKey) + '|' + p.receiptName + '|' + p.date + '|' + p.amount;
    let pay = T('payments').find(x => x.importKey === key);
    if (!pay) { pay = { id: uid('p'), studentId: st.id, amount: p.amount, date: p.date, method: p.method, note: p.note, receiptName: p.receiptName, importKey: key, receipt: T('payments').length + 1 }; np++; }
    if (!pay.receiptUrl && !isLocal() && pk.receipts && pk.receipts[p.receiptName]) {
      try { urls[p.receiptName] = urls[p.receiptName] || await uploadReceipt(pk.receipts[p.receiptName], p.receiptName); pay.receiptUrl = urls[p.receiptName]; up++; } catch (e) { fail++; console.warn(e); }
    }
    save('payments', pay);
    $('#pk-pay', m.el).textContent = i + 1; bar((i + 1) / pays.length);
  }
  bar(1);
  log(`✔️ دفعات جديدة ${np} — إيصالات مرفوعة ${up}${fail ? ` — <b style="color:var(--red)">تعذر ${fail} (أعد الاستيراد لاحقاً لإكمالها)</b>` : ''}`);
  log(`<b>تم الاستيراد بحمد الله ✅</b> — الرسوم المقررة لكل طالب: ${num(pk.feeDefault || 0)} ${S.settings.currency}`);
  m.foot && (m.foot.innerHTML = '');
  $('#pk-log', m.el).insertAdjacentHTML('afterend', '<div class="row" style="margin-top:12px"><a class="btn" href="#/students">👦 الطلاب</a><a class="btn light" href="#/fees">💰 الرسوم</a><a class="btn light" href="#/classes">🏫 الفصول</a></div>');
  flush();
}

/* ===================== الأعوام الدراسية ===================== */
function yearStats(name) {
  const keep = S.viewYear; S.viewYear = name;
  const st = T('students').filter(s => s.status === 'active'); const recs = T('records'); const pays = T('payments');
  const o = { students: st.length, classes: T('classes').length, records: recs.length, paid: pays.reduce((a, p) => a + (+p.amount || 0), 0), pages: recs.reduce((a, r) => a + (+(r.hifz || {}).pages || 0), 0) };
  S.viewYear = keep; return o;
}
function yearDialog() {
  const ys = S.settings.years || []; const cur = curYear();
  const rows = ys.map(y => ({ name: y.name, from: yearRange(y.name)[0], to: y.to, closed: true })).concat([{ name: cur, from: yearRange(cur)[0], to: '', closed: false }]).reverse();
  const m = modal({ title: '📅 الأعوام الدراسية', body: `${rows.map(y => { const o = yearStats(y.name); return `<div class="card" style="margin-bottom:8px;${(S.viewYear || cur) === y.name ? 'border:2px solid var(--gold)' : ''}"><div class="row"><b style="font-size:19.5px;flex:1">العام ${esc(y.name)} ${y.closed ? '<span class="chip gray">🔒 مغلق</span>' : '<span class="chip green">الحالي</span>'}</b><button class="btn sm ${y.closed ? 'light' : ''}" data-view="${esc(y.name)}">👁️ عرض</button></div>
      <div class="small muted" style="margin-top:4px">${y.from ? 'من ' + fmtDate(y.from, false) : 'من البداية'}${y.to ? ' إلى ' + fmtDate(y.to, false) : ' — مستمر'}</div>
      <div class="row small" style="margin-top:6px"><span class="chip">👦 ${o.students} طالب</span><span class="chip">🏫 ${o.classes} فصل</span><span class="chip">📖 ${num(o.pages)} وجه حفظ</span><span class="chip gold">💰 ${num(o.paid)} ${S.settings.currency}</span></div></div>`; }).join('')}
    ${isAdmin() && !viewingArchive() ? `<div class="card" style="background:#fff8e1"><h3>🔐 إغلاق العام ${esc(cur)} وبدء عام جديد</h3><p class="small">يُحفظ كل ما في العام الحالي كما هو (الطلاب وفصولهم ومعلموهم، الحفظ والمراجعة والنورانية وزاد الطفل، الغياب، الرسوم والإيصالات) ويمكن الرجوع إليه وطباعة تقاريره في أي وقت. ويبدأ العام الجديد بسجل متابعة ورسوم جديدة، مع بقاء خريطة الحفظ ومسار النورانية لكل طالب متصلة.</p><button class="btn red" id="close-year">🔐 إغلاق العام ${esc(cur)}</button></div>` : ''}`, foot: false });
  m.body.onclick = e => { const v = e.target.closest('[data-view]'); if (v) { S.viewYear = v.dataset.view === cur ? '' : v.dataset.view; m.close(); render(); } };
  const cy = $('#close-year', m.el); if (cy) cy.onclick = () => { m.close(); closeYearDialog(); };
}
function closeYearDialog() {
  const cur = curYear(); const guess = /^\d+$/.test(cur) ? String(+cur + 1) : '';
  const act = T('students').filter(s => s.status === 'active');
  const m = modal({ title: '🔐 إغلاق العام الدراسي ' + esc(cur), body: `
    <div class="grid g2"><div class="field"><label>آخر يوم في العام ${esc(cur)}</label><input class="inp" type="date" id="cy-to" value="${todayISO()}"></div>
    <div class="field"><label>اسم العام الجديد</label><input class="inp" id="cy-new" value="${esc(guess)}"></div>
    <div class="field"><label>رسوم العام الجديد لكل طالب (${S.settings.currency})</label><input class="inp" type="number" id="cy-fee" value="${S.settings.feeDefault || 0}"></div></div>
    <div class="field"><label>الطلاب الحاليون (${act.length})</label>
      <label class="row"><input type="radio" name="cy-st" value="keep" checked> يستمرون في العام الجديد بنفس فصولهم ومعلميهم (يمكن نقلهم لاحقاً)</label>
      <label class="row"><input type="radio" name="cy-st" value="pending"> يحتاجون إعادة تسجيل: ينتقلون إلى «بانتظار التفعيل»</label></div>
    <div class="card small" style="background:#f3faf8">✔️ ستُنزَّل نسخة احتياطية كاملة على جهازك قبل الإغلاق.<br>✔️ سجلات العام ${esc(cur)} ورسومه تبقى محفوظة وتظهر من زر 📅 أعلى الصفحة.</div>
    <div class="field"><label>للتأكيد اكتب اسم العام الذي سيُغلق: <b>${esc(cur)}</b></label><input class="inp" id="cy-ok"></div>`,
    foot: '<button class="btn red" data-ok>🔐 إغلاق العام وبدء العام الجديد</button>' });
  $('[data-ok]', m.el).onclick = async () => {
    const to = $('#cy-to', m.el).value, nw = $('#cy-new', m.el).value.trim(), fee = +$('#cy-fee', m.el).value || 0, mode = $('[name=cy-st]:checked', m.el).value;
    if ($('#cy-ok', m.el).value.trim() !== cur) return toast('اكتب اسم العام ' + cur + ' للتأكيد');
    if (!nw || allYears().includes(nw)) return toast('اكتب اسماً جديداً للعام');
    const [from] = yearRange(cur); if (from && to < from) return toast('التاريخ قبل بداية العام');
    if (T('records').some(r => r.date > to) || T('payments').some(p => p.date > to)) { if (!await confirmBox('توجد تسجيلات بعد ' + fmtDate(to, false) + ' ستنتقل للعام الجديد. متابعة؟', 'متابعة', false)) return; }
    // نسخة احتياطية
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.data)], { type: 'application/json' })); a.download = 'نسخة-قبل-إغلاق-العام-' + cur + '.json'; a.click();
    // لقطة كل طالب في العام المغلق
    S.data.students.filter(s => s.status === 'active' || s.status === 'archived').forEach(s => {
      if (s.status !== 'active' && !T('records').some(r => r.studentId === s.id)) return;
      const c = S.data.classes.find(c => c.id === s.classId); const t = c && S.data.users.find(u => u.id === c.teacherId);
      s.history = Object.assign({}, s.history || {}, { [cur]: { classId: s.classId || '', className: c ? c.name : '', teacherId: c ? c.teacherId : '', teacherName: t ? t.name : '', fee: feeOf(s), paid: paidOf(s) } });
      if (s.status === 'active') { s.fee = ''; if (mode === 'pending') s.status = 'pending'; }
      save('students', s);
    });
    saveSettings({ years: (S.settings.years || []).concat([{ name: cur, to, closedAt: Date.now() }]), year: nw, feeDefault: fee });
    m.close(); S.viewYear = ''; toast('✔️ أُغلق العام ' + cur + ' وبدأ العام ' + nw, 4000); location.hash = '#/home'; render();
  };
}


/* ===================== 📮 صندوق رسائل الواتساب (رسائل المعلمين تُرسل من واتساب الإدارة) ===================== */
function viewOutbox(v) {
  const tab = sessionStorage.getItem('obt') || 'pending';
  const all = T('outbox').slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const pend = all.filter(x => x.status !== 'sent'), sent = all.filter(x => x.status === 'sent');
  const list = tab === 'sent' ? sent.slice(0, 200) : pend;
  const groups = {}; list.forEach(x => { const g = (x.byName || 'الإدارة') + ' — ' + (x.title || 'رسالة'); (groups[g] = groups[g] || []).push(x); });
  v.innerHTML = `<div class="page-head"><h2>📮 صندوق رسائل الواتساب</h2><span class="sp"></span>${tab !== 'sent' && pend.length ? `<button class="btn wa" id="ob-send">📤 إرسال المحدد</button><button class="btn ghost" id="ob-del">🗑️ حذف المحدد</button>` : ''}</div>
    <div class="tabs"><button data-t="pending" class="${tab !== 'sent' ? 'on' : ''}">بانتظار الإرسال (${pend.length})</button><button data-t="sent" class="${tab === 'sent' ? 'on' : ''}">تم إرسالها (${sent.length})</button></div>
    ${S.settings.waMode !== 'center' ? '<div class="card small" style="background:var(--gold-2)">ℹ️ الإرسال الآن «كل معلم من واتسابه». لتحويل رسائل المعلمين إلى هنا: الإعدادات ← الخصائص ← «كل الرسائل من واتساب الإدارة».</div>' : ''}
    ${list.length ? `${tab !== 'sent' ? '<label class="row small" style="margin:4px 6px"><input type="checkbox" id="ob-all" checked> تحديد الكل</label>' : ''}${Object.entries(groups).map(([g, xs]) => `<div class="card" style="padding:10px 12px"><h3 style="font-size:17px">${esc(g)} <span class="chip">${xs.length}</span></h3>${xs.map(x => `<div class="list-item" style="align-items:flex-start">${tab !== 'sent' ? `<input type="checkbox" class="ob" data-id="${x.id}" checked style="margin-top:6px">` : ''}<div style="flex:1"><b>${esc(x.name || '')}</b> <span dir="ltr" class="muted small">${esc(x.phone || '')}</span><div class="small muted">${new Date(x.createdAt || 0).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' })}${x.sentAt ? ' · أُرسلت ' + new Date(x.sentAt).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' }) : ''}</div><details class="small"><summary style="cursor:pointer;color:var(--teal)">عرض الرسالة</summary><div style="white-space:pre-wrap;background:#e7fbe0;border-radius:10px;padding:8px;margin-top:4px">${esc(x.text || '')}</div></details></div></div>`).join('')}</div>`).join('')}` : `<div class="empty"><span class="e">${tab === 'sent' ? '📭' : '✅'}</span>${tab === 'sent' ? 'لا توجد رسائل مرسلة بعد' : 'لا توجد رسائل بانتظار الإرسال'}</div>`}`;
  $$('.tabs button', v).forEach(b => b.onclick = () => { sessionStorage.setItem('obt', b.dataset.t); render(); });
  const chosen = () => $$('.ob:checked', v).map(c => byId('outbox', c.dataset.id)).filter(Boolean);
  const oa = $('#ob-all'); if (oa) oa.onchange = e => $$('.ob', v).forEach(c => c.checked = e.target.checked);
  const sb = $('#ob-send'); if (sb) sb.onclick = () => { const xs = chosen(); if (!xs.length) return toast('حدد رسائل أولاً');
    waQueueDialog(xs.map(x => ({ name: x.name, phone: x.phone, text: x.text, onSent: () => { x.status = 'sent'; x.sentAt = Date.now(); x.sentBy = S.me ? S.me.name : ''; save('outbox', x); if (x.kind === 'parent' && x.studentId) { const st = byId('students', x.studentId); if (st) { st.linkSentAt = Date.now(); save('students', st); } } } })), '📮 إرسال رسائل الصندوق');
    const mm = $$('.modal-bg').pop(); if (mm) { const obs = new MutationObserver(() => { if (!document.body.contains(mm)) { obs.disconnect(); render(); } }); obs.observe(document.body, { childList: true }); } };
  const db = $('#ob-del'); if (db) db.onclick = async () => { const xs = chosen(); if (!xs.length) return toast('حدد رسائل أولاً'); if (await confirmBox(`حذف ${xs.length} رسالة دون إرسالها؟`)) { xs.forEach(x => remove('outbox', x.id)); render(); } };
}
/* طريقة الإرسال للمستخدم الحالي */
function waModeNow() { if (isLocal() || canAdmin()) return 'own'; return (S.me && S.me.waMode) || S.settings.waMode || 'own'; }
function queueOutbox(items, title, kind) {
  const now = Date.now();
  items.forEach((it, i) => save('outbox', { id: uid('o'), by: S.me ? S.me.id : '', byName: S.me ? S.me.name : '', name: it.name, phone: it.phone, text: it.text, studentId: it.studentId || '', classId: it.classId || '', kind, title, status: 'pending', createdAt: now + i }));
  toast(`📮 حُوِّلت ${items.length} رسالة إلى الإدارة لإرسالها من واتساب المجمع`, 4000);
}

/* الرجوع إلى خادم المجمع بلمسة (لمن دخل الوضع المحلي بالخطأ) */
function reconnectServer() {
  if (!window.DEFAULT_SERVER) return;
  localStorage.removeItem('tz_local'); localStorage.setItem(LS.server, window.DEFAULT_SERVER);
  S.server = window.DEFAULT_SERVER; S.me = null; S.token = null; saveSession();
  toast('✔️ تم الربط بخادم المجمع — سجّل الدخول باسم المستخدم وكلمة المرور'); location.hash = '#/home'; render();
}

/* ===================== 🌸 تحرير منهج زاد الطفل: أقسام وبنود (إضافة، تعديل، ترتيب، حذف) ===================== */
function zadSettings(box) {
  const Z = () => JSON.parse(JSON.stringify(zadCurriculum()));
  const put = (nz, msg) => { saveSettings({ zad: nz, zadVer: window.ZAD_VER || 1 }); if (msg) toast(msg); draw(); };
  const ICONS = ['🌸', '🤲', '📜', '🕌', '💚', '⭐', '📖', '🧕', '🌙', '🍎', '🧼', '🤝', '🏠', '🎯', '🌿', '💡'];
  const draw = () => {
    const z = zadCurriculum();
    box.innerHTML = `<div class="card"><h3>🌸 منهج زاد الطفل المسلم</h3>
      <p class="small muted">المنهج مقسم إلى أقسام (مثل الآداب والأذكار والأحاديث)، وفي كل قسم بنود (دروس). ما تضيفه هنا يظهر مباشرة للمعلم في المتابعة اليومية ولولي الأمر وفي التقارير. حذف بند أو قسم لا يمسح تسجيلات الطلاب السابقة.</p>
      ${z.map((c, i) => `<div class="card zad-ed" style="margin:10px 0;padding:12px;border:1px solid var(--line)">
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <span style="font-size:26px">${c.icon}</span><b style="font-size:19px;flex:1">${esc(c.name)}</b><span class="chip">${c.items.length} بند</span>
          <button class="btn sm light" data-zup="${i}" ${i ? '' : 'disabled'} title="تقديم القسم">⬆️</button><button class="btn sm light" data-zdn="${i}" ${i < z.length - 1 ? '' : 'disabled'} title="تأخير القسم">⬇️</button>
          <button class="btn sm light" data-zren="${i}">✏️ تعديل الاسم</button><button class="btn sm red" data-zcdel="${i}">🗑️ حذف القسم</button>
        </div>
        <div style="margin-top:8px">${c.items.map((it, j) => `<div class="row zad-it" style="gap:6px;padding:5px 4px;border-bottom:1px dashed #e3ebe9"><span class="muted" style="min-width:26px">${j + 1}.</span><span style="flex:1">${esc(it)}</span>
          <button class="btn sm ghost" data-iup="${i}|${j}" ${j ? '' : 'disabled'} title="أعلى">▲</button><button class="btn sm ghost" data-idn="${i}|${j}" ${j < c.items.length - 1 ? '' : 'disabled'} title="أسفل">▼</button>
          <button class="btn sm ghost" data-ied="${i}|${j}" title="تعديل">✏️</button><button class="btn sm ghost" data-idel="${i}|${j}" title="حذف" style="color:var(--red)">🗑️</button></div>`).join('') || '<div class="small muted">لا توجد بنود بعد</div>'}</div>
        <div class="row" style="margin-top:8px;gap:6px"><input class="inp" data-inew="${i}" placeholder="➕ اكتب بنداً جديداً ثم اضغط إضافة (أو الصق عدة بنود كل بند في سطر)" style="flex:1"><button class="btn sm" data-iadd="${i}">➕ إضافة</button><button class="btn sm light" data-ibulk="${i}" title="إضافة عدة بنود دفعة واحدة">📋 عدة بنود</button></div>
      </div>`).join('')}
      <div class="row" style="margin-top:12px"><button class="btn gold" id="zcadd">➕ إضافة قسم (منهج) جديد</button><span class="sp"></span><button class="btn ghost" id="resetz">↩️ استعادة المنهج الافتراضي</button></div></div>`;
  };
  const catDialog = (c, onOk) => {
    let icon = (c && c.icon) || '🌸';
    const m = modal({ title: c ? '✏️ تعديل القسم' : '➕ قسم جديد في زاد الطفل', body: `<div class="field"><label>اسم القسم</label><input class="inp" id="zcn" value="${esc(c ? c.name : '')}" placeholder="مثال: السيرة النبوية"></div>
      <div class="field"><label>الأيقونة</label><div class="row" id="zci" style="flex-wrap:wrap;gap:4px">${ICONS.map(x => `<button type="button" class="chip" data-ic="${x}" style="font-size:22px;cursor:pointer;border:2px solid ${x === icon ? 'var(--teal,#0f5c55)' : 'transparent'}">${x}</button>`).join('')}</div></div>
      ${c ? '' : `<div class="field"><label>البنود (اختياري) — كل بند في سطر</label><textarea class="inp" id="zcitems" rows="6" placeholder="مولد النبي ﷺ\nالهجرة إلى المدينة"></textarea></div>`}`, foot: '<button class="btn" data-ok>💾 حفظ</button>' });
    $('#zci', m.el).onclick = e => { const b = e.target.closest('[data-ic]'); if (!b) return; icon = b.dataset.ic; $$('[data-ic]', m.el).forEach(x => x.style.borderColor = x === b ? 'var(--teal,#0f5c55)' : 'transparent'); };
    $('[data-ok]', m.el).onclick = () => { const name = $('#zcn', m.el).value.trim(); if (!name) return toast('اكتب اسم القسم'); const items = c ? null : ($('#zcitems', m.el).value || '').split('\n').map(x => x.trim()).filter(Boolean); m.close(); onOk(name, icon, items); };
    setTimeout(() => $('#zcn', m.el).focus(), 50);
  };
  draw();
  box.onclick = async e => {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset; const z = Z();
    const ij = v => v.split('|').map(Number);
    if (t.id === 'zcadd') return catDialog(null, (name, icon, items) => { z.push({ id: 'z_' + uid(), name, icon, items: [...new Set(items)] }); put(z, '✔️ أُضيف قسم «' + name + '»'); });
    if (t.id === 'resetz') { if (await confirmBox('استعادة منهج زاد الطفل الافتراضي؟ ستُحذف الأقسام والبنود التي أضفتها.', '↩️ استعادة')) { saveSettings({ zad: null }); toast('تمت الاستعادة'); draw(); } return; }
    if (d.zren != null) return catDialog(z[+d.zren], (name, icon) => { Object.assign(z[+d.zren], { name, icon }); put(z, '✔️ حُفظ'); });
    if (d.zcdel != null) { const c = z[+d.zcdel]; if (await confirmBox(`حذف قسم «${esc(c.name)}» وبنوده (${c.items.length})؟<br><span class="small">تسجيلات الطلاب السابقة تبقى محفوظة.</span>`, '🗑️ حذف القسم')) { z.splice(+d.zcdel, 1); put(z, '🗑️ حُذف القسم'); } return; }
    if (d.zup != null || d.zdn != null) { const i = +(d.zup != null ? d.zup : d.zdn), k = d.zup != null ? i - 1 : i + 1; [z[i], z[k]] = [z[k], z[i]]; return put(z); }
    if (d.iup != null || d.idn != null) { const [i, j] = ij(d.iup != null ? d.iup : d.idn), k = d.iup != null ? j - 1 : j + 1; const it = z[i].items; [it[j], it[k]] = [it[k], it[j]]; return put(z); }
    if (d.idel != null) { const [i, j] = ij(d.idel); const nm = z[i].items[j]; if (await confirmBox(`حذف البند «${esc(nm)}»؟`, '🗑️ حذف')) { z[i].items.splice(j, 1); put(z, '🗑️ حُذف البند'); } return; }
    if (d.ied != null) { const [i, j] = ij(d.ied); const old = z[i].items[j]; const v = await promptBox('✏️ تعديل البند', old); if (v && v.trim() && v.trim() !== old) { z[i].items[j] = v.trim(); // تحديث اسم البند في تسجيلات الطلاب حتى لا تضيع
        T('records').forEach(r => { let ch = false; (r.zad || []).forEach(x => { if (x.cat === z[i].id && x.item === old) { x.item = v.trim(); ch = true; } }); if (r.zadRev && r.zadRev.items) r.zadRev.items = r.zadRev.items.map(k2 => k2 === z[i].id + '|' + old ? (ch = true, z[i].id + '|' + v.trim()) : k2); if (ch) save('records', r); });
        put(z, '✔️ عُدّل البند'); } return; }
    if (d.iadd != null || d.ibulk != null) {
      const i = +(d.iadd != null ? d.iadd : d.ibulk); let lines;
      if (d.ibulk != null) { const v = await promptBox('📋 إضافة عدة بنود إلى «' + z[i].name + '» — كل بند في سطر', '', true); if (!v) return; lines = v.split('\n'); }
      else { const inp = $(`[data-inew="${i}"]`, box); lines = inp.value.split(/\n/); if (!inp.value.trim()) return toast('اكتب البند أولاً'); }
      const add = lines.map(x => x.trim()).filter(x => x && !z[i].items.includes(x)); if (!add.length) return toast('البند موجود مسبقاً');
      z[i].items.push(...add); put(z, '✔️ أُضيف ' + (add.length > 1 ? add.length + ' بنود' : 'البند')); const ni = $(`[data-inew="${i}"]`, box); if (ni) ni.focus(); return;
    }
  };
  box.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.inew != null) { e.preventDefault(); $(`[data-iadd="${e.target.dataset.inew}"]`, box).click(); } };
  box.onpaste = e => { const t = e.target; if (!t.dataset || t.dataset.inew == null) return; const tx = (e.clipboardData || window.clipboardData).getData('text'); if (/\n/.test(tx.trim())) { e.preventDefault(); t.value = tx; $(`[data-iadd="${t.dataset.inew}"]`, box).click(); } };
}
