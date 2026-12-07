/* ===================== 🔐 الصلاحيات لكل بنود البرنامج =====================
   المدير له كل الصلاحيات دائماً. وتُضبط صلاحيات المشرفين والمعلمين من الإعدادات،
   ويمكن تخصيص صلاحيات مستخدم بعينه بدلاً من صلاحيات دوره. المعلم يرى فصله وطلابه فقط. */
const PERM_GROUPS = [
  ['📖 المتابعة اليومية', [
    ['daily', 'الدخول على المتابعة اليومية والتسجيل'],
    ['dailyPast', 'التسجيل وتعديل الأيام السابقة (وليس اليوم فقط)'],
    ['recsDel', 'حذف وتنظيف سجلات المتابعة']]],
  ['👦 الطلاب', [
    ['students', 'عرض قائمة الطلاب وبياناتهم'],
    ['studentsEdit', 'إضافة طلاب وتعديل بياناتهم واستيرادهم'],
    ['studentsArchive', 'أرشفة الطلاب وتفعيلهم'],
    ['register', 'رابط التسجيل وطلبات التسجيل'],
    ['parentLink', 'صفحة الطالب وروابط أولياء الأمور']]],
  ['🏫 الفصول والمناهج', [
    ['classes', 'إدارة الفصول والمعلمين'],
    ['classSubjects', 'اختيار مناهج الفصل'],
    ['curAdd', 'إضافة مناهج جديدة ورفعها']]],
  ['📝 الاختبارات', [
    ['exams', 'الدخول على الاختبارات ورصد الدرجات'],
    ['examsCreate', 'إنشاء الاختبارات وتعديلها وحذفها']]],
  ['📊 التقارير والمتابعة', [
    ['reports', 'التقارير'],
    ['export', 'طباعة التقارير وتصديرها (Excel · Word · PDF)'],
    ['follower', '🔍 متابِع في المتابعة الداخلية (يفتح صفحتها ويضيف المتابعات ويظهر في قائمة المتابِعين)'],
    ['intView', '👁️ رؤية جميع المتابعات الداخلية (بدون إضافة)'],
    ['leaders', 'الأوائل والترتيب وشاشة الأوائل'],
    ['certs', 'الشهادات (إصدار وطباعة)'],
    ['certsDesign', 'تصميم الشهادات ورفع نماذج جديدة']]],
  ['💬 التواصل', [
    ['wa', 'إرسال رسائل واتساب لأولياء الأمور'],
    ['outbox', 'صندوق رسائل الواتساب (الإرسال نيابة عن المعلمين)']]],
  ['💰 الرسوم', [
    ['fees', 'الرسوم والسداد'],
    ['receipts', 'مراجعة إيصالات السداد واعتمادها']]],
  ['⚙️ النظام', [
    ['seeAll', 'رؤية جميع الفصول والطلاب (بدلاً من فصله فقط)'],
    ['settings', 'الإعدادات']]]
];
const PERM_KEYS = PERM_GROUPS.flatMap(g => g[1].map(x => x[0]));
const PERM_ROLES = [['supervisor', '🧑‍💼 المشرفون'], ['teacher', '👨‍🏫 المعلمون']];
const DEFAULT_PERMS = {
  supervisor: Object.fromEntries(PERM_KEYS.map(k => [k, k !== 'settings'])),
  teacher: { daily: true, dailyPast: true, recsDel: true, students: true, studentsEdit: false, studentsArchive: false, register: false, parentLink: true, classes: false, classSubjects: true, curAdd: true, exams: true, examsCreate: true, reports: true, export: true, follower: false, intView: false, leaders: true, certs: true, certsDesign: false, wa: true, outbox: false, fees: false, receipts: false, seeAll: false, settings: false }
};
function permOf(role, uid, k) {
  const st = S.settings || {}; const u = (st.permsUser || {})[uid];
  if (u && k in u) return !!u[k];
  const r = (st.perms || {})[role]; if (r && k in r) return !!r[k];
  return !!(DEFAULT_PERMS[role] || {})[k];
}
function can(k) {
  if (isLocal() || !S.me) return true;
  if (S.me.role === 'admin') return true;
  return permOf(S.me.role, S.me.id, k);
}
function denied(k) { if (can(k)) return false; toast('🔒 ليست لديك صلاحية لهذا — راجع الإدارة'); return true; }

