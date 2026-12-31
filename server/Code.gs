/**
 * خادم «منصة متابعة الحلقات» — Google Sheets + Apps Script
 * جمعية تعلم للقرآن وعلومه (فرع الخبر والدمام) — مجمع ابن تيمية القرآني
 *
 * طريقة التركيب (مرة واحدة):
 * 1) أنشئ Google Sheet جديداً (يفضل من حساب المجمع) ثم: الإضافات ← Apps Script
 * 2) الصق هذا الملف كاملاً مكان Code.gs واحفظ
 * 3) شغّل الدالة setup مرة واحدة ووافق على الصلاحيات
 * 4) نشر ← نشر جديد ← تطبيق ويب: التنفيذ بصفتي، الوصول: أي شخص
 * 5) انسخ رابط الويب (ينتهي بـ /exec) والصقه في التطبيق: الإعدادات ← الربط بالخادم
 *
 * عند تحديث هذا الملف لاحقاً: نشر ← إدارة عمليات النشر ← تعديل ← إصدار جديد (حتى لا يتغير الرابط)
 * (أو ضع server/Loader.gs في المحرر بدلاً من هذا الملف ليتحدث الخادم تلقائياً من GitHub كل 10 دقائق)
 */

var TABLES = {
  students: ['id', 'name', 'status', 'classId', 'guardianName', 'guardianPhone', 'updatedAt', 'json'],
  classes:  ['id', 'name', 'teacherId', 'track', 'updatedAt', 'json'],
  users:    ['id', 'name', 'username', 'role', 'active', 'updatedAt', 'json'],
  records:  ['id', 'studentId', 'classId', 'date', 'updatedAt', 'json'],
  payments: ['id', 'studentId', 'date', 'amount', 'updatedAt', 'json'],
  invites:  ['id', 'phone', 'name', 'sentAt', 'updatedAt', 'json'],
  exams:    ['id', 'title', 'kind', 'date', 'updatedAt', 'json'],
  results:  ['id', 'examId', 'studentId', 'classId', 'date', 'updatedAt', 'json'],
  settings: ['id', 'updatedAt', 'json'],
  outbox:   ['id', 'by', 'studentId', 'status', 'createdAt', 'updatedAt', 'json'], // رسائل المعلمين المحوّلة للإدارة لترسلها من واتسابها
  receipts: ['id', 'studentId', 'status', 'amount', 'ref', 'createdAt', 'updatedAt', 'json'], // إيصالات السداد التي يرفعها أولياء الأمور
  internal: ['id', 'sid', 'studentId', 'classId', 'date', 'fid', 'updatedAt', 'json'], // المتابعة الداخلية: لا تُرسل لولي الأمر أبداً
  comments: ['id', 'target', 'classId', 'by', 'to', 'at', 'updatedAt', 'json'] // تعليقات وملاحظات وتعليمات الإدارة على المتابعات
};
var SECRET_FIELDS = ['passHash', 'loginKey'];

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABLES).forEach(function (t) { sheet_(t); });
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('ورقة1');
  if (s1 && ss.getSheets().length > 1) { try { ss.deleteSheet(s1); } catch (e) {} }
  receiptsFolder_(); // لطلب صلاحية Google Drive لحفظ إيصالات الرسوم
  return 'تم التجهيز';
}

function subFolder_(name) {
  var props = PropertiesService.getScriptProperties(); var key = 'FOLDER_' + name;
  var id = props.getProperty(key);
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder({ media: 'تسجيلات التسميع والاختبارات', sheets: 'أوراق إجابات الاختبارات', 'receipts-in': 'إيصالات السداد الواردة من أولياء الأمور', certs: 'نماذج الشهادات', exports: 'التصدير' }[name] || name);
  props.setProperty(key, f.getId()); return f;
}

function shareRcp_(file) { // رابط عرض وتحميل يفتح من أي جهاز دون تسجيل دخول
  try { if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
}

function receiptsFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('RECEIPTS_FOLDER');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder('إيصالات رسوم الحلقات — منصة متابعة الحلقات');
  props.setProperty('RECEIPTS_FOLDER', f.getId());
  return f;
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, TABLES[name].length).setValues([TABLES[name]]).setFontWeight('bold').setBackground('#0f5c55').setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
  }
  return sh;
}

function readAll_(name) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var cols = TABLES[name];
  var ji = cols.indexOf('json');
  var vals = sh.getRange(2, 1, last - 1, cols.length).getValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    var raw = vals[i][ji];
    if (!raw) continue;
    try { var o = JSON.parse(raw); o._row = i + 2; out.push(o); } catch (e) {}
  }
  return out;
}

function upsert_(name, rows) {
  var sh = sheet_(name);
  var cols = TABLES[name];
  var last = sh.getLastRow();
  var ids = last >= 2 ? sh.getRange(2, 1, last - 1, 1).getValues().map(function (r) { return String(r[0]); }) : [];
  var appends = [];
  rows.forEach(function (o) {
    if (!o || !o.id) return;
    delete o._row;
    if (!o.updatedAt) o.updatedAt = Date.now();
    var line = cols.map(function (c) {
      if (c === 'json') return JSON.stringify(o);
      var v = o[c];
      if (v === undefined || v === null) return '';
      if (typeof v === 'object') return JSON.stringify(v);
      return v;
    });
    var idx = ids.indexOf(String(o.id));
    if (idx >= 0) sh.getRange(idx + 2, 1, 1, cols.length).setValues([line]);
    else { appends.push(line); ids.push(String(o.id)); }
  });
  if (appends.length) sh.getRange(sh.getLastRow() + 1, 1, appends.length, cols.length).setValues(appends);
}

function stripSecrets_(list) {
  return list.map(function (o) {
    var c = {}; for (var k in o) if (SECRET_FIELDS.indexOf(k) < 0 && k !== '_row') c[k] = o[k]; return c;
  });
}

function pwNorm_(v) { return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }).replace(/\s+/g, '').toLowerCase(); }
function hash_(s) {
  var salt = PropertiesService.getScriptProperties().getProperty('SALT');
  if (!salt) { salt = Utilities.getUuid(); PropertiesService.getScriptProperties().setProperty('SALT', salt); }
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + s, Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var sheetOk = false, err = '';
  try { var ss = SpreadsheetApp.getActiveSpreadsheet(); sheetOk = !!ss; if (!ss) err = 'الكود ليس داخل الجدول: افتحه من الجدول ← الإضافات ← Apps Script'; }
  catch (x) { err = 'لم تُمنح الصلاحيات: شغّل الدالة setup ووافق على الصلاحيات ثم انشر إصداراً جديداً'; }
  return json_({ ok: true, app: 'tahfeez', sheet: sheetOk, error: err, time: Date.now() });
}

function doPost(e) {
  var req = {};
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'طلب غير صالح' }); }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var out = route_(req);
    try { examRemindDaily_(); } catch (e3) {} // تذكير يومي بالاختبارات غير المكتملة (مرة واحدة في اليوم بعد الظهر)
    return json_(out);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function settings_() {
  var s = readAll_('settings').filter(function (x) { return x.id === 'main'; })[0];
  return s || { id: 'main' };
}

function session_(token) {
  if (!token) return null;
  var uid = PropertiesService.getScriptProperties().getProperty('S_' + token);
  if (!uid) return null;
  var u = readAll_('users').filter(function (x) { return x.id === uid && x.active !== false; })[0];
  return u || null;
}

