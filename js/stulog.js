/* ===================== 📒 سجل الطالب =====================
   كل ما سُجّل للطالب في يوم أو أسبوع أو شهر أو مدة من … إلى …:
   الحضور، الحفظ والمراجعة، النورانية بسطورها، المناهج، زاد الطفل، الملاحظات، والأخطاء مع تصويبها.
   يستطيع المعلم تعديل أي يوم وتصويب الأخطاء أو إلغاء تصويبها مباشرة. */
const SLOG = { p: 'week', ref: '', from: '', to: '' };

function studentLog(s, o = {}) {
  if (!s) return;
  const ro = typeof viewingArchive === 'function' && viewingArchive();
  if (!SLOG.ref) SLOG.ref = o.date || todayISO();
  const subj = classSubjects(classOf(s));
  const m = modal({ title: '📒 سجل الطالب — ' + esc(s.name), wide: true, body: `
    <div class="slog-ctl">
      <div class="tabs" style="margin:0">${[['day', 'يوم'], ['week', 'أسبوع'], ['month', 'شهر'], ['custom', 'من … إلى'], ['all', 'الكل']].map(([k, t]) => `<button type="button" data-sp="${k}">${t}</button>`).join('')}</div>
      <div class="row slog-dates" style="gap:6px;align-items:center"></div>
    </div>
    <div id="slog-kpi"></div>
    <div class="row" style="gap:6px;margin:8px 0;flex-wrap:wrap">
      ${ro || o.fromEditor ? '' : '<button type="button" class="btn sm" data-new>➕ تسجيل اليوم</button>'}
      <span style="flex:1"></span>
      ${can('export') ? '<button type="button" class="btn sm light" data-exp>📤 تصدير / طباعة</button>' : ''}
    </div>
    <div id="slog-list"></div>` });
  const recsIn = (f, t) => T('records').filter(r => r.studentId === s.id && (!f || r.date >= f) && (!t || r.date <= t)).sort((a, b) => a.date < b.date ? 1 : -1);
  const dayCard = r => {
    const lines = dailySummaryText(r).split('\n').filter(x => x && !/^✏️ أخطاء تحتاج مراجعة/.test(x));
    const errs = r.errors || [];
    const lock = o.fromEditor && o.date === r.date;
    const att = r.att === 'a' ? '<span class="chip red">غائب</span>' : r.att === 'e' ? '<span class="chip blue">مستأذن</span>' : r.att === 'l' ? '<span class="chip gold">متأخر</span>' : '<span class="chip green">حاضر</span>';
    return `<div class="slog-day" data-rid="${r.id}">
      <div class="slog-h"><div><b>${fmtDate(r.date)}</b> <span class="small muted">${hijri(r.date)}</span> ${att}${r.by ? ` <span class="small muted">· ${esc(r.by)}</span>` : ''}</div>
        <span>${cmtBtn('rec:' + r.id, { classId: r.classId || s.classId, to: ((teacherOf(classOf(s)) || {}).id) || '', label: s.name + ' — ' + fmtDate(r.date, false) })}</span>${ro ? '' : `<button type="button" class="btn sm ghost no-exp" data-edit="${r.date}">✏️ ${lock ? 'رجوع للتسجيل' : 'تعديل'}</button>`}</div>
      ${lines.length ? `<ul class="slog-lines">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : r.att === 'a' ? '' : '<div class="small muted">لا تفاصيل مسجلة</div>'}
      ${errs.length ? `<div class="slog-errs"><div class="small"><b style="color:#b4232f">✏️ الأخطاء والتصويب</b> <span class="muted">(${errs.filter(e => e.fixed).length} صُوِّب من ${errs.length})</span></div>
        ${errs.map((e, i) => `<div class="slog-e ${e.fixed ? 'fixed' : ''}"><span style="flex:1">${errLine(e, true)}</span>${ro || lock ? '' : `<button type="button" class="btn sm ${e.fixed ? 'ghost' : 'light'} no-exp" data-fix="${i}" data-frid="${esc(r.id)}">${e.fixed ? '↩️ إلغاء التصويب' : '✅ صُوِّب'}</button>`}</div>`).join('')}
        ${lock ? '<div class="small muted no-exp">صوِّب أخطاء هذا اليوم من صفحة التسجيل المفتوحة.</div>' : ''}</div>` : ''}
    </div>`;
  };
  const draw = () => {
    const [f, t] = periodRange(SLOG.p, SLOG.ref, SLOG.from, SLOG.to);
    $$('[data-sp]', m.el).forEach(b => b.classList.toggle('on', b.dataset.sp === SLOG.p));
    $('.slog-dates', m.el).innerHTML = SLOG.p === 'all' ? '<span class="small muted">منذ البداية</span>'
      : SLOG.p === 'custom' ? `<label class="small">من <input type="date" class="inp" id="sl-f" value="${f}" style="width:auto"></label><label class="small">إلى <input type="date" class="inp" id="sl-t" value="${t}" style="width:auto"></label>`
      : `<button type="button" class="btn sm ghost" data-mv="-1" title="السابق">▶</button><input type="date" class="inp" id="sl-ref" value="${SLOG.ref}" style="width:auto"><button type="button" class="btn sm ghost" data-mv="1" title="التالي">◀</button><span class="small muted">${f === t ? hijri(f) : fmtDate(f, false) + ' — ' + fmtDate(t, false)}</span>`;
    const rs = recsIn(f, t);
    const pres = rs.filter(r => r.att !== 'a' && r.att !== 'e').length, abs = rs.filter(r => r.att === 'a').length;
    const pages = rs.reduce((n, r) => n + (hasSeg(r.hifz) ? +r.hifz.pages || 0 : 0), 0);
    const E = rs.flatMap(r => r.errors || []);
    $('#slog-kpi', m.el).innerHTML = kpis([[rs.length, 'يوم مسجّل'], [pres, 'حضور'], [abs, 'غياب'], ...(subj.includes('quran') ? [[num(Math.round(pages * 100) / 100), 'وجه حفظ']] : []), [E.length - E.filter(e => e.fixed).length + ' / ' + E.length, 'أخطاء لم تُصوَّب']]);
    $('#slog-list', m.el).innerHTML = rs.length ? rs.map(dayCard).join('') : '<div class="empty"><span class="e">📭</span>لا يوجد تسجيل للطالب في هذه الفترة</div>';
    const sf = $('#sl-f', m.el); if (sf) { sf.onchange = e => { SLOG.from = e.target.value; draw(); }; $('#sl-t', m.el).onchange = e => { SLOG.to = e.target.value; draw(); }; }
    const sr = $('#sl-ref', m.el); if (sr) sr.onchange = e => { SLOG.ref = e.target.value || todayISO(); draw(); };
  };
  const openDay = date => {
    if (o.fromEditor) { m.close(); if (date === o.date) return; o.closeEditor && o.closeEditor(); let n = 0; const iv = setInterval(() => { if (!$('#modal-root #eb')) { clearInterval(iv); recordEditor(s, date); } else if (++n > 600) clearInterval(iv); }, 100); return; }
    recordEditor(s, date);
    // بعد إغلاق صفحة التسجيل يتحدّث السجل
    let n = 0; const iv = setInterval(() => { if (!document.body.classList.contains('rec-open') && !$('#modal-root #eb')) { clearInterval(iv); if (document.body.contains(m.el)) draw(); } else if (++n > 6000) clearInterval(iv); }, 300);
  };
  m.el.addEventListener('click', e => {
    const sp = e.target.closest('[data-sp]'); if (sp) { SLOG.p = sp.dataset.sp; if (SLOG.p === 'custom' && !SLOG.from) { const [a, b] = periodRange('month', SLOG.ref); SLOG.from = a; SLOG.to = b; } return draw(); }
    const mv = e.target.closest('[data-mv]'); if (mv) { const k = +mv.dataset.mv; const d = parseISO(SLOG.ref); if (SLOG.p === 'day') d.setDate(d.getDate() + k); else if (SLOG.p === 'week') d.setDate(d.getDate() + 7 * k); else d.setMonth(d.getMonth() + k); SLOG.ref = toISO(d); return draw(); }
    const ed = e.target.closest('[data-edit]'); if (ed) return openDay(ed.dataset.edit);
    if (e.target.closest('[data-new]')) return openDay(todayISO());
    const fx = e.target.closest('[data-fix]'); if (fx) { const i = fx.dataset.fix; const r = byId('records', fx.dataset.frid); if (!r || !r.errors || !r.errors[+i]) return; const er = r.errors[+i]; er.fixed = !er.fixed; if (er.fixed) er.fixedAt = todayISO(); else delete er.fixedAt; save('records', r); toast(er.fixed ? '✅ صُوِّب الخطأ' : '↩️ أُلغي التصويب'); return draw(); }
    if (e.target.closest('[data-exp]')) { const [f, t] = periodRange(SLOG.p, SLOG.ref, SLOG.from, SLOG.to); return exportMenu(() => { const box = document.createElement('div'); box.innerHTML = `<div class="report"><div class="rep-head"><h2>📒 سجل الطالب — ${esc(s.name)}</h2></div><div class="rep-meta"><b>${esc(s.name)}</b> · ${esc((classOf(s) || {}).name || '')} · ${SLOG.p === 'all' ? 'منذ البداية' : f === t ? fmtDate(f) : 'من ' + fmtDate(f, false) + ' إلى ' + fmtDate(t, false)}</div>${$('#slog-kpi', m.el).innerHTML}${$('#slog-list', m.el).innerHTML}</div>`; $$('.no-exp', box).forEach(x => x.remove()); return box; }, 'سجل الطالب — ' + s.name); }
  });
  draw();
  return m;
}
