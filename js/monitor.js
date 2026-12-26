/* ===================== 👁️ متابعة تسجيل المعلمين (للإدارة والمشرف) =====================
   كل ما يسجله المعلمون للطلاب في يوم أو أسبوع أو شهر أو مدة: ملخص لكل فصل ومعلم
   (من سُجّل ومن لم يُسجَّل، آخر تسجيل، الأخطاء والتصويب) ثم التسجيلات نفسها بالتفصيل. */
const MON = { p: 'day', ref: '', from: '', to: '', cls: '', q: '', show: 120 };

function viewMonitor(v) {
  if (!canAdmin()) { v.innerHTML = '<div class="card empty">🔒 للإدارة والمشرف فقط</div>'; return; }
  if (!MON.ref) MON.ref = todayISO();
  const classes = T('classes').filter(c => !c.archived).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
  const [f, t] = periodRange(MON.p, MON.ref, MON.from, MON.to);
  const inR = d => (!f || d >= f) && (!t || d <= t);
  const clsIds = MON.cls ? [MON.cls] : classes.map(c => c.id);
  const stuAll = clsIds.flatMap(cid => studentsOfClass(cid));
  const q = (MON.q || '').trim();
  const stuIds = new Set(stuAll.filter(s => !q || s.name.includes(q)).map(s => s.id));
  const recs = T('records').filter(r => stuIds.has(r.studentId) && inR(r.date)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.updatedAt || 0) - (a.updatedAt || 0));
  const days = [...new Set(recs.map(r => r.date))];
  const tm = ms => ms ? new Date(ms).toLocaleString('ar-SA-u-nu-latn', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'numeric' }) : '';
  // ملخص كل فصل
  const rows = clsIds.map(cid => { const c = byId('classes', cid); const st = studentsOfClass(cid).filter(s => stuIds.has(s.id)); const ids = new Set(st.map(s => s.id));
    const rr = recs.filter(r => ids.has(r.studentId)); const dd = [...new Set(rr.map(r => r.date))];
    const E = rr.flatMap(r => r.errors || []); const last = rr.reduce((m, r) => Math.max(m, r.updatedAt || 0), 0);
    const missing = MON.p === 'day' ? st.filter(s => !rr.some(r => r.studentId === s.id)) : [];
    const cover = st.length && dd.length ? Math.round(100 * rr.length / (st.length * dd.length)) : 0;
    return { c, st, rr, dd, E, last, missing, cover, by: [...new Set(rr.map(r => r.by).filter(Boolean))] }; }).filter(x => x.st.length);
  v.innerHTML = `<div class="page-head"><h2>👁️ متابعة تسجيل المعلمين</h2><span class="sp"></span>${can('export') ? '<button class="btn light" id="mon-exp">📤 تصدير / معاينة</button>' : ''}</div>
    <div class="card">
      <div class="tabs" style="margin-bottom:8px">${[['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر'], ['custom', 'من … إلى']].map(([k, tt]) => `<button data-mp="${k}" class="${MON.p === k ? 'on' : ''}">${tt}</button>`).join('')}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
        ${MON.p === 'custom' ? `<label class="small">من <input type="date" class="inp" id="mon-f" value="${f}" style="width:auto"></label><label class="small">إلى <input type="date" class="inp" id="mon-t" value="${t}" style="width:auto"></label>`
          : `<button class="btn sm ghost" data-mv="-1" title="السابق">▶</button><input type="date" class="inp" id="mon-ref" value="${MON.ref}" style="width:auto"><button class="btn sm ghost" data-mv="1" title="التالي">◀</button><span class="small muted">${f === t ? hijri(f) : fmtDate(f, false) + ' — ' + fmtDate(t, false)}</span>`}
        <select class="inp" id="mon-cls" style="width:auto"><option value="">كل الفصول</option>${classes.map(c => `<option value="${c.id}" ${MON.cls === c.id ? 'selected' : ''}>${esc(c.name)}${teacherOf(c) ? ' — ' + esc(teacherOf(c).name) : ''}</option>`).join('')}</select>
        <input class="inp" id="mon-q" placeholder="🔍 بحث باسم الطالب" value="${esc(MON.q)}" style="width:auto;min-width:170px">
      </div>
    </div>
    <div id="mon-out">
    ${kpis([[recs.length, 'تسجيل'], [new Set(recs.map(r => r.studentId)).size + ' / ' + stuIds.size, 'طالب سُجّل له'], [recs.filter(r => r.att === 'a').length, 'غياب'], [recs.flatMap(r => r.errors || []).length, 'خطأ مسجّل'], [recs.flatMap(r => r.errors || []).filter(e => e.fixed).length, 'صُوِّب']])}
    <h3 class="sec-t">🏫 ملخص الفصول والمعلمين</h3>
    <div style="overflow:auto"><table class="tbl mon-tbl"><thead><tr><th>الفصل</th><th>المعلم</th><th>الطلاب</th>${MON.p === 'day' ? '<th>سُجّل لهم</th><th>لم يُسجَّل لهم</th>' : '<th>أيام التسجيل</th><th>التسجيلات</th><th>نسبة التغطية</th>'}<th>الأخطاء (صُوِّب)</th><th>آخر تسجيل</th><th>سجّل بواسطة</th></tr></thead><tbody>
      ${rows.map(x => `<tr><td><b>${esc(x.c.name)}</b></td><td>${esc((teacherOf(x.c) || {}).name || '—')}</td><td>${x.st.length}</td>
        ${MON.p === 'day' ? `<td><b style="color:${x.rr.length === x.st.length ? '#1b7a4c' : x.rr.length ? '#b07d10' : '#c62828'}">${x.rr.length}</b></td><td>${x.missing.length ? x.missing.map(s => `<span class="chip red mon-stu" data-sid="${s.id}">${esc(s.name.split(' ').slice(0, 2).join(' '))}</span>`).join(' ') : '<span class="chip green">الكل ✔️</span>'}</td>`
          : `<td>${x.dd.length}</td><td>${x.rr.length}</td><td><b style="color:${x.cover >= 90 ? '#1b7a4c' : x.cover >= 60 ? '#b07d10' : '#c62828'}">${x.cover}%</b></td>`}
        <td>${x.E.length} <span class="muted">(${x.E.filter(e => e.fixed).length})</span></td><td class="small">${x.last ? tm(x.last) : '<span class="muted">—</span>'}</td><td class="small">${x.by.map(esc).join('، ') || '—'}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">لا يوجد فصول</td></tr>'}
    </tbody></table></div>
    <h3 class="sec-t">🗂️ التسجيلات بالتفصيل <span class="small muted">(${recs.length})</span></h3>
    ${recs.length ? days.map(d => { const dr = recs.filter(r => r.date === d); return `<div class="mon-day"><div class="mon-dh"><b>${fmtDate(d)}</b> <span class="small muted">${hijri(d)}</span> <span class="chip">${dr.length} تسجيل</span></div>
      ${dr.map(r => { const s = byId('students', r.studentId) || { name: '—' }; const c = classOf(s); const lines = dailySummaryText(r).split('\n').filter(x => x && !/^✏️ أخطاء تحتاج مراجعة/.test(x)); const errs = r.errors || [];
        return `<div class="slog-day mon-rec"><div class="slog-h"><div><b class="mon-stu" data-sid="${s.id}" style="cursor:pointer">${esc(s.name)}</b> <span class="small muted">· ${esc((c || {}).name || '')}</span>
          ${r.att === 'a' ? '<span class="chip red">غائب</span>' : r.att === 'e' ? '<span class="chip blue">مستأذن</span>' : r.att === 'l' ? '<span class="chip gold">متأخر</span>' : '<span class="chip green">حاضر</span>'}</div>
          <div class="small muted">✍️ ${esc(r.by || '—')}${r.updatedAt ? ' · ' + tm(r.updatedAt) : ''} ${cmtBtn('rec:' + r.id, { classId: r.classId || s.classId, to: ((teacherOf(c) || {}).id) || '', label: s.name + ' — ' + fmtDate(r.date, false) })}<button class="btn sm ghost no-exp" data-log="${s.id}" data-d="${r.date}" title="سجل الطالب">📒</button>${can('daily') ? `<button class="btn sm ghost no-exp" data-ed="${s.id}" data-d="${r.date}" title="تعديل">✏️</button>` : ''}</div></div>
          ${lines.length ? `<ul class="slog-lines">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
          ${errs.length ? `<div class="slog-errs">${errs.map(e => `<div class="slog-e ${e.fixed ? 'fixed' : ''}">${errLine(e, true)}</div>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`; }).slice(0, MON.show).join('')
      + (days.length > MON.show ? `<button class="btn light block no-exp" id="mon-more">عرض أيام أكثر</button>` : '')
      : '<div class="card empty"><span class="e">📭</span>لا يوجد تسجيل في هذه الفترة</div>'}
    </div>`;
  const go = () => render();
  v.onclick = e => {
    const mp = e.target.closest('[data-mp]'); if (mp) { MON.p = mp.dataset.mp; if (MON.p === 'custom' && !MON.from) { [MON.from, MON.to] = periodRange('week', MON.ref); } return go(); }
    const mv = e.target.closest('[data-mv]'); if (mv) { const k = +mv.dataset.mv; const d = parseISO(MON.ref); if (MON.p === 'day') d.setDate(d.getDate() + k); else if (MON.p === 'week') d.setDate(d.getDate() + 7 * k); else d.setMonth(d.getMonth() + k); MON.ref = toISO(d); return go(); }
    const lg = e.target.closest('[data-log]'); if (lg) return studentLog(byId('students', lg.dataset.log), { date: lg.dataset.d });
    const ed = e.target.closest('[data-ed]'); if (ed) return recordEditor(byId('students', ed.dataset.ed), ed.dataset.d);
    const ms = e.target.closest('.mon-stu'); if (ms) return studentLog(byId('students', ms.dataset.sid), { date: MON.p === 'day' ? MON.ref : undefined });
    if (e.target.id === 'mon-more') { MON.show += 120; return go(); }
    if (e.target.id === 'mon-exp') return exportMenu(() => { const box = document.createElement('div'); box.innerHTML = `<div class="report"><div class="rep-head"><h2>👁️ متابعة تسجيل المعلمين</h2></div><div class="rep-meta">${MON.cls ? esc((byId('classes', MON.cls) || {}).name || '') + ' · ' : 'كل الفصول · '}${f === t ? fmtDate(f) : 'من ' + fmtDate(f, false) + ' إلى ' + fmtDate(t, false)}</div>${$('#mon-out').innerHTML}</div>`; $$('.no-exp', box).forEach(x => x.remove()); return box; }, 'متابعة تسجيل المعلمين');
  };
  const ch = (id, fn) => { const el = $('#' + id); if (el) el.onchange = fn; };
  ch('mon-ref', e => { MON.ref = e.target.value || todayISO(); go(); });
  ch('mon-f', e => { MON.from = e.target.value; go(); }); ch('mon-t', e => { MON.to = e.target.value; go(); });
  ch('mon-cls', e => { MON.cls = e.target.value; go(); });
  const qi = $('#mon-q'); if (qi) { let tmr; qi.oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { MON.q = e.target.value; go(); setTimeout(() => { const x = $('#mon-q'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, 0); }, 450); }; }
}