function route_(r) {
  var a = r.action;

  // ——— عام (بدون دخول) ———
  if (a === 'ping') return { ok: true, hasUsers: readAll_('users').length > 0 };
  if (a === 'trashList' || a === 'trashRestore' || a === 'restoreFromCopy') { var meT = session_(r.token); if (!meT || (meT.role !== 'admin' && meT.role !== 'supervisor')) return { ok: false, error: 'للإدارة فقط' }; return restoreApi_(a, r); }
  if (a === 'examRemindNow') { var me0 = session_(r.token); if (!me0 || (me0.role !== 'admin' && me0.role !== 'supervisor')) return { ok: false, error: 'للإدارة فقط' }; return examRemindDaily_(true); }

  if (a === 'bootstrap') { // إنشاء أول مدير ونقل البيانات المحلية
    if (readAll_('users').length > 0) return { ok: false, error: 'يوجد مستخدمون مسبقاً، سجّل الدخول' };
    var admin = r.admin;
    vaultSelf_(admin, admin.password); admin.passHash = hash_(admin.password); delete admin.password;
    admin.role = 'admin'; admin.active = true;
    upsert_('users', [admin]);
    if (r.data) Object.keys(r.data).forEach(function (t) {
      if (TABLES[t] && t !== 'users' && r.data[t] && r.data[t].length) upsert_(t, r.data[t]);
    });
    var tok = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('S_' + tok, admin.id);
    return { ok: true, token: tok, user: stripSecrets_([admin])[0] };
  }

  if (a === 'vaultPut') { try { vaultPut_(r, false); } catch (e) {} return { ok: true }; } // التطبيقات الأخرى تُبلغ بيانات الدخول (كتابة فقط)

  if (a === 'ssoVerify') return ssoVerify_(r);   // التطبيقات الأخرى تتحقق من اسم مستخدم البوابة وكلمة مروره
  if (a === 'ssoRedeem') return ssoRedeem_(r);   // تذكرة دخول لمرة واحدة صادرة من البوابة
  if (a === 'ticketLogin') { // الحلقات والروضة: الدخول بتذكرة البوابة دون كتابة البيانات
    var tr = ssoRedeem_({ ticket: r.ticket, app: r.app === 'rawda' ? 'rawda' : 'halaqat', full: true });
    if (!tr.ok) return tr;
    var tt = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('S_' + tt, tr.u.id);
    return { ok: true, token: tt, user: stripSecrets_([tr.u])[0] };
  }

  if (a === 'portalPublic') { var pc0 = portalCfg_(); return { ok: true, info: pc0.info }; } // اسم البوابة ووصفها لصفحة الدخول

  if (a === 'login') {
    // يقبل الأرقام العربية (٠١٢) والفارسية، والمسافات، والأحرف الكبيرة والصغيرة، ورقم الجوال بصيغة 966 أو +966
    var nd = function (v) { return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }).replace(/\s+/g, '').toLowerCase(); };
    var nu = function (v) { v = nd(v); if (/^\+?9665\d{8}$/.test(v)) v = '0' + v.replace(/^\+?966/, ''); if (/^5\d{8}$/.test(v)) v = '0' + v; return v; };
    var want = nu(r.username);
    var users = readAll_('users').filter(function (x) { return x.active !== false && x.username; });
    var u = users.filter(function (x) { return nu(x.username) === want; })[0];
    if (!u) return { ok: false, error: 'اسم المستخدم غير موجود — تأكد منه أو اطلبه من الإدارة' };
    var pw = String(r.password == null ? '' : r.password);
    if (u.passHash !== hash_(pw) && u.passHash !== hash_(nd(pw)) && u.passHash !== hash_(pw.trim())) return { ok: false, error: 'كلمة المرور غير صحيحة' };
    vaultSelf_(u, pw);
    if (r.app !== 'portal' && !portalOk_(u, 'halaqat')) return { ok: false, error: PORTAL_NO_HALAQAT_ };
    var t = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('S_' + t, u.id);
    return { ok: true, token: t, user: stripSecrets_([u])[0] };
  }

  if (a === 'keyLogin') { // الدخول المباشر برابط شخصي للمعلم
    var k = String(r.k || '').trim();
    var uk = k.length >= 16 ? readAll_('users').filter(function (x) { return x.loginKey && x.loginKey === k && x.active !== false; })[0] : null;
    if (!uk) return { ok: false, error: 'رابط الدخول غير صالح أو تم تجديده — اطلب رابطاً جديداً من الإدارة' };
    if (!portalOk_(uk, 'halaqat')) return { ok: false, error: PORTAL_NO_HALAQAT_ };
    var tk2 = Utilities.getUuid();
    PropertiesService.getScriptProperties().setProperty('S_' + tk2, uk.id);
    return { ok: true, token: tk2, user: stripSecrets_([uk])[0] };
  }

  if (a === 'parentReceiptRead' || a === 'parentReceiptSubmit') return parentReceipt_(a, r);

  if (a === 'parentExamSubmit') { // الطالب يحل ورقة الاختبار التفاعلية من صفحته
    var stx = readAll_('students').filter(function (x) { return x.parentToken && x.parentToken === r.t; })[0];
    if (!stx) return { ok: false, error: 'الرابط غير صحيح' };
    var exx = readAll_('exams').filter(function (e) { return e.id === r.examId; })[0];
    if (!exx || !exx.interactive || (exx.classIds || []).indexOf(stx.classId) < 0) return { ok: false, error: 'هذا الاختبار غير متاح للحل' };
    var rid = exx.id + '|' + stx.id;
    var old = readAll_('results').filter(function (x) { return x.id === rid; })[0];
    if (old && old.selfDone) return { ok: false, error: 'تم تسليم هذا الاختبار من قبل' };
    if (old && old.examiner && !old.selfDone && old.pct != null) return { ok: false, error: 'صحّح المعلم هذا الاختبار — لا يمكن حله الآن' };
    var row = old ? JSON.parse(JSON.stringify(old)) : { id: rid, examId: exx.id, studentId: stx.id, classId: stx.classId, date: exx.date, subj: {}, q: {} };
    delete row._row;
    if (!row.pq && r.pq) row.pq = r.pq;
    row.ans = r.ans || {}; row.q = r.q || {}; row.subj = r.subj || {}; row.total = r.total; row.pct = r.pct; row.grade = r.grade || '';
    row.selfDone = true; row.selfAt = new Date().toISOString(); row.selfBy = 'الطالب من صفحته'; row.classId = stx.classId;
    if (JSON.stringify(row).length > 48000) { for (var kk in row.ans) if (/@w$/.test(kk)) delete row.ans[kk]; row.wDropped = true; } // حد خلية الجدول
    upsert_('results', [row]);
    return { ok: true };
  }

  if (a === 'regInfo') {
    var st = settings_();
    return { ok: true, settings: publicSettings_(st), classes: readAll_('classes').map(function (c) { return { id: c.id, name: c.name, track: c.track }; }) };
  }

  if (a === 'register') {
    var st2 = settings_();
    if (st2.regClosed) return { ok: false, error: 'التسجيل مغلق حالياً' };
    var f = r.student || {};
    if (!f.name || !f.guardianPhone) return { ok: false, error: 'الاسم وجوال ولي الأمر مطلوبان' };
    var REQ = { name: 'اسم الطالب', idNumber: 'السجل المدني', nationality: 'الجنسية', birthDate: 'تاريخ الميلاد', guardianName: 'اسم ولي الأمر', guardianId: 'هوية ولي الأمر', guardianPhone: 'جوال ولي الأمر', phone2: 'الجوال الآخر', relation: 'صلة القرابة', work: 'جهة العمل', background: 'الخلفية السابقة', health: 'الحالة الصحية' };
    for (var rk in REQ) if (!String(f[rk] == null ? '' : f[rk]).trim()) return { ok: false, error: 'الخانة مطلوبة: ' + REQ[rk] };
    var dup = readAll_('students').filter(function (x) { return x.idNumber && f.idNumber && String(x.idNumber) === String(f.idNumber); })[0];
    if (dup) return { ok: false, error: 'هذا الطالب مسجل مسبقاً (رقم السجل مكرر)' };
    f.id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    f.status = 'pending';
    f.source = 'form';
    f.parentToken = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    f.createdAt = Date.now(); f.updatedAt = Date.now();
    upsert_('students', [f]);
    return { ok: true, id: f.id };
  }

  if (a === 'parent') { // صفحة الطالب لولي الأمر
    var stu = readAll_('students').filter(function (x) { return x.parentToken && x.parentToken === r.t; })[0];
    if (!stu) return { ok: false, error: 'الرابط غير صحيح أو منتهي' };
    var cls = readAll_('classes').filter(function (c) { return c.id === stu.classId; })[0] || null;
    var users = readAll_('users');
    var teacher = cls ? users.filter(function (u) { return u.id === cls.teacherId; })[0] : null;
    var allRecs = readAll_('records');
    var recs = allRecs.filter(function (x) { return x.studentId === stu.id; });
    var mates = readAll_('students').filter(function (x) { return x.classId === stu.classId && x.status === 'active'; }).map(function (x) { return { id: x.id, name: x.name }; });
    var mateRecs = allRecs.filter(function (x) { return x.classId === stu.classId; }).map(function (x) { return { studentId: x.studentId, date: x.date, hifz: x.hifz ? { pages: x.hifz.pages, grade: x.hifz.grade } : null, review: x.review ? { pages: x.review.pages, grade: x.review.grade } : null, att: x.att, noor: x.noor ? { grade: x.noor.grade } : null, zad: x.zad ? x.zad.map(function (z) { return { grade: z.grade }; }) : null }; });
    var st3 = settings_();
    var pays = st3.parentShowFees === false ? [] : readAll_('payments').filter(function (p) { return p.studentId === stu.id; });
    var safe = {}; for (var k in stu) if (['idNumber', 'guardianId', 'parentToken', '_row'].indexOf(k) < 0) safe[k] = stu[k];
    var myRcp = readAll_('receipts').filter(function (x) { return (x.alloc || []).some(function (q) { return q.studentId === stu.id; }); }).map(function (x) { return { id: x.id, date: x.date, amount: x.amount, status: x.status, reason: x.reason || '', payer: x.payer || '', createdAt: x.createdAt, mine: ((x.alloc || []).filter(function (q) { return q.studentId === stu.id; })[0] || {}).amount }; });
    var myRes = readAll_('results').filter(function (x) { return x.studentId === stu.id && x.published !== false; });
    var exIds = myRes.map(function (x) { return x.examId; });
    var fullIds = myRes.filter(function (x) { return x.paperParent; }).map(function (x) { return x.examId; });
    var allEx = readAll_('exams');
    allEx.forEach(function (e) { if (e.interactive && (e.classIds || []).indexOf(stu.classId) >= 0 && exIds.indexOf(e.id) < 0) exIds.push(e.id); if (e.interactive) fullIds.push(e.id); });
    if (st3.parentShowExams === false) myRes = myRes.filter(function () { return false; });
    var myExams = allEx.filter(function (e) { return exIds.indexOf(e.id) >= 0; }).map(function (e) {
      if (fullIds.indexOf(e.id) >= 0) { var o = JSON.parse(JSON.stringify(e)); delete o._row; return o; } // ورقة تفاعلية أو ورقة ظاهرة لولي الأمر
      return { id: e.id, title: e.title, kind: e.kind, date: e.date, total: e.total, subjects: (e.subjects || []).map(function (s) { return { id: s.id, book: s.book, name: s.name, icon: s.icon, total: s.total, questions: (s.questions || []).map(function (q) { return { id: q.id, mark: q.mark }; }) }; }) };
    });
    return { ok: true, student: safe, cls: cls, teacher: teacher ? { name: teacher.name, phone: teacher.phone } : null, receipts: myRcp, results: myRes, exams: myExams,
      records: recs, payments: pays, mates: mates, mateRecords: mateRecs, settings: publicSettings_(st3) };
  }

  // ——— يتطلب دخولاً ———
  var me = session_(r.token);
  if (!me) return { ok: false, error: 'انتهت الجلسة، سجّل الدخول من جديد', auth: false };

  // ——— البوابة: الإعدادات والمستخدمون والصلاحيات ———
  if (/^portal/.test(a)) return portalRoute_(a, r, me);
  if (a !== 'hasSecret' && !portalOk_(me, 'halaqat')) return { ok: false, error: PORTAL_NO_HALAQAT_, auth: false };

  if (a === 'sync') {
    var data = {};
    Object.keys(TABLES).forEach(function (t) { data[t] = stripSecrets_(readAll_(t)); });
    if (me.role === 'teacher' && !perm_(me, 'seeAll')) { // المعلم يرى فصوله فقط (ما لم تُمنح له رؤية الجميع)
      var my = data.classes.filter(function (c) { return c.teacherId === me.id || (c.teacherIds || []).indexOf(me.id) >= 0; }).map(function (c) { return c.id; });
      var folT = perm_(me, 'follower'); // المعلم المتابِع يرى طلاب كل الفصول ليتابعهم
      if (!folT) data.students = data.students.filter(function (s) { return my.indexOf(s.classId) >= 0; });
      data.internal = (data.internal || []).filter(function (x) { return my.indexOf(x.classId) >= 0 || x.fid === me.id || x.enteredBy === me.id || x.kind === 'ttg'; }); // المجموعات العلاجية للاطلاع
      var myX = folT ? data.classes.map(function (c) { return c.id; }) : my; // معلم المتابعة الداخلية يختبر طلاب الفصول التي يتابعها
      data.records = data.records.filter(function (x) { return myX.indexOf(x.classId) >= 0; });
      data.results = data.results.filter(function (x) { return myX.indexOf(x.classId) >= 0; });
      data.exams = data.exams.filter(function (e) { return (e.classIds || []).some(function (c) { return myX.indexOf(c) >= 0; }); });
      data.outbox = data.outbox.filter(function (x) { return x.by === me.id; });
      data.comments = (data.comments || []).filter(function (c) { return c.to === me.id || c.by === me.id || my.indexOf(c.classId) >= 0 || (folT && /^int:/.test(c.target || '') && (c.fid === me.id)); });
      data.receipts = [];
      data.payments = []; data.invites = [];
      data.users = data.users.map(function (u) { return { id: u.id, name: u.name, role: u.role }; });
      data.settings = data.settings.map(function (x) { var c = {}; for (var k in x) if (k !== 'waToken' && k !== 'waInstance') c[k] = x[k]; return c; });
      if (!folT) data.classes = data.classes.filter(function (c) { return my.indexOf(c.id) >= 0; });
    }
    if (me.role !== 'admin') {
      if (!perm_(me, 'fees')) { data.payments = []; data.receipts = []; }
      else if (!perm_(me, 'receipts')) data.receipts = [];
      if (!perm_(me, 'follower') && !perm_(me, 'intView') && me.role !== 'teacher') data.internal = []; // المعلم يرى دائماً ملاحظات المتابعة على طلاب فصله
      if (me.role === 'teacher' && perm_(me, 'seeAll')) { data.users = data.users.map(function (u) { return { id: u.id, name: u.name, role: u.role }; }); data.receipts = []; data.payments = []; data.invites = []; }
    }
    return { ok: true, data: data, me: stripSecrets_([me])[0], time: Date.now() };
  }

  if (a === 'save') {
    if (!TABLES[r.table]) return { ok: false, error: 'جدول غير معروف' };
    if (me.role === 'teacher' && ['records', 'students', 'results', 'exams', 'outbox', 'classes', 'internal', 'comments'].indexOf(r.table) < 0) return { ok: false, error: 'لا تملك الصلاحية' };
    var rows = r.rows || [];
    if (r.table === 'comments') { // الكاتب يُثبت من الخادم، وتعليق غيرك لا يتغيّر منه إلا علامة «اطّلع»
      var curC = readAll_('comments'), nowC = Date.now();
      rows = rows.map(function (x) { var o = curC.filter(function (c) { return c.id === x.id; })[0];
        if (o && o.by !== me.id && me.role !== 'admin') { var k = JSON.parse(JSON.stringify(o)); delete k._row; k.seen = k.seen || {}; k.seen[me.id] = (x.seen || {})[me.id] || nowC; return k; }
        if (!o) { x.by = me.id; x.byName = me.name; x.byRole = me.role; } return x; });
      r.rows = rows;
    }
    if (r.table === 'internal') { if (!perm_(me, 'follower')) return { ok: false, error: 'ليست لديك صلاحية المتابعة الداخلية' }; rows.forEach(function (x) { x.enteredBy = me.id; }); }
    if (r.table === 'exams' && !perm_(me, 'examsCreate')) return { ok: false, error: 'ليست لديك صلاحية إنشاء الاختبارات' };
    if (r.table === 'exams' && me.role === 'teacher') { // اختبارات الإدارة المقفلة لا يعدّلها المعلم، ولا ينشئ إلا إن سمح المدير
      var st4 = settings_(); if (st4.teacherExams === false) return { ok: false, error: 'إنشاء الاختبارات للمعلمين غير مسموح' };
      var curEx = readAll_('exams');
      rows = rows.filter(function (x) { var o = curEx.filter(function (e) { return e.id === x.id; })[0]; return !(o && o.locked); });
      rows.forEach(function (x) { x.locked = false; });
      if (!rows.length) return { ok: false, error: 'هذا الاختبار وضعته الإدارة ولا يمكن تعديله' };
      r.rows = rows;
    }
    if (r.table === 'students' && me.role !== 'admin' && !perm_(me, 'studentsEdit') && !perm_(me, 'studentsArchive') && !perm_(me, 'daily')) return { ok: false, error: 'ليست لديك صلاحية تعديل الطلاب' };
    if ((r.table === 'payments' || r.table === 'receipts') && !perm_(me, 'fees')) return { ok: false, error: 'ليست لديك صلاحية الرسوم' };
    if (r.table === 'classes' && me.role === 'teacher') { // المعلم يغيّر مناهج فصله فقط، ولا يمس باقي بيانات الفصل
      var curCls = readAll_('classes');
      rows = rows.map(function (x) {
        var o = curCls.filter(function (c) { return c.id === x.id; })[0];
        if (!o || !(o.teacherId === me.id || (o.teacherIds || []).indexOf(me.id) >= 0)) return null;
        o.subjects = (x.subjects || []).filter(function (k) { return typeof k === 'string' && k.length < 40; }).slice(0, 40); o.subjSet = 1; o.updatedAt = x.updatedAt || Date.now();
        return o;
      }).filter(Boolean);
      if (!rows.length) return { ok: true, saved: 0 };
      r.rows = rows;
    }
    if (r.table === 'outbox' && me.role === 'teacher') rows.forEach(function (x) { x.by = me.id; x.byName = me.name; });
    if (r.table === 'users') {
      if (me.role !== 'admin') return { ok: false, error: 'للمدير فقط' };
      var old = readAll_('users');
      rows.forEach(function (u) {
        var o = old.filter(function (x) { return x.id === u.id; })[0];
        if (u.password) { vaultSelf_(u, u.password); u.passHash = hash_(pwNorm_(u.password)); delete u.password; } // تُحفظ موحّدة: أرقام إنجليزية، بلا مسافات، أحرف صغيرة
        else if (o) u.passHash = o.passHash;
        if (o && o.loginKey && !u.loginKey) u.loginKey = o.loginKey; // رابط الدخول المباشر يبقى كما هو
      });
    }
    upsert_(r.table, rows);
    return { ok: true, time: Date.now() };
  }

  if (a === 'del') {
    if (me.role === 'teacher' && ['records', 'results', 'exams', 'outbox', 'internal', 'comments'].indexOf(r.table) < 0) return { ok: false, error: 'لا تملك الصلاحية' };
    if (r.table === 'comments' && me.role !== 'admin' && readAll_('comments').some(function (c) { return (r.ids || []).indexOf(c.id) >= 0 && c.by !== me.id; })) return { ok: false, error: 'لا يُحذف إلا تعليقك' };
    if (r.table === 'exams' && me.role === 'teacher' && readAll_('exams').some(function (e) { return e.locked && (r.ids || []).indexOf(e.id) >= 0; })) return { ok: false, error: 'هذا الاختبار وضعته الإدارة ولا يمكن حذفه' };
    var sh = sheet_(r.table);
    var last = sh.getLastRow();
    if (last >= 2) {
      var ids = sh.getRange(2, 1, last - 1, 1).getValues().map(function (x) { return String(x[0]); });
      var ji = TABLES[r.table].indexOf('json'), trash = [];
      for (var i = ids.length - 1; i >= 0; i--) if ((r.ids || []).indexOf(ids[i]) >= 0) {
        if (['exams', 'results', 'records', 'internal', 'students'].indexOf(r.table) >= 0 && ji >= 0) { try { trash.push([new Date(), r.table, ids[i], me.name || me.id, String(sh.getRange(i + 2, ji + 1).getValue())]); } catch (eT) {} }
        sh.deleteRow(i + 2);
      }
      if (trash.length) { try { trash_().getRange(trash_().getLastRow() + 1, 1, trash.length, 5).setValues(trash); } catch (eT2) {} }
    }
    return { ok: true };
  }

  if (a === 'upload') { // رفع ملف (إيصال، ورقة إجابة، تسجيل صوت/فيديو) إلى Google Drive
    var blob = Utilities.newBlob(Utilities.base64Decode(r.data), r.mime || 'application/octet-stream', r.name || 'إيصال');
    var file = (r.folder ? subFolder_(r.folder) : receiptsFolder_()).createFile(blob);
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
    return { ok: true, url: 'https://drive.google.com/file/d/' + file.getId() + '/view', id: file.getId() };
  }

  if (a === 'intAck') { // تسجيل اطلاع المعلم على ملاحظات المتابعة الداخلية لطلاب فصله
    var myC = readAll_('classes').filter(function (c) { return c.teacherId === me.id || (c.teacherIds || []).indexOf(me.id) >= 0; }).map(function (c) { return c.id; });
    var ids = r.ids || [], nowA = Date.now();
    var rowsA = readAll_('internal').filter(function (x) { return ids.indexOf(x.id) >= 0 && (me.role !== 'teacher' || myC.indexOf(x.classId) >= 0); });
    rowsA.forEach(function (x) { x.ack = x.ack || {}; x.ack[me.id] = nowA; x.updatedAt = nowA; });
    if (rowsA.length) upsert_('internal', rowsA);
    return { ok: true, n: rowsA.length };
  }
  if (a === 'exportSheet') { // تصدير تقرير إلى ملف Google Sheets جديد بالتنسيق والروابط الفعالة
    if (!perm_(me, 'export')) return { ok: false, error: 'ليست لديك صلاحية التصدير' };
    var ssE = null, first = true, reused = false;
    if (r.reuse) { // ملف واحد لكل عام دراسي: تُحدَّث أوراقه بدل إنشاء ملف جديد في كل تصدير
      var itE = subFolder_('exports').getFilesByName(String(r.title).slice(0, 120));
      while (itE.hasNext() && !ssE) { var fx = itE.next(); if (fx.getMimeType() === MimeType.GOOGLE_SHEETS && !fx.isTrashed()) { ssE = SpreadsheetApp.openById(fx.getId()); reused = true; } }
    }
    if (ssE) { first = false; (r.sheets || []).forEach(function (sd) { var old = ssE.getSheetByName(String(sd.name || '').slice(0, 90)); if (old) { if (ssE.getSheets().length === 1) { ssE.insertSheet('_tmp_'); } ssE.deleteSheet(old); } }); }
    else ssE = SpreadsheetApp.create(String(r.title || 'تقرير').slice(0, 120));
    (r.sheets || []).slice(0, 60).forEach(function (sd, si) {
      var rows = sd.rows || []; if (!rows.length) return; var W = rows[0].length;
      var nm = String(sd.name || ('تقرير ' + (si + 1))).slice(0, 90); var k = 2; while (ssE.getSheetByName(nm)) nm = String(sd.name).slice(0, 85) + ' ' + (k++);
      var sh = first ? ssE.getSheets()[0].setName(nm) : ssE.insertSheet(nm); first = false;
      sh.setRightToLeft(true);
      if (sh.getMaxColumns() < W) sh.insertColumnsAfter(sh.getMaxColumns(), W - sh.getMaxColumns());
      if (sh.getMaxRows() < rows.length + 2) sh.insertRowsAfter(sh.getMaxRows(), rows.length + 2 - sh.getMaxRows());
      var rich = []; // خلايا فيها روابط متعددة (إيصالات)
      rows = rows.map(function (row, ri) { return row.map(function (v, ci) { if (v && typeof v === 'object') { rich.push([ri + 1, ci + 1, v]); return String(v.t || ''); } return v == null ? '' : (typeof v === 'string' && /^-?\d{1,3}(,\d{3})*(\.\d+)?$|^-?\d+(\.\d+)?$/.test(v) && v.length < 15 && !/^0\d/.test(v) ? Number(v.replace(/,/g, '')) : v); }); });
      var rg = sh.getRange(1, 1, rows.length, W); rg.setValues(rows);
      rg.setFontFamily('Tajawal').setFontSize(11).setVerticalAlignment('middle').setHorizontalAlignment('center').setWrap(true);
      (sd.merges || []).forEach(function (m) { try { if (m[2] > 1 || m[3] > 1) sh.getRange(m[0], m[1], m[2], Math.min(m[3], W - m[1] + 1)).merge(); } catch (e) {} });
      var st = sd.styles || [];
      st.forEach(function (t, i) { var rr = sh.getRange(i + 1, 1, 1, W);
        if (t === 'title') rr.setFontSize(16).setFontWeight('bold').setFontColor('#0f5c55');
        else if (t === 'sub') rr.setFontColor('#4e5a58');
        else if (t === 'meta') rr.setBackground('#e8f4f1').setHorizontalAlignment('right');
        else if (t === 'sec') rr.setFontWeight('bold').setFontColor('#0f5c55').setFontSize(12).setHorizontalAlignment('right');
        else if (t === 'head') rr.setBackground('#0f5c55').setFontColor('#ffffff').setFontWeight('bold').setBorder(true, true, true, true, true, true, '#0f5c55', SpreadsheetApp.BorderStyle.SOLID);
        else if (t === 'body') { if (st[i - 1] === 'head' || st[i - 1] === 'body') rr.setBorder(true, true, true, true, true, true, '#b7c8c3', SpreadsheetApp.BorderStyle.SOLID); }
      });
      rich.forEach(function (x) { try { var b = SpreadsheetApp.newRichTextValue().setText(String(x[2].t || ''));
        (x[2].links || []).forEach(function (l) { if (l[1] > l[0]) b.setLinkUrl(l[0], l[1], String(l[2])); });
        sh.getRange(x[0], x[1]).setRichTextValue(b.build()); } catch (e) {} });
      // روابط الإيصالات بلون الروابط
      rows.forEach(function (row, i) { row.forEach(function (v, j) { if (typeof v === 'string' && /^=HYPERLINK\(/i.test(v)) sh.getRange(i + 1, j + 1).setFontColor('#1565c0').setFontLine('underline'); }); });
      // عرض الأعمدة حسب محتواها فقط (تُستثنى الخلايا المدمجة عبر عدة أعمدة مثل «الإجمالي» و«مجموع الشهر»)
      var spanned = {}; (sd.merges || []).forEach(function (m) { if (m[3] > 1) for (var y = 0; y < m[2]; y++) for (var x = 0; x < m[3]; x++) spanned[(m[0] + y) + ':' + (m[1] + x)] = 1; });
      for (var c = 1; c <= W; c++) { var mx = 2, hd = 0;
        rows.forEach(function (row, i) { if ((st[i] === 'head' || st[i] === 'body') && !spanned[(i + 1) + ':' + c]) { var v = String(row[c - 1] && typeof row[c - 1] === 'object' ? row[c - 1].t : row[c - 1] == null ? '' : row[c - 1]); if (/^=HYPERLINK/i.test(v)) v = 'فتح الإيصال  ';
          var L = Math.max.apply(null, v.split('\n').map(function (z) { return z.length; }).concat([0])); if (st[i] === 'head') hd = Math.max(hd, L); mx = Math.max(mx, Math.min(L, 40)); } });
        mx = Math.max(mx, Math.min(hd, 14)); // العنوان الطويل يُلف على سطرين
        sh.setColumnWidth(c, Math.max(34, Math.round(mx * 7.2 + 16))); }
      var hi = st.indexOf('head'); if (hi >= 0 && hi < 8) sh.setFrozenRows(hi + 1);
      // صور الإيصالات داخل الخلايا (تظهر مباشرة في الملف لأي شخص يفتحه)
      rich.forEach(function (x) { var fid = x[2].img; if (!fid || !/^[\w-]{10,}$/.test(fid)) return;
        try { sh.getRange(x[0], x[1]).setFormula('=IMAGE("https://drive.google.com/thumbnail?id=' + fid + '&sz=w800")');
          if (sh.getRowHeight(x[0]) < 170) sh.setRowHeight(x[0], 170); if (sh.getColumnWidth(x[1]) < 140) sh.setColumnWidth(x[1], 140); } catch (e) {} });
    });
    var tmp = ssE.getSheetByName('_tmp_'); if (tmp && ssE.getSheets().length > 1) ssE.deleteSheet(tmp);
    if (!reused) { var fE = DriveApp.getFileById(ssE.getId()); subFolder_('exports').addFile(fE); try { DriveApp.getRootFolder().removeFile(fE); } catch (e) {} }
    var firstNew = ssE.getSheetByName(String(((r.sheets || [])[0] || {}).name || '').slice(0, 90)); if (firstNew) ssE.setActiveSheet(firstNew);
    return { ok: true, url: ssE.getUrl() + (firstNew ? '#gid=' + firstNew.getSheetId() : ''), reused: reused };
  }
  if (a === 'certImg') { // خلفية نموذج شهادة (من مجلد الشهادات فقط)
    try { var fC = DriveApp.getFileById(r.id); var par = fC.getParents(); var okC = false; while (par.hasNext()) if (par.next().getId() === subFolder_('certs').getId()) okC = true;
      if (!okC) return { ok: false, error: 'ملف غير مسموح' }; var bC = fC.getBlob(); return { ok: true, data: 'data:' + bC.getContentType() + ';base64,' + Utilities.base64Encode(bC.getBytes()) };
    } catch (e) { return { ok: false, error: 'تعذر فتح الصورة' }; }
  }
  if (a === 'certFetch') { // جلب صورة شهادة من الإنترنت وحفظها
    if (!perm_(me, 'certsDesign')) return { ok: false, error: 'ليست لديك صلاحية تصميم الشهادات' };
    if (!/^https?:\/\//i.test(r.url || '')) return { ok: false, error: 'رابط غير صالح' };
    try { var rsp = UrlFetchApp.fetch(r.url, { muteHttpExceptions: true, followRedirects: true }); if (rsp.getResponseCode() !== 200) return { ok: false, error: 'تعذر فتح الرابط (' + rsp.getResponseCode() + ')' };
      var bF = rsp.getBlob(); var ct = String(rsp.getHeaders()['Content-Type'] || bF.getContentType() || ''); if (!/^image\//i.test(ct)) return { ok: false, error: 'الرابط ليس صورة — افتح الصورة نفسها وانسخ رابطها' };
      if (bF.getBytes().length > 8 * 1024 * 1024) return { ok: false, error: 'الصورة كبيرة جداً' };
      bF.setContentType(ct.split(';')[0]); bF.setName('certificate'); var nf = subFolder_('certs').createFile(bF);
      return { ok: true, id: nf.getId(), data: 'data:' + ct.split(';')[0] + ';base64,' + Utilities.base64Encode(bF.getBytes()) };
    } catch (e) { return { ok: false, error: 'تعذر جلب الصورة: ' + e.message }; }
  }
  if (a === 'certLayout') { // تحليل تصميم الشهادة بالذكاء الاصطناعي لوضع النصوص في المساحات الفارغة
    var prompt = 'This is a certificate background design (' + (r.orient === 'p' ? 'portrait' : 'landscape') + '). I will overlay Arabic text on it. Find the empty areas and return ONLY JSON: {"layout":{"title":{"on":bool,"x":%,"y":%,"w":%,"size":px,"color":"#hex"},"intro":{...},"name":{...},"body":{...},"date":{...},"sig1":{...},"sig2":{...},"logos":{"on":bool,...}},"veil":0-0.5}. x,y = top-left of the box in percent of width/height; w = box width percent; size = font px for a 1123px-wide page (title 40-70, intro 18-24 one line just above the name, name 30-48, body 18-26 below the name, date/sig 14-18). Set title.on=false if the design already has a printed title like "شهادة" or "Certificate". Set logos.on=false if logos/emblems already appear at top. Put sig1 bottom-left area and sig2 bottom-right area. Choose colors with strong contrast against the background at that place and matching the design palette. veil>0 only if background is busy behind the body text.';
    var out = claude_([{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: r.image } }, { type: 'text', text: prompt }], 900);
    if (!out) return { ok: false };
    try { var js = JSON.parse(String(out).replace(/^[\s\S]*?\{/, '{').replace(/\}[^}]*$/, '}')); return { ok: true, layout: js.layout, veil: js.veil || 0 }; } catch (e) { return { ok: false }; }
  }
  if (a === 'receiptThumbs') { // صور الإيصالات (للتقارير والتصدير) — للإدارة ومن له صلاحية الرسوم
    if (me.role !== 'admin' && me.role !== 'supervisor' && !perm_(me, 'fees')) return { ok: false, error: 'ليست لديك صلاحية الرسوم' };
    var outT = {};
    (r.ids || []).slice(0, 15).forEach(function (id) {
      try { var fT = DriveApp.getFileById(id), t = null; try { t = fT.getThumbnail(); } catch (e) {}
        var bT = fT.getBlob(); if (/^image\/(png|jpe?g|gif|webp)/.test(bT.getContentType()) && bT.getBytes().length < 3000000) t = bT; // الصورة الأصلية بوضوح كامل (تُصغَّر في الجهاز)
        if (t) outT[id] = 'data:' + (t.getContentType() || 'image/png') + ';base64,' + Utilities.base64Encode(t.getBytes());
      } catch (e) {}
    });
    return { ok: true, items: outT };
  }
  if (a === 'shareReceipts') { // إتاحة إيصالات السداد للعرض والتحميل لمن لديه الرابط (للإدارة ومن له صلاحية الرسوم)
    if (me.role !== 'admin' && me.role !== 'supervisor' && !perm_(me, 'fees')) return { ok: false, error: 'ليست لديك صلاحية الرسوم' };
    var doneS = [];
    (r.ids || []).slice(0, 200).forEach(function (id) { try { shareRcp_(DriveApp.getFileById(String(id))); doneS.push(id); } catch (e) {} });
    return { ok: true, done: doneS };
  }
  if (a === 'receiptFile') { // عرض صورة الإيصال الخاصة للإدارة فقط
    if (me.role !== 'admin' && me.role !== 'supervisor') return { ok: false, error: 'للإدارة فقط' };
    try { var bf = DriveApp.getFileById(r.fileId).getBlob(); return { ok: true, mime: bf.getContentType(), data: Utilities.base64Encode(bf.getBytes()) }; }
    catch (e) { return { ok: false, error: 'تعذر فتح الإيصال' }; }
  }

  if (a === 'makeKey') { // إنشاء/تجديد رابط الدخول المباشر لمستخدم (للمدير والمشرف)
    if (me.role !== 'admin' && me.role !== 'supervisor' && r.id !== me.id) return { ok: false, error: 'للإدارة فقط' }; // كل مستخدم يستطيع أخذ رابط دخوله هو
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var all = readAll_('users'); var tu = all.filter(function (x) { return x.id === r.id; })[0];
      if (!tu) return { ok: false, error: 'المستخدم غير موجود' };
      if (tu.role === 'admin' && me.role !== 'admin') return { ok: false, error: 'للمدير فقط' };
      if (r.id === me.id && me.role !== 'admin' && me.role !== 'supervisor') r.renew = false; // المعلم لا يجدد رابطه بنفسه
      if (!tu.loginKey || r.renew) { tu.loginKey = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32); tu.updatedAt = Date.now(); upsert_('users', [tu]); }
      return { ok: true, key: tu.loginKey };
    } finally { lock.releaseLock(); }
  }

  if (a === 'setSecret') { // حفظ مفتاح Claude API في خصائص السكربت (لا يظهر لأي مستخدم)
    if (me.role !== 'admin') return { ok: false, error: 'للمدير فقط' };
    PropertiesService.getScriptProperties().setProperty('ANTHROPIC_KEY', String(r.value || '').trim());
    return { ok: true, has: !!r.value };
  }
  if (a === 'hasSecret') return { ok: true, has: !!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY') };

  if (a === 'saveCur') { // إضافة/تعديل منهج: المعلم يضيف مناهج جديدة ويعدّل ما أضافه هو، والإدارة تعدّل الكل
    var lockC = LockService.getScriptLock(); lockC.waitLock(20000);
    try {
      var stc = settings_(); var list = (stc.curricula || []).slice(); var cu = r.cur || {};
      var isAdm = me.role === 'admin' || me.role === 'supervisor';
      var idx = -1; for (var i = 0; i < list.length; i++) if (list[i].id === cu.id) idx = i;
      if (idx >= 0 && !isAdm && list[idx].by !== me.id) return { ok: false, error: 'يمكنك تعديل المناهج التي أضفتها أنت فقط' };
      if (r.remove) { if (idx < 0) return { ok: true }; list.splice(idx, 1); }
      else {
        if (!cu.name || !(cu.lessons || []).length) return { ok: false, error: 'اسم المنهج والدروس مطلوبة' };
        if (idx < 0) { cu.id = cu.id || ('cur_' + Utilities.getUuid().slice(0, 8)); cu.by = me.id; cu.byName = me.name; list.push(cu); }
        else { cu.by = list[idx].by; cu.byName = list[idx].byName; list[idx] = cu; }
      }
      stc.curricula = list; stc.updatedAt = Date.now(); delete stc._row; upsert_('settings', [stc]);
      return { ok: true, curricula: list, id: cu.id };
    } finally { lockC.releaseLock(); }
  }

  if (a === 'aiGrade') { // قراءة ورقة إجابة الطالب وتصحيحها بالذكاء الاصطناعي
    var key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY');
    if (!key) return { ok: false, error: 'لم يُضف مفتاح Claude API — الإعدادات ← الاختبارات' };
    var content = (r.images || []).map(function (im) { return { type: 'image', source: { type: 'base64', media_type: im.mime, data: im.data } }; });
    (r.docs || []).forEach(function (d) { content.push({ type: 'document', source: { type: 'base64', media_type: d.mime || 'application/pdf', data: d.data } }); }); // ملفات PDF (مثل كتب المناهج)
    content.push({ type: 'text', text: r.prompt });
    var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify({ model: r.model || 'claude-sonnet-5-5', max_tokens: Math.min(+r.maxTokens || 4000, 16000), messages: [{ role: 'user', content: content }] })
    });
    var code = resp.getResponseCode(); var body = resp.getContentText();
    if (code !== 200) return { ok: false, error: 'خطأ من خدمة التصحيح (' + code + '): ' + body.slice(0, 300) };
    var j = JSON.parse(body); var txt = (j.content || []).map(function (c) { return c.text || ''; }).join('');
    return { ok: true, text: txt };
  }

  if (a === 'shorten') { // اختصار الروابط (اختياري) عبر is.gd
    var out = {};
    (r.urls || []).slice(0, 60).forEach(function (u) {
      try { var res = UrlFetchApp.fetch('https://is.gd/create.php?format=simple&url=' + encodeURIComponent(u), { muteHttpExceptions: true }); var t = res.getContentText().trim(); if (res.getResponseCode() === 200 && /^https?:\/\//.test(t)) out[u] = t; } catch (e) {}
    });
    return { ok: true, map: out };
  }

  if (a === 'pendingReceipts') { // فحص سريع لعدد الإيصالات المنتظرة (لإشعار الإدارة)
    if (!perm_(me, 'receipts')) return { ok: true, count: 0 };
    var pend = readAll_('receipts').filter(function (x) { return x.status === 'pending'; });
    var allR = readAll_('receipts'); var nw = allR.reduce(function (m, x) { return (x.createdAt || 0) > (m.createdAt || 0) ? x : m; }, {});
    return { ok: true, count: pend.length, last: pend.reduce(function (m, x) { return Math.max(m, x.createdAt || 0); }, 0), names: pend.slice(-5).map(function (x) { return x.studentName + ' (' + (x.amount || '') + ')'; }),
      newest: nw.createdAt ? { ts: nw.createdAt, name: nw.studentName, amount: nw.amount || '', status: nw.status, by: nw.uploadedBy || 'ولي الأمر' } : null };
  }
  if (a === 'sendWA') { // إرسال تلقائي عبر مزود واتساب (اختياري)
    var st4 = settings_();
    var inst = PropertiesService.getScriptProperties().getProperty('WA_INSTANCE') || st4.waInstance;
    var tk = PropertiesService.getScriptProperties().getProperty('WA_TOKEN') || st4.waToken;
    if (!inst || !tk) return { ok: false, error: 'لم يتم إعداد مزود الواتساب' };
    var results = [];
    (r.messages || []).forEach(function (m) {
      try {
        var resp = UrlFetchApp.fetch('https://api.ultramsg.com/' + inst + '/messages/chat', {
          method: 'post', muteHttpExceptions: true,
          payload: { token: tk, to: m.to, body: m.body }
        });
        results.push({ to: m.to, ok: resp.getResponseCode() === 200, res: resp.getContentText().slice(0, 200) });
        Utilities.sleep(6000 + Math.floor(Math.random() * 7000)); // مهلة عشوائية بين الرسائل حتى لا يُحظر الرقم
      } catch (err) { results.push({ to: m.to, ok: false, res: String(err) }); }
    });
    return { ok: true, results: results };
  }

  return { ok: false, error: 'إجراء غير معروف' };
}

function publicSettings_(s) {
  var keys = ['orgName', 'branchName', 'complexName', 'programName', 'supervisor', 'logoRight', 'logoLeft', 'regClosed', 'regNote',
    'gradeLabels', 'workDays', 'year', 'years', 'zad', 'features', 'parentShowFees', 'parentShowDisc', 'parentShowRank', 'parentShowExams', 'parentShowMedia', 'examScale', 'examReportShow', 'curricula', 'feeDefault', 'currency', 'phone', 'regFields', 'bankName', 'bankAccount', 'bankIban', 'bankHolder', 'payNote', 'payWhats', 'receiptOn'];
  var o = {}; keys.forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; });
  return o;
}

