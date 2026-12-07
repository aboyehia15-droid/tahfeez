/* ===================== 🩺 وحدة علاج التعثر القرآني =====================
   جزء من «المتابعة الداخلية»: لا تظهر لولي الأمر ولا تدخل في النقاط أو الترتيب.
   تُحفظ في جدول internal نفسه بنوعين:
   — kind:'ttg' مجموعة علاجية (الاسم، تاريخ البدء، الأيام المنفذة)
   — kind:'tt'  طفل في المجموعة (التشخيص، المتابعة اليومية 30 يومًا، القياس، جواز السفر، الحالة) */
const TT_CORE = [['الناس', 6], ['الفلق', 5], ['الإخلاص', 4], ['المسد', 5], ['النصر', 3], ['الكافرون', 6], ['الكوثر', 3]];
const TT_TOTAL = 32;
const TT_CRIT = ['الانتباه والتركيز (5 دقائق فأكثر)', 'الذاكرة السمعية (يعيد جملة من 4 كلمات)', 'سرعة الحفظ (3: أقل من 10 تكرارات، 1: أكثر من 20)', 'الاستبقاء بعد 24 ساعة', 'الاستبقاء بعد أسبوع', 'سلامة النطق ومخارج الحروف', 'تسلسل الآيات دون خلط أو قفز', 'الدافعية والرغبة في الحفظ', 'الثقة والجرأة في التسميع', 'المتابعة والمراجعة المنزلية'];
const TT_REF = ['لا يستجيب للنداء من الخلف أحيانًا', 'تأخر واضح في الكلام عن أقرانه', 'فرط حركة يمنع المشاركة', 'ضعف ملحوظ في التواصل البصري'];
const TT_PLAN = [
  [1, 'تشخيص', 'التشخيص القبلي: تسميع المحفوظ واختبار الذاكرة السمعية', 'بطاقة التشخيص', 'الصدى في الجبل'],
  [1, 'تشخيص', 'إكمال التشخيص (الاستبقاء) + قصة سورة الناس + استماع 10 مرات', 'الاستماع النشط', 'من صاحب الصورة؟'],
  [1, 'الناس', 'سورة الناس: الآيتان 1–2', 'التلقين المقطعي + الإشارات', 'المرآة'],
  [1, 'الناس', 'سورة الناس: الآيتان 3–4 وربطهما بما قبلهما', 'التلقين التراكمي', 'الكرة المتنقلة'],
  [1, 'الناس', 'سورة الناس: الآيتان 5–6 ثم السورة كاملة', 'الحفظ البصري', 'قطار الآيات'],
  [1, 'الناس', 'تثبيت سورة الناس كاملة', 'المراجعة المتباعدة', 'الحجلة القرآنية'],
  [1, 'تقييم', 'تسميع أسبوعي + تقييم مصغر + رسالة لولي الأمر', 'التسميع الفردي', 'برج الحفظ'],
  [2, 'الفلق', 'قصة الفلق + استماع + الآيتان 1–2', 'القصة والمعنى', 'الصدى في الجبل'],
  [2, 'الفلق', 'سورة الفلق: الآيات 3–5', 'التلقين المقطعي', 'الضوء الأخضر والأحمر'],
  [2, 'الفلق', 'الفلق كاملة + مراجعة الناس', 'الإيقاع والترديد', 'المايسترو'],
  [2, 'الإخلاص', 'قصة الإخلاص + الآيتان 1–2', 'الحفظ الحركي', 'المرآة'],
  [2, 'الإخلاص', 'الإخلاص: الآيتان 3–4 ثم السورة كاملة', 'الحفظ البصري', 'صيد السمك القرآني'],
  [2, 'ربط', 'ربط الإخلاص ← الفلق ← الناس بالتسلسل', 'التسلسل والربط', 'الكرة المتنقلة'],
  [2, 'تقييم', 'تسميع أسبوعي + تقييم مصغر', 'التسميع الفردي', 'شجرة الحفظ'],
  [3, 'المسد', 'قصة المسد + الآيتان 1–2', 'القصة والمعنى', 'من صاحب الصورة؟'],
  [3, 'المسد', 'سورة المسد: الآيات 3–5', 'التلقين المقطعي', 'الهاتف القرآني'],
  [3, 'المسد', 'تثبيت المسد + مراجعة الناس والفلق', 'المراجعة المتباعدة', 'الحجلة القرآنية'],
  [3, 'النصر', 'قصة النصر + الآيتان 1–2', 'الحفظ البصري', 'الصدى في الجبل'],
  [3, 'النصر', 'سورة النصر: الآية 3 ثم السورة كاملة', 'الإيقاع والترديد', 'المايسترو'],
  [3, 'مراجعة', 'مراجعة شاملة للسور الخمس', 'التسلسل والربط', 'كنز الآيات'],
  [3, 'تقييم', 'تسميع أسبوعي + تقييم مصغر', 'التسميع الفردي', 'برج الحفظ'],
  [4, 'الكافرون', 'قصة الكافرون + الآيات 1–3', 'القصة والمعنى', 'المرآة'],
  [4, 'الكافرون', 'الكافرون: الآيات 4–6 مع التنبيه على الآيات المتشابهة', 'الحفظ الحركي', 'الضوء الأخضر والأحمر'],
  [4, 'الكوثر', 'قصة الكوثر + السورة كاملة', 'الحفظ البصري', 'صيد السمك القرآني'],
  [4, 'مراجعة', 'مراجعة متباعدة من الناس إلى الكوثر', 'المراجعة المتباعدة', 'برج الحفظ'],
  [4, 'مراجعة', 'الطفل يلقّن زملاءه', 'الثقة والاسترجاع', 'المعلم الصغير'],
  [4, 'علاج فردي', 'معالجة الأخطاء الفردية المسجلة في البطاقات', 'التلقين المقطعي الفردي', 'صندوق الهمس'],
  [4, 'عرض', 'لقاء أولياء الأمور: الأطفال يعرضون محفوظهم', 'الإيقاع والترديد', 'قطار الآيات'],
  [4, 'قياس', 'القياس البعدي (1): تسميع سور الخطة وعدّ الأخطاء', 'بطاقة القياس', '—'],
  [4, 'قياس', 'القياس البعدي (2) + حفل التكريم + قرار الخروج أو الاستمرار', 'بطاقة القياس', 'شجرة الحفظ']];
