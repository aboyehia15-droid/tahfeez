/* ⏰ تذكير المعلم والإدارة: مادة في اختبار لم يُختبر فيها كل الطلاب (يظهر في التطبيق وإشعار الجهاز، ويرسل الخادم واتساب يومياً) */
function examMissingLocal() {
  const today = todayISO(), from = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
  const mine = canAdmin() ? null : new Set(myClasses().map(c => c.id));
  const has = v => v != null && v !== '';
  const graded = (r, sb) => { if (!r) return false; if (r.absent) return true; if (r.subj && has(r.subj[sb.id])) return true; const pq = (r.pq || {})[sb.id]; if (pq && !(pq.questions || []).length) return true;
    const ids = (sb.questions || []).map(q => q.id).concat(pq ? pq.questions.map(q => q.id) : []); return !!r.q && ids.some(id => has(r.q[id])); };
  const out = [];
  T('exams').filter(e => e.date && e.date <= today && e.date >= from && e.status !== 'prep' && !e.noRemind).forEach(ex => {
    const started = T('results').some(r => r.examId === ex.id);
    if (!started && !(ex.kind === 'term1' || ex.kind === 'term2')) return;
    (ex.classIds || []).filter(c => !mine || mine.has(c)).forEach(cid => {
      const cls = byId('classes', cid); if (!cls) return; const st = activeStudents().filter(s => s.classId === cid); if (!st.length) return;
      (ex.subjects || []).forEach(sb => { const miss = st.filter(s => !graded(getRes(ex.id, s.id), sb)); if (miss.length) out.push({ ex, cls, sb, miss, total: st.length }); });
    });
  });
  /* مادة من مواد الفصل لم يُنشأ لها اختبار أصلاً في اختبار الفصل الدراسي (الأول/الثاني) */
  const inWin = T('exams').filter(e => e.date && e.date >= from);
  ['term1', 'term2'].forEach(kind => {
    const L = inWin.filter(e => e.kind === kind); if (!L.some(e => e.date <= today && e.status !== 'prep')) return;
    T('classes').filter(c => !mine || mine.has(c.id)).forEach(cls => {
      const st = activeStudents().filter(s => s.classId === cls.id); if (!st.length) return;
      const covered = new Set(L.filter(e => (e.classIds || []).includes(cls.id)).flatMap(e => (e.subjects || []).map(sb => sb.book)));
      classSubjects(cls).filter(sj => !covered.has(sj)).forEach(sj => { const b = bookById(sj); if (!b) return; out.push({ none: true, ex: { id: '', title: EXAM_KINDS[kind] }, cls, sb: { name: b.name, icon: b.icon }, miss: st, total: st.length }); });
    });
  });
  return out;
}
/* أسماء المواد للخادم (لرسائل الواتساب) */
function examRemindSyncNames() { try { if (!canAdmin() || isLocal()) return; const n = {}; examBooks().forEach(b => n[b.id] = (b.icon ? b.icon + ' ' : '') + b.name); if (JSON.stringify(n) !== JSON.stringify(S.settings.subjNames || {})) saveSettings({ subjNames: n }); } catch (e) {} }
function examRemindHTML() {
  if (!S.me && !isLocal()) return ''; let M; try { M = examMissingLocal(); } catch (e) { return ''; } if (!M.length) return '';
  const adm = canAdmin(); const show = M.slice(0, 6);
  examRemindSys(M); setTimeout(examRemindSyncNames, 1500);
  return `<div class="card cmt-notice xrem" style="display:block;background:linear-gradient(90deg,#fdecee,#fff);border-color:#f3b9bf"><div class="row"><span style="font-size:28px">⏰</span><b style="flex:1">تذكير: ${adm ? 'اختبارات لم تكتمل' : 'لم يكتمل اختبار ' + (M.length === 1 ? 'مادة' : toAr(M.length) + ' مواد')}</b>${adm ? '<button class="btn sm light" id="xremwa" title="إرسال التذكير الآن واتساب للمعلمين والإدارة">📲 إرسال للمعلمين</button>' : ''}</div>
    ${show.map(m => m.none ? `<div class="row small" style="margin-top:6px;gap:6px;flex-wrap:wrap"><span style="flex:1;min-width:200px">لم يُنشأ اختبار مادة <b>${m.sb.icon || ''} ${esc(m.sb.name)}</b> في «${esc(m.ex.title)}» — ${esc(m.cls.name)} (${toAr(m.total)} طالباً)</span><a class="btn sm" href="#/exams">➕ إنشاء الاختبار</a></div>` : `<div class="row small" style="margin-top:6px;gap:6px;flex-wrap:wrap"><span style="flex:1;min-width:200px">لم يُختبر في مادة <b>${m.sb.icon || ''} ${esc(m.sb.name)}</b> — «${esc(m.ex.title)}»${adm || myClasses().length > 1 ? ' — ' + esc(m.cls.name) : ''}: <b style="color:#b4232f">${toAr(m.miss.length)}</b> من ${toAr(m.total)} طالباً<br><span class="muted">${esc(m.miss.slice(0, 5).map(s => s.name.split(' ').slice(0, 2).join(' ')).join('، '))}${m.miss.length > 5 ? '…' : ''}</span></span><a class="btn sm" href="#/exams/run/${m.ex.id}">🎯 اختبرهم الآن</a></div>`).join('')}${M.length > show.length ? `<div class="small muted" style="margin-top:4px">و${toAr(M.length - show.length)} غيرها…</div>` : ''}</div>`;
}
/* إشعار على الجهاز مرة واحدة في اليوم */
async function examRemindSys(M) {
  try { const k = 'tz_xrem_' + todayISO(); if (localStorage.getItem(k) || !('Notification' in window) || Notification.permission !== 'granted' || new Date().getHours() < 12) return; localStorage.setItem(k, '1');
    const reg = await navigator.serviceWorker.ready; reg.showNotification('⏰ اختبار لم يكتمل', { body: M.slice(0, 4).map(m => m.none ? `${m.sb.name} — ${m.cls.name}: لم يُنشأ له اختبار` : `${m.sb.name} — ${m.cls.name}: ${m.miss.length} لم يُختبروا`).join('\n'), tag: 'tz-xrem', icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', data: { url: location.href.split('#')[0] + '#/exams' } }); } catch (e) {}
}
/* إرسال التذكير للمعلمين: آلياً إن كان مزود الواتساب مُعدّاً، وإلا بفتح الواتساب لكل معلم برسالة جاهزة */
function examRemindMsgs() {
  const by = {}; examMissingLocal().forEach(m => { const tid = m.cls.teacherId || ''; (by[tid] = by[tid] || []).push(m); });
  return Object.entries(by).map(([tid, L]) => { const u = byId('users', tid) || {}; const body = '⏰ تذكير: اختبار لم يكتمل\nالأستاذ الفاضل/ ' + (u.name || '') + '\n\n' + L.map(m => m.none ? `• لم يُنشأ اختبار مادة ${m.sb.icon || ''} ${m.sb.name} في «${m.ex.title}» — ${m.cls.name}` : `• «${m.ex.title}» — ${m.sb.icon || ''} ${m.sb.name} — ${m.cls.name}: لم يُختبر ${m.miss.length} من ${m.total} طالباً (${m.miss.slice(0, 8).map(s => s.name.split(' ').slice(0, 2).join(' ')).join('، ')}${m.miss.length > 8 ? '…' : ''})`).join('\n') + '\n\nنرجو إكمال اختبار الطلاب ورصد درجاتهم.\nمنصة متابعة الحلقات'; return { u, tid, body, n: L.length }; });
}
function examRemindManual() {
  const M = examRemindMsgs(); if (!M.length) return toast('✅ لا يوجد ما يُرسل');
  const m = modal({ title: '📲 إرسال التذكير للمعلمين عبر الواتساب', body: `<div class="card" style="background:#eef8f1;padding:10px;margin-bottom:8px"><b>📲 الإرسال للجميع من جوالك</b><div class="small muted" style="margin:4px 0 8px">الواتساب لا يسمح بإرسال رسائل متعددة بضغطة واحدة، لذلك: اضغط الزر الأخضر ← يفتح الواتساب للمعلم الأول ← اضغط إرسال ← ارجع للتطبيق واضغط الزر مرة أخرى للمعلم التالي… حتى ينتهي الجميع.</div><div class="row" style="gap:6px;flex-wrap:wrap"><a class="btn" id="xwanext" target="_blank" href="#">▶️ إرسال للمعلم التالي</a><span id="xwaprog" class="chip"></span><button class="btn light" id="xwacopy">📋 نسخ رسالة واحدة للجميع (لمجموعة المعلمين)</button></div></div>${M.map((x, i) => `<div class="card" style="margin:6px 0;padding:8px 10px"><div class="row"><b style="flex:1">👤 ${esc(x.u.name || 'فصل بلا معلم')}</b><span class="small muted" dir="ltr">${esc(x.u.phone || '')}</span>${x.u.phone ? `<a class="btn sm" data-xwa="${i}" target="_blank" href="${waLink(x.u.phone, x.body)}">📲 إرسال</a>` : '<span class="chip red">لا يوجد جوال</span>'}</div><div class="small" style="white-space:pre-line;margin-top:4px;background:#f7faf9;border-radius:8px;padding:6px 8px">${esc(x.body)}</div></div>`).join('')}` });
  const Q = M.map((x, i) => i).filter(i => M[i].u.phone); const done = new Set();
  const nx = $('#xwanext', m.el), pg = $('#xwaprog', m.el);
  const upd = () => { const i = Q.find(k => !done.has(k)); pg.textContent = `أُرسل ${toAr(done.size)} من ${toAr(Q.length)}`; if (i == null) { nx.textContent = '✅ تم الإرسال للجميع'; nx.removeAttribute('href'); nx.classList.add('light'); return; } nx.href = waLink(M[i].u.phone, M[i].body); nx.dataset.i = i; nx.textContent = '▶️ إرسال إلى: ' + (M[i].u.name || '') + (done.size ? '' : ' (الأول)'); };
  const mark = i => { done.add(+i); const a = $(`[data-xwa="${i}"]`, m.el); if (a) { a.textContent = '✔️ أُرسل'; a.classList.add('light'); } setTimeout(upd, 300); };
  nx.onclick = e => { if (nx.dataset.i == null || !nx.getAttribute('href')) { e.preventDefault(); return; } mark(nx.dataset.i); };
  $('#xwacopy', m.el).onclick = async () => { const all = '⏰ تذكير: اختبارات لم تكتمل\n\n' + M.map(x => '👤 ' + (x.u.name || '') + ':\n' + x.body.split('\n').filter(l => l.startsWith('•')).join('\n')).join('\n\n') + '\n\nنرجو من الجميع إكمال اختبار الطلاب ورصد درجاتهم.\nمنصة متابعة الحلقات'; try { await navigator.clipboard.writeText(all); toast('📋 نُسخت الرسالة — الصقها في مجموعة المعلمين'); } catch (x) { prompt('انسخ الرسالة:', all); } };
  m.el.addEventListener('click', e => { const a = e.target.closest('[data-xwa]'); if (a) mark(a.dataset.xwa); });
  upd();
}
document.addEventListener('click', async e => { const b = e.target.closest('#xremwa'); if (!b) return;
  if (isLocal()) return examRemindManual();
  b.disabled = true; try { const r = await api('examRemindNow', {}); if (r && r.ok && r.sent) toast('📲 أُرسل التذكير آلياً إلى ' + toAr(r.sent) + ' جوال'); else if (r && r.ok && r.wa !== false && !r.items) toast('✅ لا يوجد ما يُرسل'); else examRemindManual(); } catch (x) { examRemindManual(); } b.disabled = false; });