/* ===================== 📥 إيصالات السداد من أولياء الأمور ===================== */
var BANK_DEFAULT = { bankName: 'مصرف الراجحي', bankHolder: 'جمعية تعلم', bankAccount: '166000010006080500064', bankIban: 'SA6380000166608010500064' };
function digits_(v) { return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }).replace(/\D/g, ''); }
function claude_(content, maxTokens) {
  var key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_KEY'); if (!key) return null;
  var st = settings_();
  var resp = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: st.aiModel || 'claude-sonnet-5-5', max_tokens: maxTokens || 1500, messages: [{ role: 'user', content: content }] }) });
  if (resp.getResponseCode() !== 200) return null;
  var j = JSON.parse(resp.getContentText()); return (j.content || []).map(function (c) { return c.text || ''; }).join('');
}
function siblingsOf_(stu, all) {
  var ph = digits_(stu.guardianPhone).slice(-9), gid = digits_(stu.guardianId);
  return all.filter(function (x) { return x.id !== stu.id && x.status === 'active' && ((ph && digits_(x.guardianPhone).slice(-9) === ph) || (gid && gid.length > 5 && digits_(x.guardianId) === gid)); });
}
function receiptChecks_(f, hash, ignoreId) {
  var st = settings_(); var W = [];
  var exp = digits_(st.bankIban || BANK_DEFAULT.bankIban).slice(-4), exp2 = digits_(st.bankAccount || BANK_DEFAULT.bankAccount).slice(-4);
  var to = digits_(f.toAccount).slice(-4);
  if (!to) W.push('لم يظهر في الإيصال رقم حساب المستفيد — تأكد أنه حساب الجمعية');
  else if (to !== exp && to !== exp2) W.push('حساب المستفيد في الإيصال (…' + to + ') ليس حساب الجمعية (…' + exp + ')');
  var rcps = readAll_('receipts').filter(function (x) { return x.id !== ignoreId && x.status !== 'rejected'; });
  var ref = digits_(f.ref) || String(f.ref || '').trim();
  if (ref && ref.length >= 4) {
    if (rcps.some(function (x) { return (digits_(x.ref) || String(x.ref || '').trim()) === ref; }) || readAll_('payments').some(function (p) { return p.ref && (digits_(p.ref) || p.ref) === ref; })) W.push('رقم العملية ' + f.ref + ' مستخدم في إيصال سابق');
  } else W.push('لم يظهر رقم العملية في الإيصال');
  if (hash && rcps.some(function (x) { return x.hash === hash; })) W.push('هذه الصورة نفسها رُفعت من قبل');
  if (!(+f.amount > 0)) W.push('لم يُقرأ المبلغ من الإيصال — حدّده من الصورة عند الاعتماد');
  if (f.date) { var d = new Date(f.date + 'T12:00:00'); var days = (Date.now() - d.getTime()) / 864e5; if (days > 90) W.push('تاريخ التحويل قديم (أكثر من 3 أشهر)'); if (days < -1) W.push('تاريخ التحويل في المستقبل'); }
  else W.push('لم يظهر تاريخ التحويل');
  return W;
}
function parentReceipt_(a, r) {
  var stu = readAll_('students').filter(function (x) { return x.parentToken && x.parentToken === r.t; })[0];
  if (!stu) return { ok: false, error: 'الرابط غير صالح' };
  var all = readAll_('students');
  if (a === 'parentReceiptRead') {
    if (!r.data || String(r.data).length > 12e6) return { ok: false, error: 'الملف كبير جداً — صوّر الإيصال فقط أو ارفع لقطة شاشة' };
    var bytes = Utilities.base64Decode(r.data);
    var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, bytes).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
    var file = subFolder_('receipts-in').createFile(Utilities.newBlob(bytes, r.mime || 'image/jpeg', stu.name + ' — ' + (r.name || 'إيصال'))); // يُتاح برابط عرض وتحميل (طلب الإدارة) لفتحه من ملف Excel/Sheets
    var f = {};
    var isPdf = /pdf/.test(r.mime || '');
    var txt = claude_([isPdf ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: r.data } } : { type: 'image', source: { type: 'base64', media_type: r.mime || 'image/jpeg', data: r.data } },
      { type: 'text', text: 'هذا إيصال تحويل بنكي أو سداد. استخرج منه البيانات وأجب بـ JSON فقط دون شرح:\n{"isReceipt":true,"amount":0,"currency":"SAR","date":"YYYY-MM-DD","time":"HH:MM","payer":"اسم المحوِّل","fromBank":"بنك المحوِّل","fromAccountLast4":"","toName":"اسم المستفيد","toAccount":"رقم حساب أو آيبان المستفيد كما يظهر","ref":"رقم العملية أو المرجع","note":"الملاحظة أو الغرض إن وُجد"}\nاكتب الأرقام بالأرقام الإنجليزية. ما لا يظهر اتركه فارغاً.' }], 1200);
    if (txt) { try { f = JSON.parse((txt.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch (e) { f = {}; } }
    f.amount = +digits_(String(f.amount || '').split('.')[0]) ? +String(f.amount).replace(/[^\d.]/g, '') : '';
    var sibs = siblingsOf_(stu, all).map(function (x) { return { id: x.id, name: x.name }; });
    shareRcp_(file);
    return { ok: true, fileId: file.getId(), hash: hash, fields: f, ai: !!txt, siblings: sibs, warnings: txt ? receiptChecks_(f, hash) : [] };
  }
  // parentReceiptSubmit
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var fs = r.fields || {}; var sibIds = siblingsOf_(stu, all).map(function (x) { return x.id; }).concat([stu.id]);
    var alloc = (r.alloc && r.alloc.length ? r.alloc : [{ studentId: stu.id, amount: +fs.amount || 0 }]).filter(function (q) { return sibIds.indexOf(q.studentId) >= 0 && (+q.amount > 0 || !(r.alloc && r.alloc.length)); })
      .map(function (q) { var sx = all.filter(function (x) { return x.id === q.studentId; })[0]; return { studentId: q.studentId, name: sx ? sx.name : '', classId: sx ? sx.classId : '', amount: +q.amount }; });
    if (!alloc.length) return { ok: false, error: 'حدد المبلغ' };
    var total = alloc.reduce(function (n, q) { return n + q.amount; }, 0);
    var f2 = { amount: +fs.amount || total || 0, date: String(fs.date || '').slice(0, 10), payer: String(fs.payer || '').slice(0, 80), relation: String(fs.relation || '').slice(0, 40), fromBank: String(fs.fromBank || '').slice(0, 60), ref: String(fs.ref || '').slice(0, 60), toAccount: String(fs.toAccount || '').slice(0, 40), note: String(fs.note || '').slice(0, 200) };
    var W = receiptChecks_(f2, r.hash);
    if (f2.amount && Math.abs(total - f2.amount) > 0.5) W.push('مجموع التوزيع على الأبناء (' + total + ') لا يساوي مبلغ الإيصال (' + f2.amount + ')');
    var rc = { id: 'rc' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), studentId: stu.id, classId: stu.classId, studentName: stu.name, guardianName: stu.guardianName || '', guardianPhone: stu.guardianPhone || '',
      amount: f2.amount, date: f2.date, payer: f2.payer, relation: f2.relation, fromBank: f2.fromBank, ref: f2.ref, toLast4: digits_(f2.toAccount).slice(-4), note: f2.note,
      alloc: alloc, fileId: String(r.fileId || ''), hash: String(r.hash || ''), warnings: W, aiRead: !!r.ai, status: 'pending', uploadedBy: String(r.by || '').slice(0, 60) || 'ولي الأمر', createdAt: Date.now(), updatedAt: Date.now() };
    var st = settings_();
    if (st.receiptAuto && !W.length) { // اعتماد تلقائي للإيصال السليم
      var pays = alloc.map(function (q) { return { id: 'p' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), studentId: q.studentId, amount: q.amount, date: f2.date || new Date().toISOString().slice(0, 10), method: 'تحويل بنكي', note: 'إيصال ولي الأمر' + (f2.ref ? ' — عملية ' + f2.ref : ''), ref: f2.ref, payer: f2.payer, relation: f2.relation, fromBank: f2.fromBank, receiptId: rc.id, receiptFileId: rc.fileId, approvedBy: 'تلقائي', updatedAt: Date.now() }; });
      upsert_('payments', pays); rc.status = 'approved'; rc.approvedBy = 'تلقائي'; rc.approvedAt = Date.now(); rc.paymentIds = pays.map(function (p) { return p.id; });
    }
    upsert_('receipts', [rc]);
    try { notifyAdminReceipt_(st, rc); } catch (e) {} // إشعار واتساب للإدارة والمشرفين بكل إيصال جديد
    return { ok: true, status: rc.status, warnings: W };
  } finally { lock.releaseLock(); }
}
/* إشعار واتساب للإدارة بإيصال جديد ينتظر الاعتماد (إن كان مزود الواتساب مُعداً) */
function notifyAdminReceipt_(st, rc) {
  if (st.receiptNotifyWA === false) return;
  var inst = PropertiesService.getScriptProperties().getProperty('WA_INSTANCE') || st.waInstance;
  var tk = PropertiesService.getScriptProperties().getProperty('WA_TOKEN') || st.waToken;
  if (!inst || !tk) return;
  // المستلمون: رقم (أو أرقام) الإدارة في الإعدادات + جوالات المدير والمشرفين
  var nums = String(st.receiptNotifyPhone || st.payWhats || '').split(/[,،\s]+/);
  if (st.receiptNotifyStaff !== false) readAll_('users').forEach(function (u) { if ((u.role === 'admin' || u.role === 'supervisor') && u.active !== false && u.phone && u.rcpNotify !== false) nums.push(u.phone); });
  var seen = {}; var to = nums.map(function (x) { x = digits_(x); if (/^05/.test(x)) x = '966' + x.slice(1); else if (/^5\d{8}$/.test(x)) x = '966' + x; return x; }).filter(function (x) { if (x.length < 9 || seen[x]) return false; seen[x] = 1; return true; });
  if (!to.length) return;
  var cls = rc.classId ? (readAll_('classes').filter(function (c) { return c.id === rc.classId; })[0] || {}).name : '';
  var body = (rc.status === 'pending' ? '🔔 إيصال سداد جديد بانتظار الاعتماد' : '✅ إيصال سداد جديد (اعتُمد تلقائياً)') +
    '\nالطالب: ' + rc.studentName + (cls ? ' — ' + cls : '') +
    '\nالمبلغ: ' + (rc.amount || '—') + ' ريال' + (rc.date ? '\nتاريخ التحويل: ' + rc.date : '') +
    '\nرفعه: ' + (rc.uploadedBy || 'ولي الأمر') +
    (rc.warnings && rc.warnings.length ? '\n⚠️ ' + rc.warnings.join(' — ') : '') +
    '\n\nافتح التطبيق ← الرسوم ← الإيصالات الواردة';
  to.forEach(function (n) { try { UrlFetchApp.fetch('https://api.ultramsg.com/' + inst + '/messages/chat', { method: 'post', muteHttpExceptions: true, payload: { token: tk, to: n, body: body } }); } catch (e) {} });
}
/* ——— ⏰ تذكير المعلم والإدارة بمادة لم يُختبر فيها الطلاب ——— */
function examMissing_() {
  var tz = 'Asia/Riyadh', today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var from = Utilities.formatDate(new Date(Date.now() - 45 * 864e5), tz, 'yyyy-MM-dd');
  var allEx = readAll_('exams').filter(function (e) { return e.date && e.date >= from; });
  var exams = allEx.filter(function (e) { return e.date <= today && e.status !== 'prep' && !e.noRemind; });
  if (!exams.length) return [];
  var res = {}; readAll_('results').forEach(function (r) { res[r.examId + '|' + r.studentId] = r; });
  var studs = readAll_('students').filter(function (x) { return x.status === 'active'; });
  var classes = {}; readAll_('classes').forEach(function (c) { classes[c.id] = c; });
  var has = function (v) { return v != null && v !== ''; };
  var graded = function (r, sb) { if (!r) return false; if (r.absent) return true; if (r.subj && has(r.subj[sb.id])) return true;
    var pq = (r.pq || {})[sb.id]; if (pq && !(pq.questions || []).length) return true;
    var ids = (sb.questions || []).map(function (q) { return q.id; }).concat(pq ? pq.questions.map(function (q) { return q.id; }) : []);
    return !!r.q && ids.some(function (id) { return has(r.q[id]); }); };
  var out = [];
  exams.forEach(function (ex) {
    var started = Object.keys(res).some(function (k) { return k.indexOf(ex.id + '|') === 0; });
    if (!started && !(ex.kind === 'term1' || ex.kind === 'term2')) return; // اختبار تجريبي لم يبدأ: لا تذكير
    (ex.classIds || []).forEach(function (cid) {
      var cls = classes[cid]; if (!cls) return; var st = studs.filter(function (x) { return x.classId === cid; }); if (!st.length) return;
      (ex.subjects || []).forEach(function (sb) {
        var miss = st.filter(function (x) { return !graded(res[ex.id + '|' + x.id], sb); });
        if (miss.length) out.push({ exId: ex.id, title: ex.title || 'اختبار', date: ex.date, classId: cid, className: cls.name || '', teacherId: cls.teacherId || '', sub: sb.name || '', icon: sb.icon || '', missing: miss.length, total: st.length, names: miss.slice(0, 6).map(function (x) { return String(x.name || '').split(' ').slice(0, 2).join(' '); }) });
      });
    });
  });
  /* مادة من مواد الفصل لم يُنشأ لها اختبار في اختبار الفصل الدراسي */
  var st0 = settings_() || {}, names = st0.subjNames || {}, feat = st0.features || {};
  var KN = { term1: 'اختبار الفصل الدراسي الأول', term2: 'اختبار الفصل الدراسي الثاني' };
  ['term1', 'term2'].forEach(function (kind) {
    var L = allEx.filter(function (e) { return e.kind === kind; }); if (!L.some(function (e) { return e.date <= today && e.status !== 'prep'; })) return;
    Object.keys(classes).forEach(function (cid) { var cls = classes[cid]; var st = studs.filter(function (x) { return x.classId === cid; }); if (!st.length) return;
      var cov = {}; L.forEach(function (e) { if ((e.classIds || []).indexOf(cid) >= 0) (e.subjects || []).forEach(function (sb) { cov[sb.book] = 1; }); });
      (cls.subjects || ['quran', 'noor', 'zad']).forEach(function (sj) { if (cov[sj] || feat[sj] === false) return; var nm = names[sj] || ({ quran: '📖 القرآن الكريم', noor: '🔤 القاعدة النورانية', zad: '🌸 زاد الطفل المسلم' })[sj]; if (!nm) return;
        out.push({ none: true, title: KN[kind], classId: cid, className: cls.name || '', teacherId: cls.teacherId || '', sub: nm, icon: '', missing: st.length, total: st.length }); });
    });
  });
  return out;
}
function waNum_(x) { x = digits_(x); if (/^05/.test(x)) x = '966' + x.slice(1); else if (/^5\d{8}$/.test(x)) x = '966' + x; return x.length >= 9 ? x : ''; }
function examRemindDaily_(force) {
  var tz = 'Asia/Riyadh', now = new Date(), today = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), hr = +Utilities.formatDate(now, tz, 'H');
  var P = PropertiesService.getScriptProperties();
  if (!force && (hr < 13 || P.getProperty('EXREM_DATE') === today)) return { ok: true, skipped: true };
  P.setProperty('EXREM_DATE', today);
  var st = settings_() || {}; if (st.examRemind === false) return { ok: true, off: true };
  var inst = P.getProperty('WA_INSTANCE') || st.waInstance, tk = P.getProperty('WA_TOKEN') || st.waToken;
  var M = examMissing_(); if (!M.length || !inst || !tk) return { ok: true, items: M.length, wa: !!(inst && tk) };
  var users = readAll_('users').filter(function (u) { return u.active !== false; });
  var line = function (m) { if (m.none) return '• لم يُنشأ اختبار مادة ' + m.sub + ' في «' + m.title + '» — ' + m.className; return '• «' + m.title + '» — ' + (m.icon ? m.icon + ' ' : '') + m.sub + ' — ' + m.className + ': لم يُختبر ' + m.missing + ' من ' + m.total + ' طالباً'; };
  var send = function (to, body) { try { UrlFetchApp.fetch('https://api.ultramsg.com/' + inst + '/messages/chat', { method: 'post', muteHttpExceptions: true, payload: { token: tk, to: to, body: body } }); } catch (e) {} };
  var sent = 0, byT = {};
  M.forEach(function (m) { (byT[m.teacherId] = byT[m.teacherId] || []).push(m); });
  Object.keys(byT).forEach(function (tid) { var u = users.filter(function (x) { return x.id === tid; })[0]; var n = u && waNum_(u.phone); if (!n || u.examRemind === false) return;
    send(n, '⏰ تذكير: اختبار لم يكتمل\nالأستاذ الفاضل/ ' + (u.name || '') + '\n\n' + byT[tid].map(line).join('\n') + '\n\nنرجو إكمال اختبار الطلاب ورصد درجاتهم.\nمنصة متابعة الحلقات'); sent++; });
  var seen = {}; users.filter(function (u) { return (u.role === 'admin' || u.role === 'supervisor') && u.examRemind !== false; }).forEach(function (u) { var n = waNum_(u.phone); if (!n || seen[n]) return; seen[n] = 1;
    send(n, '⏰ تقرير الاختبارات غير المكتملة\n\n' + M.map(function (m) { var t = users.filter(function (x) { return x.id === m.teacherId; })[0]; return line(m) + (t ? ' (المعلم: ' + t.name + ')' : ''); }).join('\n') + '\n\nمنصة متابعة الحلقات'); sent++; });
  return { ok: true, items: M.length, sent: sent };
}
/* ——— 🗑️ سلة المحذوفات واستعادة الاختبارات ——— */
function trash_() { var ss = SpreadsheetApp.getActiveSpreadsheet(); var sh = ss.getSheetByName('_trash'); if (!sh) { sh = ss.insertSheet('_trash'); sh.getRange(1, 1, 1, 5).setValues([['at', 'table', 'id', 'by', 'json']]).setFontWeight('bold'); sh.setFrozenRows(1); sh.setRightToLeft(true); } return sh; }
function rowsOf_(ss, name) { var sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return []; var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String); var ji = head.indexOf('json'); if (ji < 0) return []; return sh.getRange(2, ji + 1, sh.getLastRow() - 1, 1).getValues().map(function (v) { try { return v[0] ? JSON.parse(v[0]) : null; } catch (e) { return null; } }).filter(function (o) { return o && o.id; }); }
function restoreApi_(a, r) {
  var curEx = {}; readAll_('exams').forEach(function (e) { curEx[e.id] = 1; });
  var curRes = {}; readAll_('results').forEach(function (x) { curRes[x.id] = 1; });
  var classes = {}; readAll_('classes').forEach(function (c) { classes[c.id] = c.name; });
  var meta = function (e, res) { return { id: e.id, title: e.title || 'اختبار', date: e.date || '', kind: e.kind || '', subjects: (e.subjects || []).map(function (s) { return (s.icon || '') + ' ' + (s.name || ''); }), classes: (e.classIds || []).map(function (c) { return classes[c] || ''; }), results: res.filter(function (x) { return x.examId === e.id; }).length }; };
  var finish = function (exs, res) { var now = Date.now(); exs.forEach(function (e) { e.updatedAt = now; }); res.forEach(function (x) { x.updatedAt = now; }); if (exs.length) upsert_('exams', exs); for (var i = 0; i < res.length; i += 200) upsert_('results', res.slice(i, i + 200)); return { ok: true, exams: exs.length, results: res.length }; };
  if (a === 'trashList' || a === 'trashRestore') {
    var sh = trash_(), last = sh.getLastRow(); if (last < 2) return { ok: true, list: [] };
    var vals = sh.getRange(2, 1, last - 1, 5).getValues(); var ex = {}, res = [];
    vals.forEach(function (v, i) { var o; try { o = JSON.parse(v[4]); } catch (e) { return; } if (!o) return; o._trow = i + 2; o._at = v[0]; o._by = v[3]; if (v[1] === 'exams') ex[o.id] = o; else if (v[1] === 'results') res.push(o); });
    if (a === 'trashList') return { ok: true, list: Object.keys(ex).filter(function (id) { return !curEx[id]; }).map(function (id) { var m = meta(ex[id], res); m.at = ex[id]._at; m.by = ex[id]._by; return m; }).sort(function (x, y) { return x.at < y.at ? 1 : -1; }) };
    var want = r.examIds || [], E = [], R = [], rows = [];
    want.forEach(function (id) { if (ex[id] && !curEx[id]) { rows.push(ex[id]._trow); E.push(ex[id]); } });
    res.forEach(function (x) { if (want.indexOf(x.examId) >= 0 && !curRes[x.id]) { rows.push(x._trow); R.push(x); } });
    [E, R].forEach(function (L) { L.forEach(function (o) { delete o._trow; delete o._at; delete o._by; }); });
    var out = finish(E, R); rows.sort(function (x, y) { return y - x; }).forEach(function (n) { sh.deleteRow(n); }); return out;
  }
  // من نسخة سابقة لملف البيانات (سجل الإصدارات ← إنشاء نسخة)
  var m = String(r.url || '').match(/[-\w]{25,}/); if (!m) return { ok: false, error: 'الصق رابط النسخة كاملاً' };
  var ss; try { ss = SpreadsheetApp.openById(m[0]); } catch (e) { return { ok: false, error: 'تعذر فتح النسخة — تأكد أنها في نفس حساب جوجل' }; }
  var cex = rowsOf_(ss, 'exams'), cres = rowsOf_(ss, 'results');
  if (!r.examIds) return { ok: true, list: cex.filter(function (e) { return !curEx[e.id]; }).map(function (e) { return meta(e, cres); }).sort(function (x, y) { return x.date < y.date ? 1 : -1; }) };
  var want2 = r.examIds;
  return finish(cex.filter(function (e) { return want2.indexOf(e.id) >= 0 && !curEx[e.id]; }), cres.filter(function (x) { return want2.indexOf(x.examId) >= 0 && !curRes[x.id]; }));
}
/*CORE-END*/