const TT_STATUS = { active: ['في البرنامج', 'blue'], exit: ['خرج متقنًا', 'green'], cont: ['يستمر دورة ثانية', 'gold'], ref: ['محال لمختص', 'red'] };
const ttLevel = s => s >= 24 ? ['أ', 'تعثر بسيط', 'آيتان في الجلسة، 15–20 تكرارًا، هدف 7 سور (32 آية)', 32] : s >= 17 ? ['ب', 'تعثر متوسط', 'آية في الجلسة، 20–25 تكرارًا، هدف 5 سور (23 آية)', 23] : ['ج', 'تعثر شديد', 'نصف آية في الجلسة، 25–30 تكرارًا، هدف 3 سور (15 آية)', 15];
const isTT = x => x.kind === 'tt' || x.kind === 'ttg';
const ttAll = () => intVisibleAll().filter(isTT);
const ttGroups = () => ttAll().filter(x => x.kind === 'ttg').sort((a, b) => (a.start < b.start ? 1 : -1));
const ttKids = gid => ttAll().filter(x => x.kind === 'tt' && x.grp === gid).map(x => ({ x, s: byId('students', x.studentId) })).filter(o => o.s).sort((a, b) => a.s.name.localeCompare(b.s.name, 'ar'));
const ttSum = x => ((x.diag || {}).s || []).reduce((a, b) => a + (+b || 0), 0);
const ttFull = x => ((x.diag || {}).s || []).length === 10 && x.diag.s.every(v => v > 0);
const ttStars = r => (r && r.a !== false ? (+r.h || 0) + (+r.r || 0) + (+r.f || 0) : 0);
const ttCanEdit = () => can('follower');
const ttShort = n => String(n || '').split(/\s+/).slice(0, 2).join(' ');
function ttDayDate(g, n) { const wd = S.settings.workDays || [0, 1, 2, 3, 4]; let d = g.start, c = 0; for (let i = 0; i < 200 && d; i++) { if (wd.includes(parseISO(d).getDay())) { c++; if (c === n) return d; } d = addDays(d, 1); } return ''; }
function ttTodayN(g) { const t = todayISO(); for (let n = 1; n <= 30; n++) if (ttDayDate(g, n) >= t) return n; return 30; }
const _ttT = {};
function ttPut(row, later) { clearTimeout(_ttT[row.id]); if (later) _ttT[row.id] = setTimeout(() => save('internal', row, true), 700); else save('internal', row, true); }
let TT = { g: '', tab: 'group', kid: '', day: 0, ps: '' };

function intTabs(cur) {
  if (!canIntPage()) return `<div class="card small" style="background:#eef6ff;border:1px solid #cfe3f7">👁️ للاطلاع فقط — تظهر لك بيانات طلاب فصلك في الوحدة. الإضافة والتعديل للمتابِع والإدارة.</div>`;
  return `<div class="tabs"><button class="${cur === 'int' ? 'on' : ''}" onclick="location.hash='#/internal'">🔍 المتابعات الداخلية</button><button class="${cur === 'tt' ? 'on' : ''}" onclick="location.hash='#/internal/tt'">🩺 وحدة علاج التعثر القرآني</button></div>`;
}

