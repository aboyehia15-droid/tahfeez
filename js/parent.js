/* ===================== صفحة الطالب لولي الأمر + نموذج التسجيل ===================== */
let PV = { k: 'month', f: '', t: '' };
/* عرض مخصص من رابط الواتساب: يظهر فقط ما اختاره المعلم في الرسالة وللفترة المحددة */
const PVIEW = (() => { const q = new URLSearchParams(location.search); let v = q.get('v') ? { v: q.get('v'), o: q.get('o') || '', f: q.get('f') || '', t: q.get('t') || '', x: q.get('x') || '' } : q.get('w') ? decodeView(q.get('w')) : null; if (!v) return null; return { v: v.v, o: new Set(String(v.o).split(',').filter(Boolean)), f: v.f, t: v.t, x: v.x }; })();
if (PVIEW) {
  if (PVIEW.f || PVIEW.t) { PV.k = 'custom'; PV.f = PVIEW.f; PV.t = PVIEW.t || PVIEW.f; } else PV.k = 'all';
  const T0 = new Date(); const td = T0.getFullYear() + '-' + String(T0.getMonth() + 1).padStart(2, '0') + '-' + String(T0.getDate()).padStart(2, '0');
  if (PV.k === 'custom' && PV.f === PV.t && PV.f === td) PV.k = 'day';
  else if (PV.k === 'custom') { const d = new Date(td); const m1 = td.slice(0, 8) + '01'; const m2 = new Date(d.getFullYear(), d.getMonth() + 1, 0); const m2s = m2.getFullYear() + '-' + String(m2.getMonth() + 1).padStart(2, '0') + '-' + String(m2.getDate()).padStart(2, '0'); if (PV.f === m1 && PV.t === m2s) PV.k = 'month'; }
}
const PF = k => !PVIEW || PVIEW.o.has(k) || (k === 'far' && PVIEW.o.has('review')) || (k === 'note' && PVIEW.o.has('notes')) || (k === 'grade' && PVIEW.v !== 'daily') || (k === 'media' && PVIEW.v === 'period' && PVIEW.o.has('notes'));

async function viewParent(root, tokenP) {
  root.innerHTML = '<div class="splash"><img src="assets/logo-ibntaymiyah.jpg"><div>جاري تحميل صفحة الطالب…</div></div>';
  let s;
  if (S.server) {
    /* سريع كالبرق: تُعرض آخر نسخة محفوظة على جهاز ولي الأمر فوراً، ثم تُحدَّث من الخادم في الخلفية */
    const CK = 'tz_p_' + tokenP; let cached = null;
    try { cached = JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) {}
    const apply = r => {
      S.data = { students: [], classes: [], users: [], records: [], payments: [], invites: [], exams: [], results: [], settings: [Object.assign({ id: 'main' }, r.settings)] };
      S.data.students = r.mates.map(m => ({ id: m.id, name: m.name, status: 'active', classId: r.student.classId }));
      const i = S.data.students.findIndex(x => x.id === r.student.id); if (i >= 0) S.data.students[i] = Object.assign({ status: 'active' }, r.student); else S.data.students.push(r.student);
      if (r.cls) S.data.classes = [r.cls];
      if (r.teacher && r.cls) S.data.users = [{ id: r.cls.teacherId, name: r.teacher.name, phone: r.teacher.phone }];
      S.data.records = r.mateRecords.filter(x => x.studentId !== r.student.id).map(x => Object.assign({ id: x.studentId + '|' + x.date, classId: r.student.classId }, x)).concat(r.records);
      S.data.payments = r.payments || []; S.data.exams = r.exams || []; S.data.results = r.results || []; S.data.receipts = r.receipts || [];
      return byId('students', r.student.id);
    };
    const show = st => { document.title = 'متابعة الطالب: ' + st.name; drawParent(root, st); };
    if (cached && cached.student) { s = apply(cached); show(s); root.insertAdjacentHTML('afterbegin', '<div class="p-sync" id="psync">⏳ يتم تحديث البيانات…</div>'); }
    try {
      const r = await api('parent', { t: tokenP });
      if (!r.ok) { try { localStorage.removeItem(CK); } catch (e) {} root.innerHTML = `<div class="splash"><div style="font-size:57.5px">⚠️</div><div>${esc(r.error)}</div></div>`; return; }
      const txt = JSON.stringify(r);
      if (!cached || JSON.stringify(cached) !== txt) { const y = window.scrollY; s = apply(r); show(s); window.scrollTo(0, y); }
      else { const ps = $('#psync'); if (ps) ps.remove(); }
      try { localStorage.setItem(CK, txt); } catch (e) {}
      return;
    } catch (e) {
      if (cached && cached.student) { const ps = $('#psync'); if (ps) ps.textContent = '📡 بدون اتصال — آخر بيانات محفوظة'; return; }
      root.innerHTML = '<div class="splash"><div style="font-size:57.5px">📡</div><div>تعذر الاتصال، تحقق من الإنترنت وأعد المحاولة</div><button class="btn" onclick="location.reload()">إعادة المحاولة</button></div>'; return;
    }
  } else {
    s = T('students').find(x => x.parentToken === tokenP);
    if (!s) { root.innerHTML = '<div class="splash"><div style="font-size:57.5px">🔒</div><div>الرابط غير صحيح — أو أن التطبيق غير مربوط بالخادم بعد</div></div>'; return; }
  }
  document.title = 'متابعة الطالب: ' + s.name;
  drawParent(root, s);
}