/* ——— الصلاحيات (تطابق js/perms.js) ——— */
var PERM_ST_ = null;
var PERM_DEF_ = {
  supervisor: { settings: false },
  teacher: { daily: true, dailyPast: true, recsDel: true, students: true, studentsEdit: false, studentsArchive: false, register: false, parentLink: true, classes: false, classSubjects: true, curAdd: true, exams: true, examsCreate: true, reports: true, export: true, follower: false, intView: false, leaders: true, certs: true, certsDesign: false, wa: true, outbox: false, fees: false, receipts: false, seeAll: false, settings: false }
};
function perm_(me, k) {
  if (!me || me.role === 'admin') return true;
  var st = PERM_ST_ || (PERM_ST_ = settings_() || {}); var u = (st.permsUser || {})[me.id];
  if (u && k in u) return !!u[k];
  var r = (st.perms || {})[me.role]; if (r && k in r) return !!r[k];
  var d = PERM_DEF_[me.role] || {}; if (k in d) return !!d[k];
  return me.role === 'supervisor';
}

/* ——— بوابة مجمع ابن تيمية: الإعدادات والمستخدمون والصلاحيات ———
   تُحفظ في ورقة settings بالمعرّف portal (منفصلة عن إعدادات الحلقات main حتى لا يكتب أحدهما فوق الآخر) */