function viewTaathur(v) {
  const gs = ttGroups(); if (!gs.some(g => g.id === TT.g)) TT.g = gs[0] ? gs[0].id : '';
  const g = gs.find(x => x.id === TT.g);
  const TABS = [['group', '👦 المجموعة'], ['diag', '🩺 التشخيص'], ['daily', '📅 المتابعة اليومية'], ['plan', '🗓️ خطة 30 يومًا'], ['measure', '📏 القياس والنتائج'], ['pass', '🎖️ الجواز والشهادة'], ['lib', '📘 المنهج والدليل والقصص']];
  if (!g) TT.tab = 'lib';
  v.innerHTML = `${intTabs('tt')}<div class="page-head"><h2>🩺 وحدة علاج التعثر القرآني</h2><span class="sp"></span>
    ${gs.length > 1 ? `<select class="inp" id="tt-g" style="width:auto">${gs.map(x => `<option value="${x.id}" ${x.id === TT.g ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}
    ${ttCanEdit() ? '<button class="btn gold" id="tt-new">➕ مجموعة علاجية جديدة</button>' : ''}${g ? '<button class="btn light" id="tt-rep">📄 تقرير المجموعة</button>' : ''}</div>
    <div class="card small" style="background:#fdf8ea;border:1px solid #f0dfa8">🔒 برنامج علاجي 30 يومًا لأطفال 4–6 سنوات (5–10 أطفال) ممن يعانون ضعف الحفظ والنسيان وبطء التعلم، يُنفَّذ داخل الحلقة بوقت علاجي 20–25 دقيقة يوميًا. <b>متابعة داخلية لا تظهر لولي الأمر ولا تؤثر على النقاط أو الترتيب.</b></div>
    ${g ? `<div class="tabs" id="tt-tabs">${TABS.map(([k, t]) => `<button data-t="${k}" class="${TT.tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : `<div class="card empty">لا توجد مجموعة علاجية بعد${ttCanEdit() ? ' — اضغط «➕ مجموعة علاجية جديدة» واختر الأطفال المتعثرين' : ''}.</div>`}
    <div id="tt-body"></div>`;
  const redraw = () => viewTaathur(v);
  if ($('#tt-g', v)) $('#tt-g', v).onchange = e => { TT.g = e.target.value; TT.kid = ''; TT.day = 0; redraw(); };
  if ($('#tt-new', v)) $('#tt-new', v).onclick = () => ttGroupForm(null, id => { TT.g = id; TT.tab = 'group'; redraw(); });
  if ($('#tt-rep', v)) $('#tt-rep', v).onclick = () => ttReport(g);
  if ($('#tt-tabs', v)) $('#tt-tabs', v).onclick = e => { const b = e.target.closest('button'); if (!b) return; TT.tab = b.dataset.t; redraw(); };
  const body = $('#tt-body', v);
  ({ group: ttTabGroup, diag: ttTabDiag, daily: ttTabDaily, plan: ttTabPlan, measure: ttTabMeasure, pass: ttTabPass, lib: ttTabLib })[TT.tab](body, g, redraw);
}

/* ——— 👦 المجموعة ——— */
function ttTabGroup(el, g, redraw) {
  const K = ttKids(g.id); const done = (g.done || []).length; const n = ttTodayN(g);
  el.innerHTML = `<div class="grid g4">
    <div class="card stat"><div class="n">${K.length}</div><div class="small muted">طفل في المجموعة</div></div>
    <div class="card stat"><div class="n">${fmtDate(g.start, false)}</div><div class="small muted">تاريخ البدء</div></div>
    <div class="card stat"><div class="n">${g.start > todayISO() ? '—' : n + ' / 30'}</div><div class="small muted">يوم البرنامج الحالي</div></div>
    <div class="card stat"><div class="n">${done} / 30</div><div class="small muted">أيام منفذة</div><div class="tt-prog"><i style="width:${done / 30 * 100}%"></i></div></div></div>
    ${K.length < 5 || K.length > 10 ? `<div class="card small" style="background:#fff4f4">⚠️ العدد المقترح للمجموعة العلاجية من 5 إلى 10 أطفال (الحالي ${K.length}).</div>` : ''}
    <div class="card"><h3>👦 أطفال المجموعة <span class="sp"></span>${ttCanEdit() ? '<button class="btn sm light" id="tt-edit">✏️ تعديل المجموعة</button><button class="btn sm ghost" id="tt-del" style="color:var(--red)">🗑️ حذف المجموعة</button>' : ''}</h3>
    <div style="overflow-x:auto"><table class="tbl"><tr><th>م</th><th>الطفل</th><th>الفصل</th><th>العمر</th><th>التشخيص</th><th>المستوى</th><th>متوسط النجوم</th><th>السور المختومة</th><th>الحالة</th></tr>
    ${K.map(({ x, s }, i) => { const f = ttFull(x), sm = ttSum(x); const days = Object.values(x.daily || {}).filter(r => r.h || r.r || r.f); const av = days.length ? (days.reduce((a, r) => a + ttStars(r), 0) / days.length).toFixed(1) : '—';
      return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td><td>${esc((byId('classes', s.classId) || {}).name || '')}</td><td>${ageFrom(s.birthDate) || '—'}</td><td>${f ? sm + '/30' : '<span class="muted">غير مكتمل</span>'}</td><td>${f ? `<span class="chip ${sm >= 24 ? 'green' : sm >= 17 ? 'gold' : 'red'}">(${ttLevel(sm)[0]}) ${ttLevel(sm)[1]}</span>` : '—'}</td><td>${av}${av !== '—' ? ' / 9' : ''}</td><td>${(x.pass || []).length} / 7</td>
      <td>${ttCanEdit() ? `<select class="inp" data-st="${x.id}" style="padding:4px;width:auto">${Object.entries(TT_STATUS).map(([k, t]) => `<option value="${k}" ${(x.status || 'active') === k ? 'selected' : ''}>${t[0]}</option>`).join('')}</select>` : `<span class="chip ${TT_STATUS[x.status || 'active'][1]}">${TT_STATUS[x.status || 'active'][0]}</span>`}</td></tr>`; }).join('') || '<tr><td colspan="9">لا يوجد أطفال — اضغط «تعديل المجموعة»</td></tr>'}</table></div></div>
    <div class="card"><h3>🧭 معايير الدخول والخروج</h3><div class="grid g2 small"><div><b>يُحال الطفل للوحدة إذا:</b><ul style="margin:6px 0"><li>لم يتقن 3 آيات قصيرة بعد أسبوعين من التلقين المعتاد.</li><li>ينسى محفوظه خلال 48 ساعة أكثر من مرتين أسبوعيًا.</li><li>يحتاج أكثر من 15 تكرارًا لحفظ آية من 3–4 كلمات.</li><li>حصل في التشخيص على 23 فأقل من 30.</li></ul></div>
    <div><b>يخرج من الوحدة إذا:</b><ul style="margin:6px 0"><li>أتقن 80% فأكثر من آيات خطة مستواه.</li><li>احتفظ بمحفوظه بعد أسبوع دون أخطاء جوهرية.</li><li>حفظ آية جديدة قصيرة بأقل من 10 تكرارات.</li><li>ثم يُتابَع أسبوعيًا لمدة شهر في حلقته.</li></ul></div></div></div>`;
  el.onchange = e => { const t = e.target; if (!t.dataset.st) return; const x = ttAll().find(r => r.id === t.dataset.st); if (!x) return; x.status = t.value; ttPut(x); toast('✔️ حُفظت الحالة'); };
  if ($('#tt-edit', el)) $('#tt-edit', el).onclick = () => ttGroupForm(g, redraw);
  if ($('#tt-del', el)) $('#tt-del', el).onclick = async () => { if (!await confirmBox(`حذف المجموعة «${esc(g.name)}» وكل بيانات أطفالها في الوحدة؟`, '🗑️ حذف')) return; ttAll().filter(x => x.kind === 'tt' && x.grp === g.id).forEach(x => remove('internal', x.id)); remove('internal', g.id); TT.g = ''; toast('🗑️ حُذفت المجموعة'); redraw(); };
}

function ttGroupForm(g, after) {
  const cls = myClasses(); const cur = g ? ttAll().filter(x => x.kind === 'tt' && x.grp === g.id) : [];
  const sel = new Set(cur.map(x => x.studentId));
  const usedElse = new Set(ttAll().filter(x => x.kind === 'tt' && (!g || x.grp !== g.id) && (x.status || 'active') === 'active').map(x => x.studentId));
  const m = modal({ title: g ? '✏️ تعديل المجموعة العلاجية' : '➕ مجموعة علاجية جديدة', wide: true, body: `
    <div class="grid g2"><div class="field"><label>اسم المجموعة</label><input class="inp" id="tg-n" value="${esc(g ? g.name : 'مجموعة العلاج ' + (ttGroups().length + 1))}"></div>
    <div class="field"><label>تاريخ بدء البرنامج (اليوم الأول)</label><input type="date" class="inp" id="tg-d" value="${g ? g.start : todayISO()}"></div></div>
    <div class="small muted" style="margin-bottom:6px">اختر الأطفال المتعثرين (المقترح 5–10). تظهر الفصول التي تتابعها.</div>
    ${cls.map(c => { const L = studentsOfClass(c.id); return L.length ? `<div class="card" style="padding:10px"><b>🏫 ${esc(c.name)}</b><div class="row" style="flex-wrap:wrap;gap:6px;margin-top:6px">${L.map(s => `<label class="chip" style="padding:6px 10px;cursor:pointer"><input type="checkbox" value="${s.id}" ${sel.has(s.id) ? 'checked' : ''}> ${esc(s.name)}${usedElse.has(s.id) ? ' <small>(في مجموعة أخرى)</small>' : ''}</label>`).join('')}</div></div>` : ''; }).join('') || '<div class="empty">لا توجد فصول</div>'}`,
    foot: '<button class="btn" data-save>💾 حفظ</button><span class="small muted" id="tg-c"></span>' });
  const cnt = () => { const n = $$('input[type=checkbox]:checked', m.el).length; $('#tg-c', m.el).textContent = ` ${n} طفل محدد` + (n > 10 ? ' — أكثر من 10!' : ''); };
  m.el.addEventListener('change', cnt); cnt();
  $('[data-save]', m.el).onclick = () => {
    const ids = $$('input[type=checkbox]:checked', m.el).map(x => x.value); const name = $('#tg-n', m.el).value.trim() || 'مجموعة العلاج'; const start = $('#tg-d', m.el).value || todayISO();
    if (!ids.length) return toast('اختر طفلًا واحدًا على الأقل');
    const first = byId('students', ids[0]); const me = S.me || {};
    const grp = g || { id: 'ttg_' + uid(), kind: 'ttg', done: [], fid: me.id || '', fname: me.name || '' };
    Object.assign(grp, { name, start, date: start, sid: grp.id, classId: first.classId, studentId: '' }); save('internal', grp, true);
    ids.forEach(sid => { if (cur.some(x => x.studentId === sid)) return; const s = byId('students', sid);
      save('internal', { id: 'tt_' + uid(), kind: 'tt', grp: grp.id, sid: grp.id, studentId: sid, classId: s.classId, date: start, fid: grp.fid, fname: grp.fname, diag: { s: Array(10).fill(0), r: [], note: '' }, daily: {}, meas: {}, pass: [], status: 'active' }, true); });
    cur.filter(x => !ids.includes(x.studentId)).forEach(x => remove('internal', x.id));
    cur.filter(x => ids.includes(x.studentId)).forEach(x => { if (x.date !== start) { x.date = start; save('internal', x, true); } });
    m.close(); toast('✔️ حُفظت المجموعة (' + ids.length + ' طفل)'); after && after(grp.id);
  };
}

/* ——— 🩺 التشخيص ——— */
function ttTabDiag(el, g) {
  const K = ttKids(g.id); if (!K.some(o => o.x.id === TT.kid)) TT.kid = K[0] ? K[0].x.id : '';
  const o = K.find(k => k.x.id === TT.kid);
  const draw = () => {
    const x = o && o.x; if (x) { x.diag = x.diag || { s: Array(10).fill(0), r: [], note: '' }; }
    const sm = x ? ttSum(x) : 0, f = x && ttFull(x), L = ttLevel(sm);
    el.innerHTML = `<div class="card small"><b>📋 إجراءات التشخيص (اليومان 1–2):</b> ① تسميع المحفوظ من قصار السور. ② الذاكرة السمعية: قل «القطة تشرب الحليب صباحًا» واطلب إعادتها. ③ سرعة الحفظ: لقّنه «الله الصمد» وعدّ التكرارات. ④ الاستبقاء: اسأله عنها في اليوم التالي وبعد أسبوع. ⑤ الملاحظة وسؤال ولي الأمر عن المراجعة المنزلية.</div>
    <div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><b>الطفل:</b><select class="inp" id="td-k" style="width:auto">${K.map(k => `<option value="${k.x.id}" ${k.x.id === TT.kid ? 'selected' : ''}>${esc(k.s.name)}${ttFull(k.x) ? ' ✔' : ''}</option>`).join('')}</select></div>
    ${x ? `<div class="grid g2"><div class="card">${TT_CRIT.map((c, i) => `<div class="tt-crit"><span>${i + 1}. ${c}</span><div class="tt-seg" data-i="${i}">${[1, 2, 3].map(val => `<button type="button" data-v="${val}" class="${x.diag.s[i] === val ? 'on' : ''}" ${ttCanEdit() ? '' : 'disabled'}>${val}</button>`).join('')}</div></div>`).join('')}<div class="small muted" style="margin-top:6px">1 = ضعيف · 2 = متوسط · 3 = جيد</div></div>
      <div><div class="card" style="text-align:center"><div class="small muted">المجموع</div><div style="font-size:34px;font-weight:800;color:var(--teal)">${sm} / 30</div><div style="font-weight:700">${f ? `المستوى (${L[0]}) — ${L[1]}` : 'أكمل جميع المعايير'}</div><div class="small muted">${f ? L[2] : ''}</div></div>
      <div class="card"><h3>⚕️ مؤشرات تستدعي الإحالة لمختص</h3>${TT_REF.map((r, i) => `<label style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" data-r="${i}" ${x.diag.r.includes(i) ? 'checked' : ''} ${ttCanEdit() ? '' : 'disabled'}> ${r}</label>`).join('')}</div>
      <div class="card"><div class="field"><label>ملاحظات المعلم</label><textarea class="inp" id="td-n" rows="3" ${ttCanEdit() ? '' : 'disabled'}>${esc(x.diag.note || '')}</textarea></div></div></div></div>` : '<div class="card empty">لا يوجد أطفال في المجموعة</div>'}
    <div class="card"><h3>📊 ملخص تشخيص المجموعة</h3><div style="overflow-x:auto"><table class="tbl"><tr><th>الطفل</th>${TT_CRIT.map((c, i) => `<th title="${c}">${i + 1}</th>`).join('')}<th>المجموع</th><th>المستوى</th><th>إحالة</th></tr>
    ${K.map(k => { const s2 = ttSum(k.x), f2 = ttFull(k.x); return `<tr><td class="r"><b>${esc(k.s.name)}</b></td>${TT_CRIT.map((c, i) => `<td>${((k.x.diag || {}).s || [])[i] || '—'}</td>`).join('')}<td><b>${f2 ? s2 : '—'}</b></td><td>${f2 ? '(' + ttLevel(s2)[0] + ') ' + ttLevel(s2)[1] : 'غير مكتمل'}</td><td>${((k.x.diag || {}).r || []).length ? '<b style="color:var(--red)">نعم</b>' : 'لا'}</td></tr>`; }).join('')}</table></div></div>`;
    if (!x) return;
    $('#td-k', el).onchange = e => { TT.kid = e.target.value; ttTabDiag(el, g); };
    $$('.tt-seg', el).forEach(sg => sg.onclick = e => { const b = e.target.closest('button'); if (!b || !ttCanEdit()) return; x.diag.s[+sg.dataset.i] = +b.dataset.v; ttPut(x); draw(); });
    $$('[data-r]', el).forEach(c => c.onchange = () => { const i = +c.dataset.r; x.diag.r = c.checked ? [...new Set([...x.diag.r, i])] : x.diag.r.filter(z => z !== i); if (x.diag.r.length && (x.status || 'active') === 'active') {} ttPut(x); draw(); });
    $('#td-n', el).oninput = e => { x.diag.note = e.target.value; ttPut(x, true); };
  };
  draw();
}

/* ——— 📅 المتابعة اليومية ——— */
function ttTabDaily(el, g, redraw) {
  if (!TT.day) TT.day = ttTodayN(g);
  const K = ttKids(g.id); const d = TT.day; const P = TT_PLAN[d - 1]; const isDone = (g.done || []).includes(d);
  const sel = (x, f) => { const r = (x.daily || {})[d] || {}; const val = +r[f] || 0; return `<select class="inp" data-x="${x.id}" data-f="${f}" style="padding:4px;width:auto" ${ttCanEdit() ? '' : 'disabled'}><option value="0">—</option>${[1, 2, 3].map(n => `<option value="${n}" ${val === n ? 'selected' : ''}>${n}</option>`).join('')}</select>`; };
  el.innerHTML = `<div class="card"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>اليوم:</b><select class="inp" id="tf-d" style="width:auto">${TT_PLAN.map((p, i) => `<option value="${i + 1}" ${d === i + 1 ? 'selected' : ''}>اليوم ${i + 1} — ${fmtDate(ttDayDate(g, i + 1), false)}${(g.done || []).includes(i + 1) ? ' ✔' : ''}</option>`).join('')}</select>
    <span class="sp"></span>${ttCanEdit() ? `<button class="btn sm ${isDone ? '' : 'light'}" id="tf-done">${isDone ? '✔️ تم تنفيذ اليوم' : '☐ تحديد اليوم كمنفذ'}</button>` : ''}</div>
    <div style="margin-top:8px"><b>🎯 هدف اليوم:</b> ${P[2]}<div class="small muted">الاستراتيجية: ${P[3]} · اللعبة: ${P[4]} · واجب البيت: استماع وترديد 5 دقائق</div></div></div>
    <div class="card"><h3>⭐ بطاقة المتابعة اليومية <span class="small muted" style="font-weight:400">(1 ضعيف · 2 متوسط · 3 جيد — النجوم حتى 9)</span></h3>
    <div style="overflow-x:auto"><table class="tbl"><tr><th>الطفل</th><th>حضر</th><th>الحفظ</th><th>المراجعة</th><th>التركيز</th><th>النجوم</th><th style="min-width:180px">ملاحظة</th><th>ولي الأمر</th></tr>
    ${K.map(({ x, s }) => { const r = (x.daily || {})[d] || {}; const st = ttStars(r); return `<tr><td class="r"><b>${esc(s.name)}</b></td><td><input type="checkbox" data-x="${x.id}" data-f="a" ${r.a !== false ? 'checked' : ''} ${ttCanEdit() ? '' : 'disabled'}></td><td>${sel(x, 'h')}</td><td>${sel(x, 'r')}</td><td>${sel(x, 'f')}</td><td style="color:var(--gold);white-space:nowrap;font-weight:700">${st ? '★'.repeat(st) + ' ' + st : '—'}</td><td><input class="inp" data-x="${x.id}" data-f="n" value="${esc(r.n || '')}" placeholder="ملاحظة…" ${ttCanEdit() ? '' : 'disabled'}></td><td>${s.guardianPhone ? `<button class="btn sm wa" data-wa="${x.id}">💬</button>` : '—'}</td></tr>`; }).join('') || '<tr><td colspan="8">لا يوجد أطفال</td></tr>'}</table></div></div>
    <div class="card"><h3>📈 الملخص الأسبوعي (متوسط النجوم من 9)</h3><div style="overflow-x:auto"><table class="tbl"><tr><th>الطفل</th><th>الأسبوع 1</th><th>الأسبوع 2</th><th>الأسبوع 3</th><th>الأسبوع 4</th><th>أيام الحضور</th></tr>
    ${K.map(({ x, s }) => { let att = 0; const w = [1, 2, 3, 4].map(W => { const v = TT_PLAN.map((p, i) => [p, i + 1]).filter(([p]) => p[0] === W).map(([p, n]) => (x.daily || {})[n]).filter(r => r && (r.h || r.r || r.f)); v.forEach(r => { if (r.a !== false) att++; }); return v.length ? (v.reduce((a, r) => a + ttStars(r), 0) / v.length).toFixed(1) : '—'; });
      return `<tr><td class="r">${esc(s.name)}</td>${w.map(z => `<td>${z}</td>`).join('')}<td>${att}</td></tr>`; }).join('')}</table></div></div>`;
  $('#tf-d', el).onchange = e => { TT.day = +e.target.value; ttTabDaily(el, g, redraw); };
  if ($('#tf-done', el)) $('#tf-done', el).onclick = () => { g.done = g.done || []; g.done = g.done.includes(d) ? g.done.filter(z => z !== d) : [...g.done, d]; ttPut(g); ttTabDaily(el, g, redraw); };
  const upd = (t, later) => { const x = ttAll().find(r => r.id === t.dataset.x); if (!x) return; x.daily = x.daily || {}; const r = x.daily[d] = x.daily[d] || { a: true }; const f = t.dataset.f;
    r[f] = f === 'a' ? t.checked : f === 'n' ? t.value : +t.value; ttPut(x, later); if (!later) ttTabDaily(el, g, redraw); };
  el.onchange = e => { if (e.target.dataset.x && e.target.dataset.f !== 'n') upd(e.target); };
  el.oninput = e => { if (e.target.dataset.f === 'n') upd(e.target, true); };
  el.onclick = e => { const b = e.target.closest('[data-wa]'); if (!b) return; const o = K.find(k => k.x.id === b.dataset.wa); if (!o) return; const r = (o.x.daily || {})[d]; const st = ttStars(r);
    const msg = `السلام عليكم ورحمة الله\nولي أمر الطفل ${o.s.name} الكريم،\nإنجاز اليوم (${fmtDate(ttDayDate(g, d), false)}): ${P[2]}.\n${r ? `حصل اليوم على ${st} نجوم من 9 ⭐\n` : ''}واجب البيت (5 دقائق فقط): استماع للمقطع 3 مرات، ثم ترديده معه بهدوء، ومدحه على المحاولة.\nشكرًا لتعاونكم — ${S.settings.complexName}`;
    window.open(waLink(o.s.guardianPhone, msg), '_blank'); };
}

/* ——— 🗓️ الخطة ——— */
function ttTabPlan(el, g) {
  const done = g.done || [];
  el.innerHTML = `<div class="card small">أربعة أسابيع: تشخيص وتهيئة، ثم سورتان أسبوعيًا، ويوم سابع للتسميع والتقييم المصغر، وختام بقياس بعدي وحفل. المستوى (ج) يكتفي بالناس والفلق والإخلاص ويُستغل الباقي في التثبيت. <b>بنية الجلسة (25 دقيقة):</b> تهيئة 3 · قصة واستماع 3 · تلقين مقطعي 7 · لعبة 5 · تسميع فردي 4 · مراجعة وتعزيز 3.</div>
    <div class="card" style="padding:0;overflow:hidden">${TT_PLAN.map((p, i) => { const n = i + 1, on = done.includes(n); return `<div class="tt-day ${on ? 'done' : ''}"><div class="tt-dn">${n}<small>${fmtDate(ttDayDate(g, n), false)}</small></div><div><b>${['تقييم', 'قياس', 'تشخيص', 'مراجعة', 'ربط', 'عرض', 'علاج فردي'].includes(p[1]) ? p[1] : 'سورة ' + p[1]}</b> — ${p[2]}<div class="small muted">الأسبوع ${p[0]} · الاستراتيجية: ${p[3]} · اللعبة: ${p[4]}</div></div>${ttCanEdit() ? `<input type="checkbox" data-n="${n}" ${on ? 'checked' : ''} style="width:24px;height:24px">` : (on ? '✔️' : '')}</div>`; }).join('')}</div>`;
  el.onchange = e => { const n = +e.target.dataset.n; if (!n) return; g.done = e.target.checked ? [...new Set([...(g.done || []), n])] : (g.done || []).filter(z => z !== n); ttPut(g); ttTabPlan(el, g); };
}

/* ——— 📏 القياس ——— */
function ttStats(K) {
  const ms = K.map(o => o.x.meas || {}).filter(m => m.a1 !== undefined && m.a1 !== '' && m.a2 !== undefined && m.a2 !== '');
  const av = f => ms.length ? ms.reduce((a, m) => a + (+m[f] || 0), 0) / ms.length : 0;
  const o = { n: ms.length }; ['a1', 'a2', 'e1', 'e2', 'r1', 'r2', 'p1', 'p2'].forEach(f => o[f] = av(f));
  o.gain = o.a1 ? Math.round((o.a2 - o.a1) / o.a1 * 100) : 0; o.err = o.e1 ? Math.round((o.e1 - o.e2) / o.e1 * 100) : 0; o.rep = o.r1 ? Math.round((o.r1 - o.r2) / o.r1 * 100) : 0;
  o.ach = K.filter(k => { const m = k.x.meas || {}; if (m.a2 === undefined || m.a2 === '') return false; const tgt = ttFull(k.x) ? ttLevel(ttSum(k.x))[3] : TT_TOTAL; return +m.a2 >= Math.ceil(tgt * .8); }).length;
  o.crit = [[o.gain >= 50, 'نمو متوسط الآيات المتقنة 50% فأكثر', o.gain + '%'], [o.err >= 50, 'انخفاض أخطاء التسميع 50% فأكثر', o.err + '%'], [o.rep >= 30, 'انخفاض تكرارات حفظ الآية 30% فأكثر', o.rep + '%'], [o.p2 >= 75, 'متوسط الاستبقاء بعد أسبوع 75% فأكثر', Math.round(o.p2) + '%'], [o.n && o.ach / o.n >= .8, '80% من الأطفال أتقنوا 80% من خطة مستواهم', o.n ? Math.round(o.ach / o.n * 100) + '%' : '—']];
  return o;
}
function ttTabMeasure(el, g) {
  const K = ttKids(g.id); const F = ['a1', 'a2', 'e1', 'e2', 'r1', 'r2', 'p1', 'p2'];
  const draw = () => { const o = ttStats(K);
    el.innerHTML = `<div class="card small">القياس القبلي في اليومين 1–2، والبعدي في اليومين 29–30 بالأدوات نفسها: تسميع سور الخطة (${TT_CORE.map(s => s[0]).join('، ')} = ${TT_TOTAL} آية)، وعدّ الأخطاء، واختبار حفظ آية جديدة (عدد التكرارات)، واختبار الاستبقاء بعد أسبوع (%).</div>
    <div class="grid g4">${[[o.n ? num(o.a1, 1) + ' ← ' + num(o.a2, 1) : '—', 'متوسط الآيات المتقنة /32'], [o.n ? (o.gain > 0 ? '+' : '') + o.gain + '%' : '—', 'نمو الحفظ'], [o.n ? '−' + o.err + '%' : '—', 'انخفاض الأخطاء'], [o.n ? Math.round(o.p1) + '% ← ' + Math.round(o.p2) + '%' : '—', 'الاستبقاء بعد أسبوع']].map(z => `<div class="card stat"><div class="n" style="font-size:26px">${z[0]}</div><div class="small muted">${z[1]}</div></div>`).join('')}</div>
    <div class="card"><h3>📏 بطاقة القياس القبلي والبعدي</h3><div style="overflow-x:auto"><table class="tbl tt-ms"><tr><th rowspan="2">الطفل</th><th colspan="2">آيات متقنة /32</th><th colspan="2">أخطاء التسميع</th><th colspan="2">تكرارات حفظ آية</th><th colspan="2">الاستبقاء %</th><th rowspan="2">الهدف</th><th rowspan="2">قبل ← بعد</th></tr><tr><th>قبلي</th><th>بعدي</th><th>قبلي</th><th>بعدي</th><th>قبلي</th><th>بعدي</th><th>قبلي</th><th>بعدي</th></tr>
    ${K.map(({ x, s }) => { const m = x.meas || {}; const tgt = ttFull(x) ? ttLevel(ttSum(x))[3] : TT_TOTAL; const ok = m.a2 !== undefined && m.a2 !== '' && +m.a2 >= Math.ceil(tgt * .8);
      return `<tr><td class="r"><b>${esc(s.name)}</b></td>${F.map(f => `<td><input type="number" min="0" class="inp" data-x="${x.id}" data-f="${f}" value="${m[f] ?? ''}" ${ttCanEdit() ? '' : 'disabled'}></td>`).join('')}<td>${tgt}</td><td><div class="tt-bar"><i style="width:${Math.min(100, (+m.a1 || 0) / TT_TOTAL * 100)}%;background:#9aa8a0"></i></div><div class="tt-bar"><i style="width:${Math.min(100, (+m.a2 || 0) / TT_TOTAL * 100)}%"></i></div>${ok ? '<span class="chip green">حقق الهدف</span>' : ''}</td></tr>`; }).join('')}</table></div></div>
    <div class="card"><h3>✅ معايير نجاح الوحدة</h3>${o.crit.map(c => `<div style="padding:4px 0"><b style="color:${c[0] ? 'var(--green)' : 'var(--red)'}">${c[0] ? '✓ تحقق' : '✗ لم يتحقق'}</b> — ${c[1]} <span class="muted">(${c[2]})</span></div>`).join('')}
    <div class="small muted" style="margin-top:8px">قرار الخروج أو الاستمرار لكل طفل يُسجَّل في تبويب «المجموعة» (الحالة).</div></div>`;
  };
  draw();
  el.onchange = e => { const t = e.target; if (!t.dataset.x) return; const x = ttAll().find(r => r.id === t.dataset.x); if (!x) return; x.meas = x.meas || {}; x.meas[t.dataset.f] = t.value === '' ? '' : +t.value; ttPut(x); draw(); };
}

/* ——— 🎖️ جواز السفر والشهادة ——— */
function ttCertHTML(g, o) {
  const m = o.x.meas || {}; const ps = o.x.pass || [];
  return `<div style="border:10px double var(--teal);border-radius:16px;padding:26px;text-align:center;background:#fffdf7">${repHeader('شهادة إتمام البرنامج', 'وحدة علاج التعثر القرآني')}
  <p style="font-size:20px;margin:14px 0 4px">يسرّنا أن نمنح البطل</p><div style="font-size:36px;font-weight:800;color:#b8860b;margin:6px 0">${esc(o.s.name)}</div>
  <p style="font-size:18px">هذه الشهادة لإتمامه برنامج «30 يومًا مع القرآن» بجدّ ومثابرة${m.a2 !== undefined && m.a2 !== '' ? `، وإتقانه ${esc(m.a2)} آية` : ''}${ps.length ? `، وختمه سور: ${ps.map(esc).join('، ')}` : ''}.</p>
  <p style="font-family:'Amiri Quran',Amiri,serif;font-size:22px;color:var(--teal)">﴿فَإِنَّ مَعَ الْعُسْرِ يُسْرًا﴾</p>
  <div style="display:flex;justify-content:space-between;gap:10px;margin-top:24px;flex-wrap:wrap"><span>معلم الحلقة: ..................</span><span>التاريخ: ${fmtDate(todayISO(), false)}</span><span>المشرف: ${esc(S.settings.supervisor || '..................')}</span></div></div>`;
}
function ttTabPass(el, g) {
  const K = ttKids(g.id); if (!K.some(o => o.x.id === TT.ps)) TT.ps = K[0] ? K[0].x.id : '';
  const o = K.find(k => k.x.id === TT.ps);
  el.innerHTML = `<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><b>الطفل:</b><select class="inp" id="tp-k" style="width:auto">${K.map(k => `<option value="${k.x.id}" ${k.x.id === TT.ps ? 'selected' : ''}>${esc(k.s.name)} (${(k.x.pass || []).length}/7)</option>`).join('')}</select>${o ? '<button class="btn sm" id="tp-print">🖨️ طباعة الشهادة</button><button class="btn sm light" id="tp-all">🖨️ شهادات المجموعة كلها</button>' : ''}</div>
  ${o ? `<div class="card"><h3>🛂 جواز السفر القرآني — يُختم لكل سورة يتقنها الطفل</h3><div class="tt-pass">${TT_CORE.map(([n, a]) => { const on = (o.x.pass || []).includes(n); return `<button type="button" class="tt-stamp ${on ? 'on' : ''}" data-s="${n}" ${ttCanEdit() ? '' : 'disabled'}><b>${n}</b><span class="small">${a} آيات</span><span class="small">${on ? '⭐ تم الختم' : 'لم تُختم'}</span></button>`; }).join('')}</div></div>
  <div class="card" id="tp-cert">${ttCertHTML(g, o)}</div>` : '<div class="card empty">لا يوجد أطفال</div>'}`;
  if (!o) return;
  $('#tp-k', el).onchange = e => { TT.ps = e.target.value; ttTabPass(el, g); };
  $$('.tt-stamp', el).forEach(b => b.onclick = () => { const s = b.dataset.s; const p = o.x.pass || []; o.x.pass = p.includes(s) ? p.filter(z => z !== s) : [...p, s]; ttPut(o.x); ttTabPass(el, g); });
  $('#tp-print', el).onclick = () => printEl($('#tp-cert', el));
  $('#tp-all', el).onclick = () => { const d = document.createElement('div'); d.innerHTML = K.map(k => `<div style="page-break-after:always">${ttCertHTML(g, k)}</div>`).join(''); printEl(d); };
}

/* ——— 📘 المكتبة: المنهج والدليل والألعاب والقصص ——— */
function ttTabLib(el) {
  const L = [['@atfal', '🎈 برنامج الأطفال التفاعلي', 'للعرض على شاشة الحلقة: القصص المصورة بحجم كبير مع قراءة صوتية، رتّب الآيات، أكمل الآية، صورة وسورة، وشجرة نجوم الحلقة'], ['home', '🎯 المشروع', 'الفكرة، الأهداف، معايير الدخول والخروج، أسباب التعثر، الأدوار'], ['curriculum', '📚 المنهج التدريبي', 'مستويات العلاج، الوحدات التدريبية الثماني، بنية الجلسة اليومية'], ['guide', '🧑‍🏫 دليل المعلم', 'تجهيز الركن، القواعد الذهبية، التعامل مع الحالات، التعزيز، الإحالة'], ['games', '🎲 الألعاب المبتكرة', '15 لعبة صفية + 3 ألعاب رقمية: رتّب الآيات، أكمل الآية، عجلة المراجعة'], ['stories', '🖼️ القصص القرآنية المصورة', '37 قصة مصورة: قصة لكل سورة من جزء عم مع درس وسؤال للطفل'], ['plan', '🗓️ خطة 30 يومًا', 'الخطة التفصيلية للعرض والطباعة'], ['extras', '💡 مقترحات إثرائية', 'الرفيق القرآني، بنك التسجيلات، حقيبة ولي الأمر، ورشة المعلمين…']];
  el.innerHTML = `<div class="card small">📘 المادة العلمية للوحدة في صفحة مستقلة تُفتح في نافذة جديدة، ويمكن عرضها للأطفال على الشاشة (القصص والألعاب). أما التسجيل والمتابعة فتتم هنا داخل المنصة.</div>
  <div class="grid g3">${L.map(([h, t, d]) => `<a class="card" href="${h === '@atfal' ? 'atfal.html' : 'taathur.html#' + h}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit;display:block"><h3>${t}</h3><div class="small muted">${d}</div></a>`).join('')}</div>`;
}

/* ——— 📄 تقرير المجموعة ——— */
function ttReport(g) {
  const K = ttKids(g.id); const o = ttStats(K); const done = (g.done || []).length;
  const html = `${repHeader('تقرير وحدة علاج التعثر القرآني', esc(g.name) + ' — بدأت ' + fmtDate(g.start, false))}
  <div class="rep-meta"><span>🔒 <b>للاستخدام الداخلي</b></span><span>عدد الأطفال: <b>${K.length}</b></span><span>الأيام المنفذة: <b>${done} / 30</b></span><span>من حقق هدف مستواه: <b>${o.ach} من ${K.length}</b></span></div>
  <div class="rep-sec">🩺 التشخيص والمستوى والحالة</div><table class="tbl"><tr><th>م</th><th>الطفل</th><th>الفصل</th><th>التشخيص /30</th><th>المستوى</th><th>إحالة</th><th>متوسط النجوم</th><th>السور المختومة</th><th>الحالة</th></tr>
  ${K.map(({ x, s }, i) => { const f = ttFull(x), sm = ttSum(x); const days = Object.values(x.daily || {}).filter(r => r.h || r.r || r.f); const av = days.length ? (days.reduce((a, r) => a + ttStars(r), 0) / days.length).toFixed(1) : '—';
    return `<tr><td>${i + 1}</td><td class="r"><b>${esc(s.name)}</b></td><td>${esc((byId('classes', s.classId) || {}).name || '')}</td><td>${f ? sm : '—'}</td><td>${f ? '(' + ttLevel(sm)[0] + ') ' + ttLevel(sm)[1] : '—'}</td><td>${((x.diag || {}).r || []).length ? 'نعم' : 'لا'}</td><td>${av}</td><td>${(x.pass || []).join('، ') || '—'}</td><td>${TT_STATUS[x.status || 'active'][0]}</td></tr>`; }).join('')}</table>
  <div class="rep-sec">📏 القياس القبلي والبعدي</div><table class="tbl"><tr><th>الطفل</th><th>آيات متقنة</th><th>أخطاء التسميع</th><th>تكرارات حفظ آية</th><th>الاستبقاء %</th></tr>
  ${K.map(({ x, s }) => { const m = x.meas || {}; const c = (a, b) => (m[a] ?? '') === '' && (m[b] ?? '') === '' ? '—' : `${m[a] ?? '—'} ← ${m[b] ?? '—'}`; return `<tr><td class="r">${esc(s.name)}</td><td>${c('a1', 'a2')}</td><td>${c('e1', 'e2')}</td><td>${c('r1', 'r2')}</td><td>${c('p1', 'p2')}</td></tr>`; }).join('')}
  <tr><td class="r"><b>المتوسط</b></td><td><b>${num(o.a1, 1)} ← ${num(o.a2, 1)}</b></td><td><b>${num(o.e1, 1)} ← ${num(o.e2, 1)}</b></td><td><b>${num(o.r1, 1)} ← ${num(o.r2, 1)}</b></td><td><b>${Math.round(o.p1)} ← ${Math.round(o.p2)}</b></td></tr></table>
  <div class="rep-sec">✅ معايير نجاح الوحدة</div><table class="tbl">${o.crit.map(c => `<tr><td class="r">${c[1]}</td><td>${c[2]}</td><td><b>${c[0] ? '✓ تحقق' : '✗ لم يتحقق'}</b></td></tr>`).join('')}</table>
  <div class="rep-foot"><span>معلم الحلقة: ..................</span><span>المشرف: ..................</span><span>مدير المجمع: ..................</span></div>`;
  const m = modal({ title: '📄 تقرير وحدة علاج التعثر — ' + esc(g.name), body: `<div class="report" id="ttrep">${html}</div>`, foot: '<button class="btn" data-p>🖨️ طباعة</button><button class="btn light" data-x>📤 تصدير</button>', wide: true });
  $('[data-p]', m.el).onclick = () => printEl($('#ttrep', m.el), true);
  $('[data-x]', m.el).onclick = () => exportMenu(() => $('#ttrep', m.el), 'وحدة علاج التعثر ' + g.name);
}
