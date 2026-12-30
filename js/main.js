/* ===================== التشغيل والتنقل ===================== */
const ROUTES = { home: viewHome, daily: viewDaily, students: viewStudents, register: viewRegister, classes: viewClasses, reports: viewReports, exams: viewExams, leaders: viewLeaders, fees: viewFees, settings: viewSettings, outbox: viewOutbox, internal: viewInternal, intnotes: viewIntNotes, monitor: viewMonitor, certs: viewCerts };
const URLQ = new URLSearchParams(location.search);

/* تحديث بعد المزامنة في الخلفية: لا يعيد بناء شاشة اختبار الطلاب حتى لا يُغلق عرض السورة أو الدرس المفتوح */
function bgRender() { if (/^#\/exams\/run\//.test(location.hash) && typeof window.XR_SOFT === 'function' && document.getElementById('xrl')) { try { window.XR_SOFT(); } catch (e) {} return; } render(); }
function render() {
  const app = $('#app');
  if (URLQ.get('p')) return viewParent(app, URLQ.get('p'));
  if (URLQ.get('reg')) return viewRegForm(app);
  if (S.server && !S.token) return viewLogin(app);
  const [, page = 'home', sub, arg] = (location.hash || '#/home').split('/');
  if (page === 'tv') return viewTV(app);
  const ROUTE_PERM = { daily: 'daily', students: 'students', register: 'register', classes: 'classes', exams: 'exams', reports: 'reports', certs: 'certs', outbox: 'outbox', leaders: 'leaders', fees: 'fees', settings: 'settings' };
  if ((page === 'internal' && !canIntPage() && !(sub === 'tt' && canTT())) || (ROUTE_PERM[page] && !can(ROUTE_PERM[page]))) { toast('🔒 ليست لديك صلاحية للدخول على هذا القسم'); location.hash = '#/home'; return; }
  if (page !== 'daily' && typeof DAY !== 'undefined') DAY._dr = false; // تظهر قائمة الطلاب عند كل دخول للمتابعة اليومية
  const fn = ROUTES[page] || viewHome;
  const scrollY = window.scrollY;
  const keep = app._page === page + '/' + (sub || '');
  app.innerHTML = shell(page in ROUTES ? page : 'home');
  bindShell();
  fn($('#view'), sub, arg);
  if (page === 'home' || page === 'daily' || !(page in ROUTES)) { intNoticeInject($('#view')); intAssignNotice($('#view')); }
  if ((page === 'home' || page === 'daily' || page === 'internal' || page === 'monitor' || !(page in ROUTES)) && typeof cmtNoticeHTML === 'function') { const h = cmtNoticeHTML(); if (h) $('#view').insertAdjacentHTML('afterbegin', h); }
  if ((page === 'home' || page === 'daily' || page === 'exams' || !(page in ROUTES)) && typeof examRemindHTML === 'function' && !/^#\/exams\/(run|edit|grade)/.test(location.hash)) { const h2 = examRemindHTML(); if (h2) $('#view').insertAdjacentHTML('afterbegin', h2); }
  app._page = page + '/' + (sub || '');
  if (keep) window.scrollTo(0, scrollY);
}
let NAVN = 0;
function syncBack() { document.body.classList.toggle('at-home', !location.hash || /^#\/(home)?$/.test(location.hash)); }
function playLocked() { return !!document.querySelector('#modal-root .modal-bg[data-lock]'); }
let LASTH = location.hash;
function goBack() { if (playLocked()) return toast('📱 الطالب في اختبار تفاعلي — أنهِ الاختبار أو اضغط ✕ للخروج'); if ($('#modal-root') && $('#modal-root').innerHTML.trim()) { $('#modal-root').innerHTML = ''; return; } if (NAVN > 0) { NAVN -= 2; history.back(); } else location.hash = '#/home'; }
window.addEventListener('hashchange', () => { if (playLocked() && location.hash !== LASTH) { history.pushState(null, '', LASTH); toast('📱 الطالب في اختبار تفاعلي — أنهِ الاختبار أو اضغط ✕ للخروج'); return; } LASTH = location.hash; if (!/^#\/exams\/run\//.test(location.hash)) { document.body.classList.remove('xr-full'); const f = document.getElementById('xrfab'); if (f) f.remove(); } NAVN++; $('#modal-root').innerHTML = ''; syncBack(); render(); window.scrollTo(0, 0); });
syncBack();

/* ——— بيانات تجريبية من كشوفك ——— */
function loadDemo() {
  const names1 = ['البراء أحمد محمد بامشموس', 'خالد رايد حميد المالكي', 'صالح بن مبارك صالح المعيوف', 'عمر عصام عبدالقادر الشهاري', 'فارس عبدالرحمن حمد القرينيس', 'فيصل خالد حسن القحطاني', 'مالك عبدالله صالح العمودي', 'محمد عبدالله بطي القحطاني'];
  const names2 = ['إبراهيم محمد الدوسري', 'اسامة محمد مأمون النابلسي', 'أنس عبدالمجيد خميس الغامدي', 'تركي معاذ خالد العتيبي', 'تميم شريف فتحي', 'ناصر عبدالعزيز ناصر', 'يوسف رامي عفانه'];
  const t1 = save('users', { id: 'u_demo1', name: 'صلاح سالم', role: 'teacher', username: 'salah', active: true, phone: '0500000001' });
  const t2 = save('users', { id: 'u_demo2', name: 'السيد معوض', role: 'teacher', username: 'sayed', active: true, phone: '0500000002' });
  const c1 = save('classes', { id: 'c_demo1', name: 'فصل البراعم (١)', teacherId: t1.id, track: 'mixed', subjects: ['quran', 'noor', 'zad'] });
  const c2 = save('classes', { id: 'c_demo2', name: 'حلقة الصديق', teacherId: t2.id, track: 'quran', subjects: ['quran', 'zad'] });
  const mk = (n, cid, i) => save('students', { id: 's_demo_' + cid + i, name: n, status: 'active', classId: cid, guardianPhone: '05' + String(50000000 + i * 7919).slice(0, 8), guardianName: 'ولي أمر ' + n.split(' ')[1], birthDate: (2019 + i % 3) + '-0' + (1 + i % 9) + '-15', parentToken: token20(), direction: 'desc', fee: 600, source: 'manual', relation: 'أب' });
  const S1 = names1.map((n, i) => mk(n, c1.id, i)), S2 = names2.map((n, i) => mk(n, c2.id, i));
  ['محمد علي الزهراني', 'عبدالله فهد الشمري'].forEach((n, i) => save('students', { id: 's_pend' + i, name: n, status: 'pending', source: 'form', guardianPhone: '055123456' + i, guardianName: 'فهد', birthDate: '2020-03-0' + (i + 1), nationality: 'سعودي', parentToken: token20(), health: i ? 'حساسية من الفول السوداني' : 'لا' }));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const days = []; for (let d = addDays(todayISO(), -16); d <= todayISO(); d = addDays(d, 1)) if ([0, 1, 2, 3, 4].includes(parseISO(d).getDay())) days.push(d);
  const zcur = zadCurriculum();
  [[S1, true], [S2, false]].forEach(([list, noor]) => list.forEach((s, si) => {
    let pos = { s: 114, a: 1 }; let nl = 1 + si % 4, ni = 1; let rev = null;
    days.forEach((d, di) => {
      const r = { id: recId(s.id, d), studentId: s.id, classId: s.classId, date: d, att: Math.random() < .08 ? 'a' : Math.random() < .06 ? 'l' : 'p', errors: [], zad: [] };
      if (r.att !== 'a') {
        const c = Q.count(pos.s); const len = rnd(2, 5); const a2 = Math.min(c, pos.a + len - 1);
        r.hifz = { s1: pos.s, a1: pos.a, s2: pos.s, a2, grade: rnd(2, 5) }; r.hifz.pages = Q.pagesBetween(pos.s, pos.a, pos.s, a2);
        if (Math.random() < .3 && ayahTextAvailable(pos.s)) { const w = wordOf(pos.s, pos.a, 1); r.errors.push({ id: uid('e'), sub: 'hifz', s: pos.s, a: pos.a, w: 1, word: w, type: 'خطأ في الحركة', note: 'تم التصويب مع المعلم', fixed: Math.random() < .6 }); }
        if (rev) { r.review = Object.assign({}, rev, { grade: rnd(3, 5) }); r.review.pages = Q.pagesBetween(rev.s1, rev.a1, rev.s2, rev.a2); }
        rev = { s1: r.hifz.s1, a1: 1, s2: r.hifz.s2, a2: a2 };
        pos = a2 >= c ? { s: pos.s - 1, a: 1 } : { s: pos.s, a: a2 + 1 };
        if (noor) { const L = NOORANIA[nl - 1]; const to = Math.min(L.items.length, ni + rnd(6, 15)); r.noor = { lesson: nl, from: ni, to, grade: rnd(2, 5) }; if (Math.random() < .3) r.errors.push({ id: uid('e'), sub: 'noor', lesson: nl, item: ni + 1, word: L.items[ni], type: 'خطأ في الحرف', note: '', fixed: false }); ni = to + 1; if (ni > L.items.length) { nl = Math.min(NOORANIA.length, nl + 1); ni = 1; } }
        if (di % 2 === 0) { const z = zcur[di % zcur.length]; r.zad.push({ cat: z.id, item: z.items[(di / 2 + si) % z.items.length | 0], grade: rnd(3, 5) }); }
        r.behavior = rnd(3, 5);
        if (Math.random() < .25) r.note = ['أحسنت، ممتاز 👏', 'يحتاج مراجعة في البيت', 'تحسن ملحوظ'][rnd(0, 2)];
      }
      save('records', r);
    });
    if (si % 3 !== 2) save('payments', { id: uid('p'), studentId: s.id, amount: si % 3 === 0 ? 600 : 300, date: days[0], method: 'نقداً', receipt: si + 1 });
  }));
  saveSettings({ supervisor: 'محمود يحيى', feeDefault: 600 });
}

/* ——— بدء التشغيل ——— */
(function boot() {
  loadLocal();
  const sp = URLQ.get('s') || ((URLQ.get('p') || URLQ.get('reg')) && !S.server && !localStorage.getItem('tz_local') ? window.DEFAULT_SERVER : '');
  if (sp && /^https:\/\/script\.google/.test(sp) && sp !== S.server) {
    S.server = sp;
    if (!URLQ.get('p') && !URLQ.get('reg')) { localStorage.setItem(LS.server, sp); history.replaceState(null, '', location.pathname + location.hash); }
  }
  // الدخول من بوابة المجمع مباشرة (تذكرة لمرة واحدة #ibt=...)
  const ibt = /[#&]ibt=([A-Za-z0-9]{20,80})/.exec(location.hash || '');
  if (ibt && S.server) {
    history.replaceState(null, '', location.pathname + location.search);
    document.getElementById('app').innerHTML = '<div class="splash"><img src="assets/logo-ibntaymiyah.jpg"><div>⏳ جاري الدخول…</div></div>';
    api('ticketLogin', { ticket: ibt[1], app: 'halaqat' }).then(r => {
      if (!r.ok) { toast('⚠️ ' + r.error, 5000); render(); return; }
      localStorage.removeItem('tz_local'); S.token = r.token; S.me = r.user; saveSession(); sessionStorage.setItem('tz_hello', r.user.name);
      location.replace(location.pathname + '#/home'); location.reload();
    }).catch(() => { toast('⚠️ تعذر الاتصال بالخادم — تحقق من الإنترنت', 5000); render(); });
    return;
  }
  // الدخول المباشر برابط المعلم الشخصي (?k=...)
  if (URLQ.get('k') && S.server) {
    const k = URLQ.get('k'); history.replaceState(null, '', location.pathname + (URLQ.get('s') ? '?s=' + encodeURIComponent(URLQ.get('s')) : ''));
    document.getElementById('app').innerHTML = '<div class="splash"><img src="assets/logo-ibntaymiyah.jpg"><div>⏳ جاري الدخول…</div></div>';
    api('keyLogin', { k }).then(async r => {
      if (!r.ok) { toast('⚠️ ' + r.error, 5000); render(); return; }
      localStorage.removeItem('tz_local'); if (URLQ.get('s')) localStorage.setItem(LS.server, S.server); S.token = r.token; S.me = r.user; saveSession(); sessionStorage.setItem('tz_hello', r.user.name);
      location.replace(location.pathname + '#/home'); location.reload();
    }).catch(() => { toast('⚠️ تعذر الاتصال بالخادم — تحقق من الإنترنت', 5000); render(); });
    return;
  }
  render();
  if (sessionStorage.getItem('tz_hello')) { toast('👋 أهلاً أستاذ ' + sessionStorage.getItem('tz_hello') + ' — تم الدخول', 3500); sessionStorage.removeItem('tz_hello'); }
  if (!URLQ.get('p') && !URLQ.get('reg') && S.token) pull(true).then(ok => { if (ok) { bgRender(); autoEnableCurricula(); } });
  else if (!URLQ.get('p') && !URLQ.get('reg') && isLocal()) autoEnableCurricula();
  setInterval(() => { if (S.token && !document.hidden && !$('.modal-bg')) pull(true).then(ok => ok && !$('.modal-bg') && !location.hash.startsWith('#/tv') && bgRender()); }, 120000);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  /* تحديث تلقائي: إذا نُشرت نسخة أحدث يُحدَّث التطبيق وحده دون أن يضغط المستخدم شيئاً */
  const myV = ((document.querySelector('script[src*="main.js?v="]') || {}).src || '').split('v=')[1];
  const chkV = async () => { if (!myV || location.protocol !== 'https:' || $('.modal-bg')) return; try { const h = await (await fetch('index.html?chk=' + Date.now(), { cache: 'no-store' })).text(); const m = h.match(/main\.js\?v=(\d+)/); if (m && m[1] !== myV && sessionStorage.getItem('tz_autoupd') !== m[1]) { sessionStorage.setItem('tz_autoupd', m[1]); appRefresh(); } } catch (e) {} };
  setTimeout(chkV, 4000); document.addEventListener('visibilitychange', () => { if (!document.hidden) chkV(); }); setInterval(chkV, 600000);
})();