var PORTAL_NO_HALAQAT_ = 'ليست لديك صلاحية الدخول إلى «متابعة الحلقات» — راجع إدارة المجمع';
var PORTAL_ROLES_ = ['admin', 'supervisor', 'teacher', 'staff']; // staff = موظف (حساب للبوابة فقط)
var PORTAL_SYS_ = [
  { id: 'halaqat', n: 'متابعة الحلقات', d: 'الطلاب والحلقات والحفظ والنورانية وأولياء الأمور', e: '📗', c: '#0e6b5c', u: 'https://halaqat-ibntaymiyah.pages.dev/' },
  { id: 'hodoor', n: 'الحضور والانصراف', d: 'تسجيل حضور وانصراف المعلمين والموظفين', e: '🕒', c: '#2f6fd1', u: 'https://hodoor-ibntaymiyah.pages.dev/' },
  { id: 'ishraf', n: 'المتابعة الإشرافية', d: 'زيارات وتقارير الإشراف على الحلقات والمعلمين', e: '📋', c: '#8a4fd1', u: 'https://ibntymyah-ishraf.pages.dev/' },
  { id: 'masrofat', n: 'المصروفات', d: 'الفواتير والمصروفات والتقارير', e: '💰', c: '#c7771a', u: 'https://masrofat-ibntaymiyah.pages.dev/' },
  { id: 'rawda', n: 'روضة الدروس', d: 'البرنامج التعليمي التفاعلي للأطفال', e: '🧸', c: '#d94b6a', u: 'https://rawda-alduroos.pages.dev/' }
];
function portalDefault_() {
  var all = PORTAL_SYS_.map(function (x) { return x.id; });
  return {
    info: { title: 'بوابة مجمع ابن تيمية القرآني', sub: 'كل تطبيقات المجمع في مكان واحد', footer: 'جمعية تعلّم · مجمع ابن تيمية القرآني', about: '', phone: '', wa: '', map: '', hours: '', email: '' },
    sections: [{ id: 'apps', n: 'تطبيقات المجمع' }, { id: 'links', n: 'روابط مهمة' }, { id: 'files', n: 'ملفات ونماذج' }],
    items: PORTAL_SYS_.map(function (x) { var o = {}; for (var k in x) o[k] = x[k]; o.sec = 'apps'; o.on = true; o.sys = true; return o; }),
    roles: { admin: all.slice(), supervisor: all.slice(), teacher: ['halaqat', 'hodoor', 'rawda'], staff: [] },
    userApps: {},
    credMgr: [],
    news: []
  };
}
function portalCfg_() {
  var row = readAll_('settings').filter(function (x) { return x.id === 'portal'; })[0];
  var c = (row && row.cfg) || {}, d = portalDefault_();
  var o = {
    info: Object.assign({}, d.info, c.info || {}),
    sections: (c.sections && c.sections.length) ? c.sections : d.sections,
    items: (c.items && c.items.length) ? c.items : d.items,
    roles: Object.assign({}, d.roles, c.roles || {}),
    userApps: c.userApps || {},
    manage: c.manage || {},
    credMgr: Array.isArray(c.credMgr) ? c.credMgr : [],
    news: c.news || []
  };
  PORTAL_SYS_.forEach(function (s) { if (!o.items.some(function (x) { return x.id === s.id; })) { var n = {}; for (var k in s) n[k] = s[k]; n.sec = 'apps'; n.on = true; n.sys = true; o.items.push(n); } });
  return o;
}
var PORTAL_C_ = null;
function portalApps_(u, cfg) {
  cfg = cfg || PORTAL_C_ || (PORTAL_C_ = portalCfg_());
  if (!u) return [];
  var role = u.role || 'teacher';
  if (role === 'admin') return cfg.items.map(function (x) { return x.id; });
  var ov = cfg.userApps[u.id];
  var list = Array.isArray(ov) ? ov : (cfg.roles[role] || []);
  if (role === 'staff' || PORTAL_ROLES_.indexOf(role) < 0) list = list.filter(function (id) { return id !== 'halaqat'; }); // الموظف لا يدخل الحلقات أبداً
  return list;
}
function portalOk_(u, id) { return portalApps_(u).indexOf(id) >= 0; }
function portalNormUser_(v) {
  v = String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; }).replace(/\s+/g, '').toLowerCase();
  if (/^\+?9665\d{8}$/.test(v)) v = '0' + v.replace(/^\+?966/, ''); if (/^5\d{8}$/.test(v)) v = '0' + v; return v;
}
function portalStr_(v, n) { return String(v == null ? '' : v).slice(0, n || 300); }
function portalUserOut_(u) { return { id: u.id, name: u.name || '', username: u.username || '', role: u.role || 'teacher', active: u.active !== false, phone: u.phone || '', hasPass: !!u.passHash, updatedAt: u.updatedAt || 0 }; }
function portalClean_(c, old) {
  var ids = {}, items = [];
  (c.items || []).slice(0, 80).forEach(function (x) {
    if (!x || !x.id || ids[x.id]) return; ids[x.id] = 1;
    var sys = PORTAL_SYS_.some(function (s) { return s.id === x.id; });
    items.push({ id: portalStr_(x.id, 40), n: portalStr_(x.n, 80) || 'بدون اسم', d: portalStr_(x.d, 200), e: portalStr_(x.e, 8), img: portalStr_(x.img, 400), c: /^#[0-9a-f]{3,8}$/i.test(x.c || '') ? x.c : '#0e6b5c', u: portalStr_(x.u, 600), sec: portalStr_(x.sec, 40) || 'apps', on: x.on !== false, tab: !!x.tab, sys: sys });
  });
  PORTAL_SYS_.forEach(function (s) { if (!ids[s.id]) { var o = old.items.filter(function (x) { return x.id === s.id; })[0]; if (o) items.push(o); } }); // تطبيقات المجمع الأساسية لا تُحذف (تُخفى فقط)
  var known = items.map(function (x) { return x.id; });
  var keep = function (l) { return (Array.isArray(l) ? l : []).filter(function (id) { return known.indexOf(id) >= 0; }); };
  var roles = {}; PORTAL_ROLES_.forEach(function (k) { roles[k] = keep((c.roles || {})[k]); });
  roles.admin = known.slice(); roles.staff = roles.staff.filter(function (id) { return id !== 'halaqat'; });
  var ua = {}; Object.keys(c.userApps || {}).slice(0, 500).forEach(function (k) { if (Array.isArray(c.userApps[k])) ua[k] = keep(c.userApps[k]); });
  var info = {}; Object.keys(old.info).forEach(function (k) { info[k] = portalStr_((c.info || {})[k] != null ? c.info[k] : old.info[k], k === 'about' ? 1500 : 300); });
  var secs = (c.sections || []).slice(0, 12).filter(function (s) { return s && s.id; }).map(function (s) { return { id: portalStr_(s.id, 40), n: portalStr_(s.n, 60) || 'قسم' }; });
  if (!secs.length) secs = old.sections;
  var news = (c.news || []).slice(0, 40).filter(function (x) { return x && x.id && (x.t || x.b); }).map(function (x) { return { id: portalStr_(x.id, 40), t: portalStr_(x.t, 120), b: portalStr_(x.b, 1500), lvl: ['info', 'ok', 'warn'].indexOf(x.lvl) >= 0 ? x.lvl : 'info', roles: keepRoles_(x.roles), until: portalStr_(x.until, 10), on: x.on !== false, at: +x.at || Date.now() }; });
  var mg = {}; Object.keys(c.manage || {}).slice(0, 50).forEach(function (k) { if (known.indexOf(k) >= 0 && Array.isArray(c.manage[k])) mg[k] = c.manage[k].filter(function (x) { return typeof x === 'string'; }).slice(0, 500); });
  var cm = (Array.isArray(c.credMgr) ? c.credMgr : (old.credMgr || [])).filter(function (x) { return typeof x === 'string'; }).slice(0, 50);
  return { info: info, sections: secs, items: items, roles: roles, userApps: ua, manage: mg, credMgr: cm, news: news };
}
function keepRoles_(l) { return (Array.isArray(l) ? l : []).filter(function (k) { return PORTAL_ROLES_.indexOf(k) >= 0; }); }
function portalWrite_(cfg) {
  var s = JSON.stringify(cfg);
  if (s.length > 45000) throw new Error('الإعدادات كبيرة جداً — قلّل الإعلانات أو النصوص الطويلة');
  upsert_('settings', [{ id: 'portal', cfg: cfg, updatedAt: Date.now() }]); PORTAL_C_ = cfg;
}
function portalRoute_(a, r, me) {
  var cfg = portalCfg_(); PORTAL_C_ = cfg;
  if (a === 'portalTicket') { // تذكرة دخول لمرة واحدة (دقيقتان) لفتح تطبيق من البوابة دون إعادة الدخول
    if (!portalOk_(me, String(r.app || ''), cfg)) return { ok: false, error: 'ليست لديك صلاحية هذا التطبيق' };
    var tk = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    CacheService.getScriptCache().put('TK_' + tk, JSON.stringify({ uid: me.id, app: String(r.app) }), 120);
    return { ok: true, ticket: tk };
  }
  if (a === 'portalPinHashes') return ssoPinHashes_(me, cfg);
  if (a === 'portalHome') { // ما يظهر للمستخدم في البوابة حسب صلاحياته
    var mine = portalApps_(me, cfg), today = Utilities.formatDate(new Date(), 'Asia/Riyadh', 'yyyy-MM-dd');
    return { ok: true, me: portalUserOut_(me), info: cfg.info, sections: cfg.sections,
      items: cfg.items.filter(function (x) { return x.on !== false && mine.indexOf(x.id) >= 0; }),
      news: cfg.news.filter(function (n) { return n.on !== false && (!n.until || n.until >= today) && (!n.roles || !n.roles.length || n.roles.indexOf(me.role) >= 0); }).sort(function (x, y) { return (y.at || 0) - (x.at || 0); }),
      admin: me.role === 'admin', creds: portalCreds_(me, cfg) };
  }
  if (a === 'portalCan') { // هل يملك المستخدم صلاحية الإدارة (الحذف والإضافة والتعديل) داخل تطبيق معيّن؟
    var app = String(r.app || ''), lst = (cfg.manage || {})[app] || [];
    return { ok: true, can: me.role === 'admin' || lst.indexOf(me.id) >= 0, me: portalUserOut_(me) };
  }
  if (me.role !== 'admin') {
    if (!portalCreds_(me, cfg)) return { ok: false, error: 'إعدادات البوابة للمدير فقط' };
    return portalCredsRoute_(a, r, me, cfg); // مشرف أعطاه المدير صلاحية بيانات الدخول
  }
  if (a === 'portalAdmin') { var vm = vaultMap_(); return { ok: true, cfg: cfg, users: readAll_('users').map(function (u) { var o = portalUserOut_(u), v = vm['halaqat|' + u.id]; if (v && vaultValid_(u, v.pw)) { o.pw = v.pw; o.pwAt = v.at; } return o; }) }; }
  if (a === 'portalVault') return { ok: true, list: vaultList_(), apps: VAULT_APPS_ };
  if (a === 'portalVaultDel') { vaultDel_(r.key); return { ok: true }; }
  if (a === 'portalSave') { var nc = portalClean_(r.cfg || {}, cfg); portalWrite_(nc); return { ok: true, cfg: nc }; }
  if (a === 'portalUser') { // إضافة/تعديل مستخدم (نفس حسابات «متابعة الحلقات»)
    var x = r.user || {}, all = readAll_('users');
    var name = portalStr_(x.name, 80).trim(); if (!name) return { ok: false, error: 'اكتب الاسم' };
    var role = PORTAL_ROLES_.indexOf(x.role) >= 0 ? x.role : 'teacher';
    var o = x.id ? all.filter(function (u) { return u.id === x.id; })[0] : null;
    if (x.id && !o) return { ok: false, error: 'المستخدم غير موجود' };
    var un = portalStr_(x.username, 60).trim();
    if (un && all.some(function (u) { return u.id !== x.id && u.username && portalNormUser_(u.username) === portalNormUser_(un); })) return { ok: false, error: 'اسم المستخدم «' + un + '» مستخدم لشخص آخر' };
    var pw = String(x.password == null ? '' : x.password);
    if (un && !pw && !(o && o.passHash)) return { ok: false, error: 'اكتب كلمة المرور' };
    if (o && o.id === me.id && (role !== 'admin' || x.active === false)) return { ok: false, error: 'لا يمكنك إلغاء صلاحية المدير أو إيقاف حسابك أنت' };
    if (!o) o = { id: 'u' + Utilities.getUuid().replace(/-/g, '').slice(0, 10) };
    delete o._row;
    o.name = name; o.username = un; o.role = role; o.active = x.active !== false; o.phone = portalStr_(x.phone, 30).trim(); o.updatedAt = Date.now();
    if (pw) { o.passHash = hash_(pwNorm_(pw)); vaultSelf_(o, pw); }
    upsert_('users', [o]);
    if ('credMgr' in x) { var cl = cfg.credMgr.filter(function (k) { return k !== o.id; }); if (x.credMgr && role !== 'admin') cl.push(o.id); cfg.credMgr = cl; if (!('apps' in x)) portalWrite_(portalClean_(cfg, cfg)); }
    if ('apps' in x) { if (Array.isArray(x.apps)) cfg.userApps[o.id] = x.apps; else delete cfg.userApps[o.id]; }
    if (Array.isArray(x.manage)) { cfg.manage = cfg.manage || {}; cfg.items.forEach(function (it) { var l = (cfg.manage[it.id] || []).filter(function (id) { return id !== o.id; }); if (x.manage.indexOf(it.id) >= 0 && o.role !== 'admin') l.push(o.id); if (l.length) cfg.manage[it.id] = l; else delete cfg.manage[it.id]; }); }
    if ('apps' in x || Array.isArray(x.manage)) portalWrite_(portalClean_(cfg, cfg));
    return { ok: true, user: portalUserOut_(o), cfg: PORTAL_C_ };
  }
  if (a === 'portalDelUser') {
    if (r.id === me.id) return { ok: false, error: 'لا يمكنك حذف حسابك' };
    var sh = sheet_('users'), last = sh.getLastRow();
    if (last >= 2) { var ids = sh.getRange(2, 1, last - 1, 1).getValues().map(function (v) { return String(v[0]); }); for (var i = ids.length - 1; i >= 0; i--) if (ids[i] === r.id) sh.deleteRow(i + 2); }
    var mch = false; Object.keys(cfg.manage || {}).forEach(function (k) { var l = cfg.manage[k].filter(function (id) { return id !== r.id; }); if (l.length !== cfg.manage[k].length) { mch = true; if (l.length) cfg.manage[k] = l; else delete cfg.manage[k]; } });
    if (cfg.userApps[r.id] || mch) { delete cfg.userApps[r.id]; portalWrite_(cfg); }
    return { ok: true };
  }
  return { ok: false, error: 'طلب غير معروف' };
}


/* ——— دفتر بيانات الدخول (للمدير فقط) ———
   نسخة قابلة للعرض من كلمات المرور والرموز لكل التطبيقات، مشفّرة داخل ورقة مخفية بمفتاح في خصائص السكربت.
   تُسجَّل عند الدخول الناجح أو عند تعيين كلمة مرور. لا تُعرض إلا للمدير من إعدادات البوابة. */
var VAULT_APPS_ = { halaqat: 'البوابة والحلقات والروضة', hodoor: 'الحضور والانصراف', masrofat: 'المصروفات', ishraf: 'المتابعة الإشرافية' };
var VAULT_SH_ = 'دفتر_الدخول';
function vaultSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(VAULT_SH_);
  if (!sh) { sh = ss.insertSheet(VAULT_SH_); sh.getRange(1, 1, 1, 4).setValues([['key', 'app', 'data', 'at']]); try { sh.hideSheet(); } catch (e) {} }
  return sh;
}
function vaultK_() { var p = PropertiesService.getScriptProperties(), k = p.getProperty('VAULT_K'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('VAULT_K', k); } return k; }
function vaultXor_(bytes, salt) {
  var k = vaultK_(), out = [], blk = [];
  for (var i = 0; i < bytes.length; i++) { if (i % 32 === 0) blk = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, k + '|' + salt + '|' + (i / 32), Utilities.Charset.UTF_8); var b = (bytes[i] ^ blk[i % 32]) & 255; out.push(b > 127 ? b - 256 : b); }
  return out;
}
function vaultEnc_(obj, salt) { return Utilities.base64Encode(vaultXor_(Utilities.newBlob(JSON.stringify(obj)).getBytes(), salt)); }
function vaultDec_(s, salt) { try { return JSON.parse(Utilities.newBlob(vaultXor_(Utilities.base64Decode(s), salt)).getDataAsString()); } catch (e) { return null; } }
function vaultRows_() { var sh = vaultSheet_(), n = sh.getLastRow(); return n < 2 ? [] : sh.getRange(2, 1, n - 1, 4).getValues(); }
function vaultPut_(e, trusted) {
  var app = String(e.app || ''); if (!VAULT_APPS_[app]) return;
  if (app === 'halaqat' && !trusted) return; // حسابات البوابة تُسجَّل من الخادم نفسه فقط
  var pw = portalStr_(e.pw, 80); if (!pw) return;
  var login = portalStr_(e.login, 80).trim(), uid = portalStr_(e.uid, 60).trim(), name = portalStr_(e.name, 80).trim();
  if (!uid && !login && !name) return;
  var key = app + '|' + (uid || portalNormUser_(login || name));
  var rec = { app: app, uid: uid, name: name, login: login, pw: pw, role: portalStr_(e.role, 40), at: Date.now() };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = vaultSheet_(), rows = vaultRows_(), at = new Date();
    for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === key) {
      var old = vaultDec_(String(rows[i][2]), key) || {};
      if (!rec.name) rec.name = old.name || ''; if (!rec.login) rec.login = old.login || ''; if (!rec.role) rec.role = old.role || '';
      if (old.pw === rec.pw && old.name === rec.name && old.login === rec.login && old.role === rec.role) return; // لا تغيير
      sh.getRange(i + 2, 3, 1, 2).setValues([[vaultEnc_(rec, key), at]]); return;
    }
    if (rows.length > 3000) return;
    sh.getRange(rows.length + 2, 1, 1, 4).setValues([[key, app, vaultEnc_(rec, key), at]]);
  } finally { lock.releaseLock(); }
}
function vaultSelf_(u, pw) { try { if (u && pw) vaultPut_({ app: 'halaqat', uid: u.id, name: u.name, login: u.username, role: u.role, pw: String(pw).trim() }, true); } catch (e) {} }
function vaultValid_(u, pw) { if (!u || !u.passHash || !pw) return false; return u.passHash === hash_(pwNorm_(pw)) || u.passHash === hash_(pw) || u.passHash === hash_(String(pw).trim()); }
function vaultMap_() { var m = {}; vaultRows_().forEach(function (r) { var k = String(r[0]), v = vaultDec_(String(r[2]), k); if (v) { v.key = k; m[k] = v; } }); return m; }
function vaultList_() {
  var m = vaultMap_(), out = [], users = readAll_('users'), seen = {};
  users.forEach(function (u) { // كل حسابات البوابة تظهر، ومعها كلمة المرور إن عُرفت وما زالت صحيحة
    var v = m['halaqat|' + u.id]; seen['halaqat|' + u.id] = 1;
    var ok = v && vaultValid_(u, v.pw);
    out.push({ key: 'halaqat|' + u.id, app: 'halaqat', uid: u.id, name: u.name || '', login: u.username || '', role: u.role || '', phone: u.phone || '', active: u.active !== false, pw: ok ? v.pw : '', at: ok ? v.at : 0, state: !u.username ? 'nologin' : !u.passHash ? 'nopass' : ok ? 'ok' : (v ? 'changed' : 'unknown') });
  });
  Object.keys(m).forEach(function (k) { if (seen[k] || m[k].app === 'halaqat') return; var v = m[k]; out.push({ key: k, app: v.app, uid: v.uid, name: v.name, login: v.login, role: v.role, pw: v.pw, at: v.at, state: 'ok' }); });
  return out;
}
function vaultDel_(key) {
  var sh = vaultSheet_(), rows = vaultRows_();
  for (var i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === String(key)) sh.deleteRow(i + 2);
}

