/* ===================== 💬 تعليقات الإدارة وملاحظاتها وتعليماتها على كل المتابعات =====================
   المدير والمشرف يطّلعان على المتابعة الداخلية والمتابعة اليومية والاختبارات، ويعلّقان أو يوجّهان.
   المعلم/المتابِع يرى ما وُجّه إليه أو لطلاب فصله، ويردّ عليه، ويُسجَّل اطلاعه. */
const CMT_KIND = { note: ['📝', 'ملاحظة'], instr: ['📌', 'تعليمات'], thanks: ['🌟', 'شكر وتشجيع'], reply: ['↩️', 'رد'] };
const canComment = () => canAdmin() || isLocal();
const cmtsOf = t => T('comments').filter(c => c.target === t).sort((a, b) => (a.at || 0) - (b.at || 0));
const cmtUnseen = c => S.me && c.by !== S.me.id && !(c.seen || {})[S.me.id];
function cmtMine() { // ما يخصني ولم أطّلع عليه
  if (!S.me) return []; const my = myClasses().map(c => c.id);
  return T('comments').filter(c => cmtUnseen(c) && (c.to === S.me.id || (!canAdmin() && my.includes(c.classId)) || (canAdmin() && T('comments').some(o => o.target === c.target && o.by === S.me.id))));
}
/* زر التعليقات: يظهر للإدارة دائماً، ولغيرها إذا وُجد تعليق */
function cmtBtn(target, o = {}) {
  const L = cmtsOf(target); if (!L.length && !canComment()) return '';
  const un = L.filter(cmtUnseen).length; const ins = L.some(c => c.kind === 'instr');
  return `<button type="button" class="btn sm ${L.length ? (un ? 'gold' : 'light') : 'ghost'} no-exp cmt-btn" data-cmt="${esc(target)}" data-ccls="${esc(o.classId || '')}" data-cto="${esc(o.to || '')}" data-clbl="${esc(o.label || '')}" title="${L.length ? 'تعليقات الإدارة' : 'إضافة ملاحظة أو تعليمات'}">${ins ? '📌' : '💬'}${L.length ? ' ' + toAr(L.length) : ''}${un ? ' <b>جديد</b>' : ''}</button>`;
}
function cmtMarkSeen(L) { const now = Date.now(); L.filter(cmtUnseen).forEach(c => { c.seen = Object.assign({}, c.seen, { [S.me.id]: now }); save('comments', c); }); }
function openComments(target, o = {}) {
  const m = modal({ title: '💬 ' + (o.label ? esc(o.label) : 'التعليقات والملاحظات'), wide: true, body: '<div id="cmtw"></div>', foot: false });
  const draw = () => {
    const L = cmtsOf(target); const users = T('users');
    const toU = o.to ? (users.find(u => u.id === o.to) || {}).name : '';
    $('#cmtw', m.el).innerHTML = `<div class="cmt-list">${L.map(c => { const [ic, nm] = CMT_KIND[c.kind] || CMT_KIND.note; const seenBy = Object.keys(c.seen || {}).map(id => (users.find(u => u.id === id) || {}).name).filter(Boolean);
        return `<div class="cmt ${c.kind} ${S.me && c.by === S.me.id ? 'me' : ''}"><div class="cmt-h"><b>${esc(c.byName || '')}</b><span class="chip ${c.kind === 'instr' ? 'gold' : c.kind === 'thanks' ? 'green' : 'gray'}">${ic} ${nm}</span><span class="muted small">${c.at ? fmtDate(new Date(c.at).toISOString().slice(0, 10)) + ' ' + new Date(c.at).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : ''}</span>${S.me && (c.by === S.me.id || canAdmin()) ? `<button class="btn sm ghost" data-cdel="${c.id}" title="حذف">🗑️</button>` : ''}</div>
          <div class="cmt-t">${esc(c.text).replace(/\n/g, '<br>')}</div>${seenBy.length ? `<div class="small muted">👁️ اطّلع: ${seenBy.map(esc).join('، ')}</div>` : ''}</div>`; }).join('') || '<div class="small muted" style="padding:10px">لا توجد تعليقات بعد</div>'}</div>
      <div class="cmt-new">${canComment() ? `<div class="row" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">${['note', 'instr', 'thanks'].map((k, i) => `<label class="chip"><input type="radio" name="ckind" value="${k}" ${i === 0 ? 'checked' : ''}> ${CMT_KIND[k][0]} ${CMT_KIND[k][1]}</label>`).join('')}${toU ? `<span class="small muted">إلى: <b>${esc(toU)}</b> ومعلم الفصل</span>` : ''}</div>` : ''}
        <textarea class="inp" id="ctxt" rows="3" placeholder="${canComment() ? 'اكتب ملاحظتك أو تعليماتك…' : 'اكتب ردك…'}"></textarea>
        <div style="text-align:left;margin-top:6px"><button class="btn" id="csend">📤 إرسال</button></div></div>`;
    $('#csend', m.el).onclick = () => { const t = $('#ctxt', m.el).value.trim(); if (!t) return toast('اكتب النص'); const kind = canComment() ? ($('[name="ckind"]:checked', m.el) || {}).value || 'note' : 'reply';
      save('comments', { id: uid('cm'), target, classId: o.classId || '', to: o.to || '', fid: o.fid || '', label: o.label || '', kind, text: t, at: Date.now(), by: S.me ? S.me.id : 'local', byName: S.me ? S.me.name : 'المدير', byRole: S.me ? S.me.role : 'admin', seen: {} });
      toast('✔️ أُرسل'); draw(); refreshCmtBtns(); };
    m.body.onclick = async e => { const d = e.target.closest('[data-cdel]'); if (d && await confirmBox('حذف هذا التعليق؟')) { remove('comments', d.dataset.cdel); draw(); refreshCmtBtns(); } };
    cmtMarkSeen(L);
  };
  draw(); return m;
}
function refreshCmtBtns() { $$('[data-cmt]').forEach(b => { const h = cmtBtn(b.dataset.cmt, { classId: b.dataset.ccls, to: b.dataset.cto, label: b.dataset.clbl }); if (h) b.outerHTML = h; }); }
/* أي زر تعليق في أي شاشة */
document.addEventListener('click', e => { const b = e.target.closest('[data-cmt]'); if (!b) return; e.stopPropagation(); e.preventDefault(); openComments(b.dataset.cmt, { classId: b.dataset.ccls, to: b.dataset.cto, label: b.dataset.clbl }); }, true);
/* تنبيه بما وصل من ملاحظات وتعليمات */
function cmtNoticeHTML() {
  const L = cmtMine(); if (!L.length) return '';
  const ins = L.filter(c => c.kind === 'instr').length;
  return `<div class="card cmt-notice" id="cmtnote"><span style="font-size:26px">${ins ? '📌' : '💬'}</span><div style="flex:1"><b>لديك ${toAr(L.length)} ${canAdmin() ? 'ردود جديدة على تعليقاتك' : 'ملاحظات جديدة من الإدارة'}</b>${ins ? ` <span class="chip gold">منها ${toAr(ins)} تعليمات</span>` : ''}<div class="small muted">${esc(L.slice(-1)[0].text.slice(0, 80))}…</div></div><button class="btn sm gold" onclick="cmtInbox()">👁️ عرض</button></div>`;
}
function cmtInbox() {
  const L = cmtMine(); const g = {}; L.forEach(c => { (g[c.target] = g[c.target] || []).push(c); });
  const m = modal({ title: '💬 الملاحظات والتعليمات الجديدة', wide: true, body: Object.entries(g).map(([t, cs]) => `<div class="cmt ${cs.some(c => c.kind === 'instr') ? 'instr' : ''}"><div class="cmt-h"><b>${esc(cs[0].label || 'متابعة')}</b><span class="muted small">${toAr(cs.length)} جديد</span><span style="flex:1"></span><button class="btn sm" data-cmt="${esc(t)}" data-ccls="${esc(cs[0].classId || '')}" data-cto="${esc(cs[0].to || '')}" data-clbl="${esc(cs[0].label || '')}">فتح والرد</button></div>${cs.map(c => `<div class="cmt-t">${(CMT_KIND[c.kind] || CMT_KIND.note)[0]} <b>${esc(c.byName || '')}:</b> ${esc(c.text)}</div>`).join('')}</div>`).join('') || '<div class="card empty">لا جديد</div>', foot: false });
  m.body.addEventListener('click', e => { if (e.target.closest('[data-cmt]')) m.close(); }, true);
}