function drawParent(root, s) {
  const st = S.settings; const f = features(); const c = classOf(s); const t = teacherOf(c);
  const subj = classSubjects(c);
  const [from, to] = periodRange(PV.k, todayISO(), PV.f, PV.t);
  const o = statsOf(s.id, from, to); const all = recsOf(s.id); const cumul = allRecsOf(s.id);
  const rk = c && st.parentShowRank !== false ? rankClass(c.id, from, to).find(x => x.s.id === s.id) : null;
  const lbl = PV.k === 'custom' ? (from === to ? 'يوم ' + fmtDate(from) : 'من ' + fmtDate(from, false) + ' إلى ' + fmtDate(to, false)) : { day: 'اليوم', week: 'هذا الأسبوع', month: 'هذا الشهر', custom: 'الفترة المحددة', all: 'منذ البداية' }[PV.k];
  const V = PVIEW ? PVIEW.v : ''; const full = !PVIEW; const per = V === 'period';
  const today = getRec(s.id, todayISO());
  const memo = memorizedSet(cumul); const prog = surahProgress(memo); const memPages = pagesOfSet(memo);
  const lastNoor = cumul.filter(r => r.noor && r.noor.lesson).pop();
  const zadAll = all.flatMap(r => r.zad || []);
  const pays = T('payments').filter(p => p.studentId === s.id).sort((a, b) => a.date < b.date ? 1 : -1);
  const fee = feeOf(s), paid = paidOf(s);
  const calMonth = PV.k === 'custom' || PV.k === 'all' ? todayISO() : (to || todayISO());
  const [m1, m2] = monthRange(calMonth);
  const recMap = {}; all.forEach(r => recMap[r.date] = r);
  let cal = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(d => `<div class="h" style="font-size:12px">${d}</div>`).join('');
  for (let i = 0; i < parseISO(m1).getDay(); i++) cal += '<div class="d x"></div>';
  for (let d = m1; d <= m2; d = addDays(d, 1)) { const r = recMap[d]; cal += `<div class="d ${r && r.att ? r.att : ''}" title="${r && r.att ? ATT[r.att][0] : ''}">${parseISO(d).getDate()}</div>`; }
  const timeline = o.recs.slice().reverse();
  root.innerHTML = `<div class="parent">
    <div class="p-hero">${fsBtn().replace('class="fs-btn"', 'class="fs-btn p-fs"')}<div class="logos"><img src="${logoR()}"><img src="${logoL()}"></div>
      <h1>${esc(s.name)}</h1><div class="sub">🏫 ${esc(c ? c.name : '')}${t ? ' · 👨‍🏫 الأستاذ ' + esc(t.name) : ''} · ${esc(st.programName)}</div></div>
    <div class="p-body">
      ${typeof parentInteractiveHTML === 'function' && (full || V === 'exam') ? parentInteractiveHTML(s) : ''}
      ${full || V === 'daily' || V === 'period' || V === 'absent' ? '' : `<div class="card" style="text-align:center;padding:10px"><b style="color:var(--teal);font-size:18.5px">${V === 'exam' ? '📝 نتيجة الاختبار' : V === 'fee' ? '💰 بيان الرسوم' : V === 'absent' ? '📅 الحضور والغياب' : '📅 تقرير ' + lbl}</b></div>`}<div class="card no-print" style="padding:8px;${full || V === 'daily' || V === 'period' || V === 'absent' ? '' : 'display:none'}"><div class="tabs p-tabs" style="margin:0;justify-content:center">${[['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['all', 'الكل'], ['custom', 'من–إلى']].map(([k, tt]) => `<button data-k="${k}" class="${PV.k === k ? 'on' : ''}">${tt}</button>`).join('')}</div>
        ${PV.k === 'custom' ? `<div class="row" style="justify-content:center;margin-top:8px"><input type="date" class="inp" id="pf" value="${from}" style="width:auto"> إلى <input type="date" class="inp" id="pt" value="${to}" style="width:auto"></div>` : ''}</div>
      <div class="grid g3" style="${full || per || (V === 'daily' && from !== to) ? '' : 'display:none'}">
        ${f.quran && subj.includes('quran') && (full || PF('hifz') || PF('review')) ? `<div class="stat"><span class="i">📖</span><div class="n">${num(o.hifz)}</div><div class="l">وجه حفظ ${PVIEW ? 'في هذه الفترة' : lbl}</div></div><div class="stat"><span class="i">🔁</span><div class="n">${num(o.reviewAll)}</div><div class="l">وجه مراجعة ${PVIEW ? 'في هذه الفترة' : lbl}${o.far ? ` <small>(بعيدة ${num(o.far)})</small>` : ''}</div></div>` : ''}
        ${full || PF('att') ? `<div class="stat"><span class="i">📅</span><div class="n">${o.days ? o.attPct + '%' : '—'}</div><div class="l">الحضور (${o.p + o.l}/${o.days})${o.a ? ` · <b style="color:var(--red)">غياب ${o.a}</b>` : ''}</div></div>` : ''}
        ${rk && (full || PF('rank')) ? `<div class="stat"><span class="i">🏆</span><div class="n">${rk.rank}<small style="font-size:16px;color:var(--muted)"> / ${studentsOfClass(c.id).length}</small></div><div class="l">الترتيب في الفصل</div></div>` : ''}
        ${full || PF('level') ? `<div class="stat"><span class="i">🎖️</span><div class="n" style="font-size:23px">${levelOf(o)}</div><div class="l">المستوى العام</div></div>` : ''}
        ${full ? `<div class="stat"><span class="i">⭐</span><div class="n">${o.points}</div><div class="l">النقاط</div></div>` : ''}
      </div>
      ${f.quran && subj.includes('quran') && (full || (per && PF('surahs'))) ? `<div class="card" style="margin-top:14px"><h3>📖 خريطة الحفظ</h3>
        <div class="row" style="margin-bottom:10px"><div style="flex:1"><div class="small muted">المحفوظ من المصحف: <b style="color:var(--teal)">${num(memPages, 1)} وجه</b> من 604 (${num(memPages / 604 * 100, 1)}%)</div><div class="prog" style="margin-top:4px"><i style="width:${Math.max(1, memPages / 604 * 100)}%"></i></div></div></div>
        <div class="small muted" style="margin-bottom:6px">جزء عمّ:</div>
        <div class="surah-map">${Array.from({ length: 37 }, (_, i) => 114 - i).map(n => { const p = prog[n - 1]; return `<div class="${p >= 1 ? 'done' : p > 0 ? 'part' : ''}">${Q.names[n - 1]}${p > 0 && p < 1 ? `<i style="width:${p * 100}%"></i>` : ''}</div>`; }).join('')}</div>
        ${prog.slice(0, 77).some(p => p > 0) ? `<div class="small" style="margin-top:8px"><b>سور أخرى:</b> ${prog.slice(0, 77).map((p, i) => p > 0 ? Q.names[i] + (p < 1 ? ' (' + Math.round(p * 100) + '%)' : ' ✓') : '').filter(Boolean).join('، ')}</div>` : ''}</div>` : ''}
      ${full || (per && PF('cur')) ? subj.filter(isCur).map(cid => curParentCard(s, cid)).join('') : ''}
      ${f.noor && subj.includes('noor') && (full || (per && PF('noor'))) ? `<div class="card"><h3>🔤 القاعدة النورانية</h3>${lastNoor ? `<div style="margin-bottom:8px">وصل إلى: <b>${esc(NOORANIA[lastNoor.noor.lesson - 1].title)}</b>${lastNoor.noor.to ? ` — البند «<span style="font-family:var(--quran);font-size:23px">${esc(NOORANIA[lastNoor.noor.lesson - 1].items[Math.max(lastNoor.noor.from, lastNoor.noor.to) - 1] || '')}</span>»` : ''}</div>` : '<div class="muted small">لم يبدأ بعد</div>'}
        <div class="noor-path">${NOORANIA.map((l, i) => `<span class="${lastNoor ? (i + 1 < lastNoor.noor.lesson ? 'done' : i + 1 === lastNoor.noor.lesson ? 'cur' : '') : ''}" title="${esc(l.title)}">${i + 1}</span>`).join('')}</div></div>` : ''}
      ${f.zad && subj.includes('zad') && (full || (per && PF('zad'))) ? `<div class="card"><h3>🌸 زاد الطفل المسلم</h3><div class="badges">${zadCurriculum().map(z => { const got = [...new Set(zadAll.filter(x => x.cat === z.id).map(x => x.item))]; return `<div class="badge-it" style="border-color:${got.length ? z.color : ''}"><span class="e">${z.icon}</span><b>${esc(z.name)}</b><div>${got.length} / ${z.items.length}</div></div>`; }).join('')}</div>
        ${zadAll.length ? `<div class="small" style="margin-top:10px;line-height:2">${zadCurriculum().map(z => { const got = [...new Set(zadAll.filter(x => x.cat === z.id).map(x => x.item))]; return got.length ? `<b>${z.icon} ${esc(z.name)}:</b> ${got.map(esc).join('، ')}` : ''; }).filter(Boolean).join('<br>')}</div>` : ''}</div>` : ''}
      ${S.settings.parentShowExams !== false && (full || V === 'exam' || (per && PF('exams'))) ? parentExamsCard(s, V === 'exam' ? PVIEW.x : '', full || V === 'exam' ? '' : from, full || V === 'exam' ? '' : to) : ''}
      ${full || V === 'absent' || (per && PF('att')) ? `<div class="card"><h3>📅 الحضور — ${MONTHS[parseISO(m1).getMonth()]}</h3><div class="cal">${cal}</div><div class="row small" style="margin-top:8px"><span class="chip green">حاضر</span><span class="chip red">غائب</span><span class="chip gold">متأخر</span><span class="chip blue">مستأذن</span></div></div>` : ''}
      ${full || V === 'daily' || per ? `<div class="card"><h3>🗒️ ${V === 'daily' ? 'ما تم تسجيله' : 'السجل اليومي — ' + lbl}</h3><div class="timeline">${timeline.length ? timeline.map(r => `<div class="ti"><div class="dt">${fmtDate(r.date)} <span class="small muted">${hijri(r.date)}</span></div>${parentDay(r, subj)}</div>`).join('') : '<div class="empty small">لا توجد تسجيلات في هذه الفترة</div>'}</div></div>` : ''}
      ${f.fees && st.parentShowFees !== false && (full || V === 'fee' || (per && PF('fees'))) && (fee > 0 || (st.parentShowDisc && (s.feeExempt || discountsOf(s).total))) ? `<div class="card"><h3>💰 الرسوم</h3>${s.feeExempt && st.parentShowDisc ? '<div class="chip gray" style="font-size:16px;padding:8px 14px">🎓 الطالب معفى من الرسوم</div>' : ''}${st.parentShowDisc && discountsOf(s).total && !s.feeExempt ? `<div class="small" style="margin-bottom:8px">الرسوم الأساسية ${num(discountsOf(s).base)} ${st.currency}${discountsOf(s).sib ? ' — خصم الأخوة ' + num(discountsOf(s).sib) : ''}${discountsOf(s).spec ? ' — خصم خاص ' + num(discountsOf(s).spec) : ''}</div>` : ''}${s.feeExempt ? '' : kpis([[num(fee), st.parentShowDisc && discountsOf(s).total ? 'المستحق بعد الخصم' : 'الرسوم المقررة'], [num(paid), 'المسدد'], [num(Math.max(0, fee - paid)), 'المتبقي']])}${pays.length ? `<table class="tbl"><tr><th>التاريخ</th><th>المبلغ</th><th>البيان</th><th>الإيصال</th></tr>${pays.map(p => `<tr><td>${fmtDate(p.date, false)}</td><td><b>${num(p.amount)}</b> ${st.currency}</td><td class="small">${esc(p.note || p.method || '')}</td><td>${p.receiptUrl ? `<a class="btn sm light" target="_blank" href="${esc(p.receiptUrl)}">📎 عرض</a>` : p.receiptId ? '✅' : '—'}</td></tr>`).join('')}</table>` : ''}${S.server && st.receiptOn !== false && !s.feeExempt ? `${parentReceiptsList(T('receipts'))}<button class="btn block no-print" id="prcp" style="margin-top:10px">📤 رفع إيصال سداد</button>${bankBoxHTML()}` : ''}</div>` : ''}
      <div class="row no-print" style="justify-content:center;margin-top:10px"><button class="btn" id="pprint">🖨️ ${full ? 'طباعة تقرير ' + lbl : 'طباعة'}</button><button class="btn light" onclick="updateDialog()">🔄 تحديث</button>${t && t.phone ? `<a class="btn wa" target="_blank" href="${waLink(t.phone, 'السلام عليكم أستاذ ' + t.name + '، معك ولي أمر الطالب ' + s.name)}">💬 تواصل مع المعلم</a>` : st.phone ? `<a class="btn wa" target="_blank" href="${waLink(st.phone, 'السلام عليكم، معكم ولي أمر الطالب ' + s.name)}">💬 تواصل مع المجمع</a>` : ''}</div>
      <div id="pprint-area" style="display:none"></div>
      <div class="small muted" style="text-align:center;margin-top:20px">${esc(st.orgName)} — ${esc(st.branchName)} · ${esc(st.complexName)}</div>
    </div></div>`;
  $$('[data-k]', root).forEach(b => b.onclick = () => { PV.k = b.dataset.k; drawParent(root, s); });
  const pf = $('#pf', root); if (pf) { pf.onchange = e => { PV.f = e.target.value; PV.t = $('#pt').value; drawParent(root, s); }; $('#pt').onchange = e => { PV.t = e.target.value; PV.f = $('#pf').value; drawParent(root, s); }; }
  const prc = $('#prcp'); if (prc) prc.onclick = () => parentReceiptDialog(s);
  $('#pprint').onclick = () => { if (!full) return window.print(); const a = $('#pprint-area'); a.innerHTML = `<div class="report">${studentReport(s, from, to, lbl + (from ? ' — من ' + fmtDate(from, false) + ' إلى ' + fmtDate(to, false) : ''), { quran: subj.includes('quran'), noor: subj.includes('noor'), zad: subj.includes('zad'), att: 1, notes: 1, fees: 0 })}</div>`; a.id = 'pp'; printEl('#pp'); a.id = 'pprint-area'; };
}
function parentDay(r, subj) {
  const gc = g => PF('grade') ? gradeChip(g) : '';
  const note = r.note && PF('note') ? `<div style="background:#fffbea;border-radius:10px;padding:6px 10px;margin-top:4px">📝 <b>ملاحظة المعلم:</b> ${esc(r.note)}</div>` : '';
  const tns = PF('note') ? Object.entries(r.tnotes || {}).filter(([, t]) => t).map(([k, t]) => `<div style="background:#fffbea;border-radius:10px;padding:6px 10px;margin-top:4px">📝 <b>ملاحظة المعلم على ${esc(SEC_LBL[k] ? SEC_LBL[k].replace(/^\S+\s/, '') : k.startsWith('cur:') ? ((curById(k.slice(4)) || {}).name || '') : k)}:</b> ${esc(t)}</div>`).join('') : '';
  const absN = r.absNote && PF('note') ? `<div style="background:#eef6ff;border-radius:10px;padding:8px 10px;margin-top:4px;white-space:pre-line">📚 <b>ما فات ابنكم اليوم (للمراجعة في المنزل):</b>\n${esc(r.absNote)}</div>` : '';
  if (r.att === 'a') return '<div class="ln"><span class="chip red">غائب</span></div>' + (note || absN ? `<div class="ln">${absN}${note}${typeof tns === 'string' ? tns : ''}</div>` : '');
  if (r.att === 'e') return '<div class="ln"><span class="chip blue">مستأذن</span></div>' + (absN ? `<div class="ln">${absN}</div>` : '');
  /* أخطاء كل مادة تظهر تحتها مباشرة */
  const ERR = recErrs(r);
  const errsOf = (sub, rng, pred) => {
    if (!PF('errors')) return '';
    const es = ERR.filter(e => e.sub === sub && (!pred || pred(e)));
    if (!es.length) return '';
    let h = `<div class="sub-errs"><div class="small" style="font-weight:700;color:#b4232f">✏️ الأخطاء والتصويب</div>${es.map(e => `<div class="small">${errLine(e)}</div>`).join('')}`;
    if (rng && es.some(e => e.word && e.s)) { const box = segAyahBoxes(rng, es.filter(e => e.word && e.s)); if (box) h += box.split('class="ayah-box"').join('class="ayah-box" style="font-size:23px;max-height:180px;margin-top:4px"'); }
    return h + '</div>';
  };
  const usedM = new Set(); const mp = sub => { usedM.add(sub); return PF('media') && S.settings.parentShowMedia !== false ? mediaPlayers(r.media, sub) : ''; };
  const L = [];
  if (r.att === 'l' && PF('att')) L.push('<span class="chip gold">متأخر</span>');
  [['hifz', '📖', 'الحفظ'], ['review', '🔁', 'المراجعة'], ['far', '🕰️', 'المراجعة البعيدة']].forEach(([k, ic, nm]) => {
    if (PF(k) && hasSeg(r[k])) L.push(`${ic} <b>${nm}:</b> ${segText(r[k])} <span class="muted">(${num(r[k].pages)} وجه)</span> ${gc(r[k].grade)}${errsOf(k, r[k])}${mp(k)}`);
  });
  if (mp('')) L.push(mp(''));
  if (PF('noor') && r.noor && r.noor.lesson) L.push(`🔤 <b>النورانية:</b> ${noorSegs(r.noor).map(g => { const N = NOORANIA[g.lesson - 1]; return esc(N.title) + (g.lf ? ` <span class="muted">(${g.lt && g.lt !== g.lf ? 'السطر ' + g.lf + '–' + g.lt : 'السطر ' + g.lf})</span>` + (typeof noorLinesPreview === 'function' ? noorLinesPreview(g.lesson, g.lf, g.lt) : '') : g.from ? ` <span class="muted">(من «${esc(N.items[g.from - 1] || '')}» إلى «${esc(N.items[g.to - 1] || '')}»)</span>` : ''); }).join('<br>')} ${gc(r.noor.grade)}${errsOf('noor')}${mp('noor')}`);
  if (PF('noor') && r.noorRev) L.push(`🔁 <b>مراجعة النورانية:</b> ${esc(noorRevText(r.noorRev))} ${gc(r.noorRev.grade)}`);
  if (PF('cur')) Object.keys(r.cur || {}).forEach(cid => { const c = curById(cid); const x = r.cur[cid]; if (!c || !x || !x.lesson) return; const Ls = c.lessons[x.lesson - 1] || { items: [] }; L.push(`${c.icon} <b>${esc(c.name)}:</b> ${curSegs(x).map(g => esc((c.lessons[g.lesson - 1] || {}).t || '')).join(' + ')} ${gc(x.grade)}${(x.items || []).length ? `<div class="small" style="color:#2c7a28">✔️ أتقن: ${x.items.map(i => esc(Ls.items[i])).join('، ')}</div>` : ''}${errsOf(cid)}${mp(cid)}`); });
  if (PF('cur')) Object.keys(r.curRev || {}).forEach(cid => { const c = curById(cid); if (c) L.push(`🔁 <b>مراجعة ${esc(c.name)}:</b> ${esc(curRevText(cid, r.curRev[cid]))} ${gc(r.curRev[cid].grade)}`); });
  if (PF('zad')) (r.zad || []).forEach((z, i, arr) => { const c = zadCurriculum().find(c => c.id === z.cat) || {}; L.push(`${c.icon || '🌸'} <b>${esc(c.name || '')}:</b> ${esc(z.item)} ${gc(z.grade)}${errsOf('zad', null, e => e.word === z.item || (i === arr.length - 1 && !arr.some(q => q.item === e.word)))}${i === arr.length - 1 ? mp('zad') : ''}`); });
  if (PF('zad') && r.zadRev) L.push(`🔁 <b>مراجعة زاد الطفل:</b> ${esc(zadRevText(r.zadRev))} ${gc(r.zadRev.grade)}`);
  if (PF('behavior') && r.behavior) L.push('⭐ <b>السلوك:</b> ' + stars(r.behavior));
  const restM = (r.media || []).filter(x => x.share && !usedM.has(x.sub || '')); if (restM.length && PF('media') && S.settings.parentShowMedia !== false) L.push(mediaPlayers(restM));
  if (note) L.push(note);
  return L.map(x => `<div class="ln">${x}</div>`).join('') || '<div class="ln"><span class="chip green">حاضر</span></div>';
}