/* صلاحية «بيانات الدخول» لغير المدير (يعطيها المدير لمن يشاء): يرى ويغيّر أسماء الدخول وكلمات المرور لغير المديرين فقط */
var VAULT_ADMIN_ROLES_ = ['admin', 'إدارة', 'مدير النظام'];
function portalCreds_(u, cfg) { if (!u || u.active === false) return false; if (u.role === 'admin') return true; return (cfg.credMgr || []).indexOf(u.id) >= 0; }
function portalCredsRoute_(a, r, me, cfg) {
  if (a === 'portalAdmin') {
    var vm = vaultMap_();
    var users = readAll_('users').filter(function (u) { return u.role !== 'admin'; }).map(function (u) { var o = portalUserOut_(u), v = vm['halaqat|' + u.id]; if (v && vaultValid_(u, v.pw)) { o.pw = v.pw; o.pwAt = v.at; } return o; });
    return { ok: true, limited: true, cfg: { info: cfg.info, sections: cfg.sections, items: cfg.items, roles: cfg.roles, userApps: {}, manage: {}, credMgr: [], news: [] }, users: users };
  }
  if (a === 'portalVault') return { ok: true, apps: VAULT_APPS_, list: vaultList_().map(function (x) { if (VAULT_ADMIN_ROLES_.indexOf(x.role) >= 0) { x.pw = ''; x.state = 'hidden'; } return x; }) };
  if (a === 'portalVaultDel') { vaultDel_(r.key); return { ok: true }; }
  if (a === 'portalUser') { // تغيير اسم الدخول و/أو كلمة المرور فقط
    var x = r.user || {}, all = readAll_('users'), o = all.filter(function (u) { return u.id === x.id; })[0];
    if (!o) return { ok: false, error: 'المستخدم غير موجود' };
    if (o.role === 'admin') return { ok: false, error: 'لا يمكنك تغيير بيانات دخول المدير' };
    var un = portalStr_(x.username, 60).trim(), pw = String(x.password == null ? '' : x.password);
    if (un && all.some(function (u) { return u.id !== o.id && u.username && portalNormUser_(u.username) === portalNormUser_(un); })) return { ok: false, error: 'اسم المستخدم «' + un + '» مستخدم لشخص آخر' };
    delete o._row; if (un) o.username = un; if (pw) { o.passHash = hash_(pwNorm_(pw)); vaultSelf_(o, pw); } o.updatedAt = Date.now();
    upsert_('users', [o]);
    return { ok: true, user: portalUserOut_(o) };
  }
  return { ok: false, error: 'هذه الصلاحية لبيانات الدخول فقط' };
}