/* ——— شاشة الصلاحيات في الإعدادات ——— */
function permsSettings(box) {
  let who = 'teacher'; // دور أو معرّف مستخدم
  const users = T('users').filter(u => u.role !== 'admin').sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const draw = () => {
    const user = users.find(u => u.id === who); const role = user ? user.role : who;
    const ov = user ? ((S.settings.permsUser || {})[user.id] || {}) : null;
    box.innerHTML = `<div class="card"><h3>🔐 الصلاحيات</h3>
      <p class="small muted">المدير له كل الصلاحيات دائماً. اختر الدور لضبط صلاحيات جميع أفراده، أو اختر مستخدماً بعينه لتخصيص صلاحياته. <b>المعلم يرى فصله وطلابه وما يخصه فقط</b> ما لم تمنحه «رؤية جميع الفصول».</p>
      <div class="row" style="gap:6px;flex-wrap:wrap">${PERM_ROLES.map(([k, t]) => `<button class="btn sm ${who === k ? '' : 'light'}" data-who="${k}">${t}</button>`).join('')}
        <select class="inp" id="pm-user" style="width:auto"><option value="">👤 مستخدم محدد…</option>${users.map(u => `<option value="${u.id}" ${who === u.id ? 'selected' : ''}>${esc(u.name)} — ${ROLE_AR[u.role] || u.role}${(S.settings.permsUser || {})[u.id] ? ' ✳️' : ''}</option>`).join('')}</select></div>
      ${user ? `<div class="card small" style="background:#fdf8ea;margin-top:10px">تخصيص صلاحيات <b>${esc(user.name)}</b>. البنود غير المعدّلة تتبع صلاحيات «${ROLE_AR[user.role]}». <button class="btn sm ghost" id="pm-reset">↩️ إلغاء التخصيص</button></div>` : ''}
      <div class="row" style="margin:10px 0;gap:6px"><button class="btn sm light" id="pm-all">✅ منح الكل</button><button class="btn sm light" id="pm-none">⛔ منع الكل</button><button class="btn sm ghost" id="pm-def">↩️ الافتراضي</button></div>
      ${PERM_GROUPS.map(([g, items]) => `<div class="rep-sec" style="margin-top:12px">${g}</div>${items.map(([k, t]) => { const on = permOf(role, user ? user.id : '', k); const custom = ov && k in ov;
        return `<label class="list-item perm-row" style="cursor:pointer;gap:10px"><span class="sw ${on ? 'on' : ''}"><input type="checkbox" data-pk="${k}" ${on ? 'checked' : ''}></span><span style="flex:1">${t}${custom ? ' <span class="chip gold" style="font-size:12px">مخصص</span>' : ''}</span></label>`; }).join('')}`).join('')}
    </div>`;
  };
  const setP = (k, v) => {
    const user = users.find(u => u.id === who);
    if (user) { const pu = Object.assign({}, S.settings.permsUser || {}); pu[user.id] = Object.assign({}, pu[user.id] || {}, { [k]: v }); saveSettings({ permsUser: pu }); }
    else { const p = Object.assign({}, S.settings.perms || {}); p[who] = Object.assign({}, DEFAULT_PERMS[who], p[who] || {}, { [k]: v }); saveSettings({ perms: p }); }
  };
  const setAll = vals => {
    const user = users.find(u => u.id === who);
    if (user) { const pu = Object.assign({}, S.settings.permsUser || {}); pu[user.id] = vals; saveSettings({ permsUser: pu }); }
    else { const p = Object.assign({}, S.settings.perms || {}); p[who] = vals; saveSettings({ perms: p }); }
  };
  box.onchange = e => {
    if (e.target.id === 'pm-user') { who = e.target.value || 'teacher'; return draw(); }
    const k = e.target.dataset.pk; if (k) { setP(k, e.target.checked); toast('✔️ حُفظت الصلاحية'); draw(); }
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.who) { who = b.dataset.who; draw(); }
    if (b.id === 'pm-all' || b.id === 'pm-none') { setAll(Object.fromEntries(PERM_KEYS.map(k => [k, b.id === 'pm-all']))); toast('✔️ حُفظ'); draw(); }
    if (b.id === 'pm-def') { const user = users.find(u => u.id === who); setAll(user ? undefined : null); if (user) { const pu = Object.assign({}, S.settings.permsUser || {}); delete pu[user.id]; saveSettings({ permsUser: pu }); } toast('↩️ أُعيدت الصلاحيات الافتراضية'); draw(); }
    if (b.id === 'pm-reset') { const pu = Object.assign({}, S.settings.permsUser || {}); delete pu[who]; saveSettings({ permsUser: pu }); toast('↩️ أُلغي التخصيص'); draw(); }
  };
  draw();
}