/* ——— نموذج التسجيل لأولياء الأمور ——— */
async function viewRegForm(root) {
  root.innerHTML = '<div class="splash"><img src="assets/logo-ibntaymiyah.jpg"><div>جاري التحميل…</div></div>';
  let st = S.settings;
  if (S.server) { try { const r = await api('regInfo'); if (r.ok) { S.data.settings = [Object.assign({ id: 'main' }, r.settings)]; st = S.settings; } } catch (e) {} }
  document.title = 'تسجيل طالب — ' + st.complexName;
  if (st.regClosed) { root.innerHTML = `<div class="splash"><img src="${logoL()}"><h2>التسجيل مغلق حالياً</h2><div>${esc(st.complexName)}</div></div>`; return; }
  root.innerHTML = `<div class="reg-wrap"><div class="p-hero" style="padding-bottom:60px"><div class="logos"><img src="${logoR()}"><img src="${logoL()}"></div><h1>📝 تسجيل طالب جديد</h1><div class="sub">${esc(st.programName)} — ${esc(st.complexName)}</div></div>
    <div class="reg-card"><p style="margin-top:0;color:var(--teal)">${esc(st.regNote || '')}</p><form id="rf" novalidate><p class="small" style="margin:0 0 10px;color:var(--red)">جميع الخانات مطلوبة *</p>${STU_FIELDS.map(f => fieldHTML([f[0], f[1], f[2], 1], '')).join('')}
      <div class="field" id="agebox" style="display:none"><label>العمر بالتاريخ الميلادي</label><div class="chip gold" id="age"></div></div>
      <button class="btn block gold" style="font-size:19.5px;padding:14px" type="submit">✔️ إرسال التسجيل</button></form></div></div>`;
  $('#f_birthDate').onchange = e => { const a = ageFrom(e.target.value); $('#agebox').style.display = a !== '' ? '' : 'none'; $('#age').textContent = a + ' سنوات'; };
  $('#rf').addEventListener('input', e => e.target.classList.remove('bad')); $('#rf').addEventListener('change', e => e.target.classList.remove('bad'));
  $('#rf').onsubmit = async e => {
    e.preventDefault(); const o = readForm($('#rf'));
    $$('#rf .inp').forEach(i => i.classList.remove('bad'));
    const miss = STU_FIELDS.filter(f => !String(o[f[0]] || '').trim());
    if (miss.length) { const el = $('#f_' + miss[0][0]); miss.forEach(f => { const x = $('#f_' + f[0]); if (x) x.classList.add('bad'); }); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => el.focus(), 300); return toast('⚠️ أكمل: ' + miss[0][1] + (miss.length > 1 ? ` (و${miss.length - 1} خانات أخرى)` : ''), 3500); }
    if (!o.name || o.name.split(/\s+/).length < 3) return toast('اكتب اسم الطالب رباعياً');
    if (normPhone(o.guardianPhone).length < 11) return toast('اكتب رقم جوال ولي الأمر بشكل صحيح');
    if (normPhone(o.phone2).length < 11) { $('#f_phone2').classList.add('bad'); return toast('اكتب رقم الجوال الآخر بشكل صحيح'); }
    o.guardianPhone = normPhone(o.guardianPhone); if (o.phone2) o.phone2 = normPhone(o.phone2);
    o.age = ageFrom(o.birthDate);
    const b = $('#rf button[type=submit]'); b.disabled = true; b.textContent = '⏳ جاري الإرسال…';
    try {
      if (S.server) { const r = await api('register', { student: o }); if (!r.ok) throw new Error(r.error); }
      else save('students', Object.assign(o, { id: uid('s'), status: 'pending', source: 'form', parentToken: token20(), createdAt: Date.now(), direction: st.directionDefault }));
      root.innerHTML = `<div class="reg-wrap"><div class="p-hero" style="padding-bottom:60px"><div class="logos"><img src="${logoR()}"><img src="${logoL()}"></div></div><div class="reg-card" style="text-align:center"><div style="font-size:80.5px">✅</div><h2 style="color:var(--teal)">تم التسجيل بنجاح</h2><p>جزاكم الله خيراً، تم استلام بيانات الطالب <b>${esc(o.name)}</b>.<br>سيتم التواصل معكم وإرسال رابط متابعة ابنكم بعد تفعيل التسجيل.</p><button class="btn light" onclick="location.reload()">تسجيل طالب آخر</button></div></div>`;
    } catch (er) { toast('⚠️ ' + er.message); b.disabled = false; b.textContent = '✔️ إرسال التسجيل'; }
  };
}