/* ——— الدخول الموحّد: اسم المستخدم وكلمة المرور في البوابة هي نفسها في كل التطبيقات ——— */
var SSO_NAMES_ = { halaqat: 'متابعة الحلقات', hodoor: 'الحضور والانصراف', masrofat: 'المصروفات', ishraf: 'المتابعة الإشرافية', rawda: 'روضة الدروس' };
function ssoOut_(u) { return { id: u.id, name: u.name || '', username: u.username || '', role: u.role || 'teacher', phone: u.phone || '' }; }
function ssoVerify_(r) {
  var app = String(r.app || ''); if (!SSO_NAMES_[app]) return { ok: false, error: 'تطبيق غير معروف' };
  var want = portalNormUser_(r.username), pw = String(r.password == null ? '' : r.password);
  if (!want || !pw) return { ok: false, error: 'اكتب اسم المستخدم وكلمة المرور' };
  var c = CacheService.getScriptCache(), fk = 'SF_' + want, fails = Number(c.get(fk) || 0);
  if (fails >= 8) return { ok: false, error: 'محاولات كثيرة خاطئة. انتظر 15 دقيقة ثم حاول مجدداً.' };
  var u = readAll_('users').filter(function (x) { return x.active !== false && x.username && portalNormUser_(x.username) === want; })[0];
  if (!u || !vaultValid_(u, pw) && u.passHash !== hash_(pw.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).replace(/\s+/g, ''))) {
    c.put(fk, String(fails + 1), 900);
    return { ok: false, notFound: !u, error: u ? 'كلمة المرور غير صحيحة' : 'اسم المستخدم غير موجود في بوابة المجمع' };
  }
  c.remove(fk);
  if (!portalOk_(u, app)) return { ok: false, error: 'ليست لديك صلاحية «' + SSO_NAMES_[app] + '» في بوابة المجمع — راجع الإدارة' };
  vaultSelf_(u, pw);
  return { ok: true, user: ssoOut_(u) };
}
function ssoRedeem_(r) {
  var t = String(r.ticket || ''); if (t.length < 20) return { ok: false, error: 'رابط الدخول غير صالح' };
  var c = CacheService.getScriptCache(), v = c.get('TK_' + t);
  if (!v) return { ok: false, error: 'انتهت صلاحية رابط الدخول — افتح التطبيق من البوابة مرة أخرى' };
  c.remove('TK_' + t);
  var o = JSON.parse(v); if (r.app && o.app !== r.app) return { ok: false, error: 'رابط الدخول لتطبيق آخر' };
  var u = readAll_('users').filter(function (x) { return x.id === o.uid; })[0];
  if (!u || u.active === false) return { ok: false, error: 'الحساب غير موجود أو موقوف' };
  if (!portalOk_(u, o.app)) return { ok: false, error: 'ليست لديك صلاحية هذا التطبيق' };
  if (r.full) return { ok: true, u: u };
  var out = { ok: true, user: ssoOut_(u) };
  if (o.app === 'ishraf') { var v = vaultMap_()['halaqat|' + u.id]; if (v && vaultValid_(u, v.pw)) out.ph = ishrafPh_(v.pw); } // يدخل الإشراف ببصمة كلمة مروره
  return out;
}

/* تطبيق الإشراف يتحقق محلياً ببصمة الرمز (sha256 لـ 'ishraf:' + الرمز)، فنرسل له البصمات لا الكلمات */
function ishrafPh_(pw) {
  pw = String(pw).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; }).trim();
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'ishraf:' + pw, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2); }).join('');
}
function ssoPinHashes_(me, cfg) {
  if (!portalCreds_(me, cfg)) return { ok: false, error: 'هذه للمدير أو لمن يملك صلاحية بيانات الدخول' };
  var vm = vaultMap_();
  return { ok: true, list: readAll_('users').filter(function (u) { return u.active !== false && u.username && portalOk_(u, 'ishraf'); }).map(function (u) {
    var v = vm['halaqat|' + u.id], ok = v && vaultValid_(u, v.pw);
    return { id: u.id, name: u.name || '', username: u.username, phone: u.phone || '', role: u.role, ph: ok ? ishrafPh_(v.pw) : '' };
  }) };
}
