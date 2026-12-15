/* ===================== 📤 تصدير التقارير بنفس التنسيق: Excel منسق، Word، PDF ===================== */
const EXCELJS_URL = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
const XL = { teal: 'FF0F5C55', tealPale: 'FFE8F4F1', line: 'FFB7C8C3', zebra: 'FFF7FAF9', red: 'FFB4232F', redPale: 'FFFDE2E4', bluePale: 'FFE6F0FB', gold: 'FFFDF3D6' };

/* ===================== ⚙️ اختيار ما يظهر في الملف قبل التصدير =====================
   الأجزاء (العنوان، الشعارات، البيانات، الملخص، العناوين، التوقيعات، الإيصالات)
   والأعمدة لكل جدول، والصفوف (الطلاب) — وتُحفظ اختيارات الأجزاء والأعمدة لكل تقرير. */
const EXP_PARTS = [['head', 'العنوان واسم المجمع', '.rep-head'], ['logos', 'الشعارات', '.rep-head img'], ['meta', 'بيانات التقرير (الفصل، المعلم، التاريخ…)', '.rep-meta'], ['kpis', 'بطاقات الملخص', '.kpis'],
  ['sec', 'عناوين الأقسام', '.rep-sec'], ['foot', 'التوقيعات والختم', '.rep-foot'], ['rimg', 'صور الإيصالات', null], ['rlink', 'روابط الإيصالات', null]];
const expKey = name => 'tz_expsel_' + String(name).split(' — ')[0].replace(/\s+/g, ' ').trim();
function tblGrid(t) { // خريطة الخلايا: لكل خلية عمود بدايتها
  const occ = new Set(), out = [];
  $$('tr', t).forEach((tr, ri) => { let c = 0; $$('th,td', tr).forEach(td => { while (occ.has(ri + ':' + c)) c++; const rs = +(td.getAttribute('rowspan') || 1), cs = +(td.getAttribute('colspan') || 1);
    out.push({ td, tr, ri, c, cs }); for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) if (y || x) occ.add((ri + y) + ':' + (c + x)); c += cs; }); });
  return out;
}
function tblHeads(t) { const head = $$('tr', t).find(tr => tr.querySelector('th')); if (!head) return []; const hs = []; tblGrid(t).filter(x => x.tr === head).forEach(x => { for (let k = 0; k < x.cs; k++) hs.push((x.td.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) || ('عمود ' + (x.c + k + 1))); }); return hs; }
/* أعمدة إضافية مخفية في الشاشة وتظهر في الملف عند اختيارها (مثل جوال ولي الأمر) */
function tblXo(t) { const head = $$('tr', t).find(tr => tr.querySelector('th')); const o = []; if (head) tblGrid(t).filter(x => x.tr === head).forEach(x => { for (let k = 0; k < x.cs; k++) o.push(x.td.classList.contains('xo')); }); return o; }
function tblGroups(root) { const g = new Map(); $$('table', root).forEach(t => { const hs = tblHeads(t); if (!hs.length) return; const sig = hs.join('|'); if (!g.has(sig)) { let p = t.closest('.tbl-wrap') || t, sec = ''; while (p && (p = p.previousElementSibling)) { if (p.classList.contains('rep-sec')) { sec = cellText(p); break; } } g.set(sig, { sig, hs, tables: [], sec }); } g.get(sig).tables.push(t); }); return [...g.values()]; }
const rowLabel = tr => { const cells = $$('td', tr).map(cellText).filter(x => x && !/^[\d٠-٩.,%\s-]+$/.test(x)); return (cells[0] || cellText(tr)).slice(0, 60); };
function exportChooserHTML(root, name) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(expKey(name)) || '{}'); } catch (e) { return {}; } })();
  const hasR = !!root.querySelector('img.rcp-th, a.rcp-link');
  const parts = EXP_PARTS.filter(([k, , sel]) => sel ? root.querySelector(sel) : k === 'rimg' ? root.querySelector('img.rcp-th') : hasR);
  const groups = tblGroups(root);
  return `<details class="exp-sel" open><summary>⚙️ اختر ما يظهر في الملف</summary>
    <div class="small muted" style="margin:4px 0 6px">أزل العلامة عمّا لا تريده. تُحفظ اختياراتك لهذا التقرير في المرات القادمة.</div>
    ${parts.length ? `<div class="exp-h">الأجزاء</div><div class="row exp-chips">${parts.map(([k, t]) => `<label class="chip"><input type="checkbox" data-part="${k}" ${(saved.parts || {})[k] === false ? '' : 'checked'}> ${t}</label>`).join('')}</div>` : ''}
    ${groups.map((g, gi) => { const off = (saved.cols || {})[g.sig] || []; const rows = g.tables.flatMap(t => $$('tr', t).filter(tr => !tr.querySelector('th') && !tr.dataset.cont && $$('td', tr).length > 1));
      return `<div class="exp-h">📋 ${esc(g.sec || 'الجدول' + (groups.length > 1 ? ' ' + (gi + 1) : ''))}${g.tables.length > 1 ? ` <span class="small muted">(${g.tables.length} جداول متشابهة)</span>` : ''} <label class="small" style="margin-inline-start:8px"><input type="checkbox" data-gall="${gi}" ${(saved.tbl || {})[g.sig] === false ? '' : 'checked'}> تصدير هذا الجدول</label></div>
      <div class="small muted">الأعمدة:</div><div class="row exp-chips">${(() => { const xo = tblXo(g.tables[0]); const sv = (saved.cols || {})[g.sig]; return g.hs.map((h, ci) => `<label class="chip"${xo[ci] ? ' style="border:1px dashed #d4a017"' : ''}><input type="checkbox" data-g="${gi}" data-col="${ci}" ${(sv ? !off.includes(h) : !xo[ci]) ? 'checked' : ''}> ${xo[ci] ? '➕ ' : ''}${esc(h)}</label>`).join(''); })()}</div>
      ${rows.length > 1 ? `<details style="margin:4px 0"><summary class="small">الصفوف (${rows.length}) — اختر ما يظهر</summary><div class="row small" style="gap:8px;margin:4px 0"><a href="javascript:void 0" data-rall="${gi}" data-v="1">تحديد الكل</a><a href="javascript:void 0" data-rall="${gi}" data-v="0">إلغاء الكل</a></div>
        <div class="exp-rows">${rows.slice(0, 600).map((tr, ri) => `<label><input type="checkbox" data-g="${gi}" data-row="${ri}" checked> ${esc(rowLabel(tr))}</label>`).join('')}</div></details>` : ''}`; }).join('')}
  </details>`;
}
function readExportSel(box, root, name) {
  const groups = tblGroups(root); const sel = { parts: {}, cols: {}, tbl: {}, rowsOff: {} };
  $$('[data-part]', box).forEach(c => sel.parts[c.dataset.part] = c.checked);
  groups.forEach((g, gi) => { sel.cols[g.sig] = $$(`[data-g="${gi}"][data-col]`, box).filter(c => !c.checked).map(c => g.hs[+c.dataset.col]); const ta = $(`[data-gall="${gi}"]`, box); sel.tbl[g.sig] = ta ? ta.checked : true; sel.rowsOff[g.sig] = $$(`[data-g="${gi}"][data-row]`, box).filter(c => !c.checked).map(c => +c.dataset.row); });
  try { localStorage.setItem(expKey(name), JSON.stringify({ parts: sel.parts, cols: sel.cols, tbl: sel.tbl })); } catch (e) {}
  return sel;
}
/* نسخة من التقرير بعد تطبيق الاختيارات (تُلصق خارج الشاشة حتى تُقرأ كما تظهر) */
function applyExportSel(root, sel) {
  const holder = document.createElement('div'); holder.className = 'exp-holder'; holder.style.cssText = 'position:fixed;left:-30000px;top:0;width:1100px;background:#fff';
  const c = root.cloneNode(true); c.removeAttribute('id'); holder.appendChild(c); document.body.appendChild(holder); setTimeout(() => holder.remove(), 180000);
  $$('.xo', c).forEach(x => x.classList.remove('xo'));
  const P = sel.parts || {};
  EXP_PARTS.forEach(([k, , q]) => { if (q && P[k] === false) $$(q, c).forEach(x => x.remove()); });
  if (P.rimg === false) $$('img.rcp-th', c).forEach(im => { const a = document.createElement('a'); a.className = 'rcp-link'; a.href = im.dataset.link || im.dataset.u || '#'; a.textContent = '🧾 فتح الإيصال'; im.replaceWith(a); });
  if (P.rlink === false) { $$('a.rcp-link', c).forEach(a => a.replaceWith(document.createTextNode(''))); $$('img.rcp-th', c).forEach(im => { im.removeAttribute('data-link'); im.removeAttribute('data-u'); }); }
  tblGroups(c).forEach(g => {
    if (sel.tbl && sel.tbl[g.sig] === false) { g.tables.forEach(t => (t.closest('.tbl-wrap') || t).remove()); return; }
    const offR = new Set((sel.rowsOff || {})[g.sig] || []);
    if (offR.size) { const rows = g.tables.flatMap(t => $$('tr', t).filter(tr => !tr.querySelector('th') && !tr.dataset.cont && $$('td', tr).length > 1)); rows.forEach((tr, i) => { if (!offR.has(i)) return; if (tr.dataset.grp) $$(`tr[data-grp="${tr.dataset.grp}"]`, tr.parentNode).forEach(x => x.remove()); else tr.remove(); }); }
    const off = new Set(((sel.cols || {})[g.sig] || []).map(h => g.hs.indexOf(h)).filter(i => i >= 0)); if (!off.size) return;
    g.tables.forEach(t => tblGrid(t).forEach(x => { let n = 0; for (let k = 0; k < x.cs; k++) if (off.has(x.c + k)) n++; if (!n) return; if (n >= x.cs) x.td.remove(); else x.td.setAttribute('colspan', x.cs - n); }));
    // إذا أُخفيت كل أعمدة الدفعات: صف واحد لكل طالب
    g.tables.forEach(t => { const cont = $$('tr[data-cont]', t); if (cont.length && cont.every(tr => !tr.children.length)) { cont.forEach(tr => tr.remove()); $$('td[rowspan]', t).forEach(td => td.removeAttribute('rowspan')); } });
  });
  return c;
}

let EXP_OR = 'l'; // اتجاه الصفحة للتصدير الحالي
/* تلقائي: رأسي إذا كانت الأعمدة قليلة، وأفقي إذا كثرت */
function autoOrient(root) { const W = Math.max(0, ...$$('table', root).map(gridCols)); return W && W <= 6 ? 'p' : 'l'; }
/* نافذة اختيار صيغة التصدير */
function exportMenu(getRoot, name, gs) {
  const root0 = getRoot(); if (!root0 || !root0.textContent.trim()) return toast('لا يوجد ما يُصدَّر');
  const m = modal({ title: '📤 تصدير «' + esc(name) + '»', wide: true, body: `
    <p class="small muted" style="margin-top:0">يُصدَّر التقرير بتنسيقه: الشعارات والعناوين والجداول بألوانها وحدودها.</p>
    ${exportChooserHTML(root0, name)}
    <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center"><b>📄 اتجاه الصفحة:</b>${[['auto', '✨ تلقائي حسب البنود'], ['l', '▭ أفقي'], ['p', '▯ رأسي']].map(([k, t]) => `<label class="chip" style="padding:5px 10px;cursor:pointer"><input type="radio" name="exp-or" value="${k}" ${(localStorage.getItem(expKey(name) + '_or') || 'auto') === k ? 'checked' : ''}> ${t}</label>`).join('')}<span class="small muted" id="exp-or-hint"></span></div>
    <button type="button" class="btn gold block" data-prev style="margin-top:10px">👁️ معاينة الكشف قبل التصدير</button>
    <div class="grid g2" style="margin-top:10px"><button class="btn block" data-x="xlsx">📗 Excel منسق</button><button class="btn light block" data-x="doc">📘 Word</button>
    <button class="btn light block" data-x="pdf">📕 PDF</button>${isLocal() ? '' : '<button class="btn light block" data-x="gsheet">🟩 Google Sheets</button>'}</div>`, foot: false });
  const hint = () => { const h = $('#exp-or-hint', m.el); if (!h) return; const n = $$('[data-col]', m.el).filter(c => c.checked).length; const byG = Math.max(0, ...tblGroups(root0).map((g, gi) => $$(`[data-g="${gi}"][data-col]`, m.el).filter(c => c.checked).length)); h.textContent = byG ? `(${byG} أعمدة ← التلقائي: ${byG <= 6 ? 'رأسي' : 'أفقي'})` : ''; };
  m.el.addEventListener('change', hint); hint();
  m.el.addEventListener('click', async e => {
    const ra = e.target.closest('[data-rall]'); if (ra) { $$(`[data-g="${ra.dataset.rall}"][data-row]`, m.el).forEach(c => c.checked = ra.dataset.v === '1'); return; }
    const pv = e.target.closest('[data-prev]');
    const b = e.target.closest('[data-x]'); if (!b && !pv) return;
    const sel = readExportSel(m.el, root0, name); const orv = ($('[name="exp-or"]:checked', m.el) || {}).value || 'auto'; try { localStorage.setItem(expKey(name) + '_or', orv); } catch (e) {}
    if ($('img.rcp-th', root0) && sel.parts.rimg !== false) { toast('⏳ تجهيز صور الإيصالات…', 2500); await fillRcpThumbs(root0); }
    const root = applyExportSel(root0, sel);
    if (!root.textContent.trim()) return toast('لم يبق شيء للتصدير — اختر بعض الأجزاء');
    const or = orv === 'auto' ? autoOrient(root) : orv;
    const go = async kind => { EXP_OR = or;
      if ($('img.rcp-th[data-f]', root0)) await shareRcpFiles($$('img.rcp-th[data-f]', root0).map(im => im.dataset.f));
      if (kind === 'xlsx') exportReportExcel(root, name);
      if (kind === 'doc') exportReportWord(root, name);
      if (kind === 'pdf') exportReportPDF(root, name);
      if (kind === 'gsheet') exportReportGSheet(root, name, gs); };
    if (b) { m.close(); return go(b.dataset.x); }
    // 👁️ معاينة: الكشف كما سيخرج بالبنود والخانات المختارة واتجاه الصفحة
    const box = document.createElement('div'); box.className = 'exp-paper ' + (or === 'l' ? 'land' : 'port'); box.appendChild(root.cloneNode(true));
    const pm = modal({ title: '👁️ معاينة «' + esc(name) + '» — ' + (or === 'l' ? 'صفحة أفقية' : 'صفحة رأسية'), wide: true, body: `<div class="small muted" style="margin-bottom:6px">هذا ما سيظهر في الملف بالبنود التي اخترتها. للتغيير ارجع للخيارات.</div><div class="exp-prev-wrap"></div>`,
      foot: `<button class="btn ghost" data-back>↩️ رجوع للخيارات</button><span style="flex:1"></span><button class="btn" data-px="xlsx">📗 Excel</button><button class="btn light" data-px="doc">📘 Word</button><button class="btn light" data-px="pdf">📕 PDF</button>${isLocal() ? '' : '<button class="btn light" data-px="gsheet">🟩 Google Sheets</button>'}` });
    $('.exp-prev-wrap', pm.el).appendChild(box);
    $('[data-back]', pm.el).onclick = () => pm.close();
    $$('[data-px]', pm.el).forEach(x => x.onclick = () => { pm.close(); m.close(); go(x.dataset.px); });
  });
}

/* ——— Excel منسق ——— */
async function imgB64(src) {
  try { const blob = await (await fetch(src)).blob(); return await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(blob); }); } catch (e) { return null; }
}
function gridCols(t) { let mx = 0; $$('tr', t).forEach(tr => { let n = 0; $$('th,td', tr).forEach(c => n += +(c.getAttribute('colspan') || 1)); mx = Math.max(mx, n); }); return mx; }
/* نص الخلية مع روابطها (كل إيصال رابط مستقل داخل الخلية نفسها في Google Sheets) */
function imgDim(src) { return new Promise(res => { const im = new Image(); im.onload = () => res({ w: im.width || 4, h: im.height || 5 }); im.onerror = () => res({ w: 4, h: 5 }); im.src = src; }); }
function richCell(td) {
  if (!td.querySelector('a[href^="http"], img.rcp-th[data-link]')) return cellText(td);
  let t = '', links = [];
  const add = (s, u) => { if (!s) return; if (t && !/\s$/.test(t) && u) t += ' '; const st = t.length; t += s; if (u) links.push([st, t.length, u]); };
  const walk = n => { if (n.nodeType === 3) return add(n.textContent.replace(/\s+/g, ' ')); if (n.nodeType !== 1) return;
    if (n.tagName === 'IMG' && n.classList.contains('rcp-th')) return add('🧾 فتح الإيصال', n.dataset.link || n.dataset.u);
    if (n.tagName === 'A' && /^http/.test(n.href)) return add(n.textContent.trim() === '🧾' || n.textContent.trim() === '📎' ? '🧾 إيصال' : n.textContent.trim(), n.href);
    if (n.tagName === 'BR' || /^(DIV|P)$/.test(n.tagName)) { if (t && !t.endsWith('\n')) t += '\n'; }
    n.childNodes.forEach(walk); };
  td.childNodes.forEach(walk); const lead = t.length - t.trimStart().length; t = t.trim();
  links = links.map(([a, b, u]) => [Math.max(0, a - lead), Math.min(t.length, b - lead), u]).filter(([a, b]) => b > a);
  return links.length ? { t, links } : t;
}
function cellLink(td) { const im = td.querySelector('img.rcp-th[data-link]'); if (im && im.dataset.link) return im.dataset.link; const a = td.querySelector('a[href^="http"]'); return a ? a.href : ''; }
function cellText(el) { return (el.innerText || el.textContent || '').replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim(); }
async function exportReportExcel(root, name) {
  toast('⏳ جاري إنشاء ملف Excel…', 3000);
  try { await loadScript(EXCELJS_URL); } catch (e) { return toast('تعذر تحميل أداة Excel — تحقق من الإنترنت وأعد المحاولة'); }
  const IMDIM = new Map(); for (const im of $$('img.rcp-th[src^="data:"]', root)) { const sr = im.getAttribute('src'); if (!IMDIM.has(sr)) IMDIM.set(sr, await imgDim(sr)); }
  const wb = new ExcelJS.Workbook(); wb.creator = S.settings.complexName || ''; wb.created = new Date();
  const lr = await imgB64(logoR()), ll = await imgB64(logoL());
  const imgR = lr ? wb.addImage({ base64: lr, extension: /png/.test(lr.slice(0, 30)) ? 'png' : 'jpeg' }) : null;
  const imgL = ll ? wb.addImage({ base64: ll, extension: /png/.test(ll.slice(0, 30)) ? 'png' : 'jpeg' }) : null;
  const blocks = $$('.report', root); const list = blocks.length ? blocks : [root];
  const used = new Set();
  list.forEach((rep, bi) => {
    const meta = $('.rep-meta b', rep); let sn = (list.length > 1 && meta ? meta.textContent : ($('.rep-head h2', rep) || {}).textContent || name) || ('تقرير ' + (bi + 1));
    sn = sn.replace(/[\[\]\*\?\/\\:]/g, ' ').trim().slice(0, 28) || 'تقرير'; let k = 2, base = sn; while (used.has(sn)) sn = (base.slice(0, 25) + ' ' + k++); used.add(sn);
    const ws = wb.addWorksheet(sn, { views: [{ rightToLeft: true, showGridLines: false }], pageSetup: { orientation: EXP_OR === 'p' ? 'portrait' : 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, horizontalCentered: true, margins: { left: .3, right: .3, top: .4, bottom: .4, header: .2, footer: .2 } } });
    const tables = $$('table', rep); const W = Math.max(6, ...tables.map(gridCols));
    const widths = new Array(W + 1).fill(4); let r = 1;
    const full = (text, st = {}) => {
      if (!text) return; ws.mergeCells(r, 1, r, W); const c = ws.getCell(r, 1); c.value = text;
      c.alignment = { horizontal: st.align || 'right', vertical: 'middle', wrapText: true, readingOrder: 'rtl' };
      c.font = { name: 'Tajawal', size: st.size || 11, bold: !!st.bold, color: { argb: st.color || 'FF1F2A2A' } };
      if (st.fill) for (let i = 1; i <= W; i++) ws.getCell(r, i).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.fill } };
      const lines = Math.ceil(text.length / (W * 11)) + (text.match(/\n/g) || []).length; if (lines > 1 || st.h) ws.getRow(r).height = st.h || Math.min(15 * lines + 6, 120);
      r++;
    };
    const table = t => {
      const occ = new Set(); let ri = 0;
      $$('tr', t).forEach(tr => {
        if (tr.offsetParent === null && getComputedStyle(tr).display === 'none' && !tr.classList.contains('stack-head')) return;
        let c = 1; let maxLines = 1;
        const isHead = tr.parentElement.tagName === 'THEAD' || [...tr.children].every(x => x.tagName === 'TH');
        $$('th,td', tr).forEach(td => {
          while (occ.has(r + ':' + c)) c++;
          const rs = +(td.getAttribute('rowspan') || 1), cs = +(td.getAttribute('colspan') || 1);
          let v = cellText(td); const n = v.replace(/[,٬]/g, '');
          const cell = ws.getCell(r, c);
          cell.value = /^-?\d+(\.\d+)?$/.test(n) && n.length < 15 && !/^0\d/.test(n) ? +n : v;
          const head = isHead || td.tagName === 'TH';
          cell.font = { name: 'Tajawal', size: head ? 11 : 10.5, bold: head || !!td.querySelector('b') && v.length < 40, color: { argb: head ? 'FFFFFFFF' : td.classList.contains('abs') ? XL.red : 'FF1F2A2A' } };
          cell.alignment = { horizontal: head || typeof cell.value === 'number' || v.length <= 6 ? 'center' : 'right', vertical: head ? 'middle' : 'top', wrapText: true, readingOrder: 'rtl' };
          const fill = head ? XL.teal : td.classList.contains('abs') ? XL.redPale : td.classList.contains('exc') ? XL.bluePale : td.classList.contains('wk-sub') || td.classList.contains('wk-name') || td.classList.contains('wk-tot') ? XL.tealPale : ri % 2 ? XL.zebra : null;
          if (fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
          const bd = { style: 'thin', color: { argb: head ? XL.teal : XL.line } };
          for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) { const cc = ws.getCell(r + y, c + x); cc.border = { top: bd, left: bd, bottom: bd, right: bd }; if (y || x) occ.add((r + y) + ':' + (c + x)); }
          if (rs > 1 || cs > 1) { try { ws.mergeCells(r, c, r + rs - 1, c + cs - 1); } catch (e) {} }
          const th = td.querySelector('img.rcp-th'); const lnk = cellLink(td);
          if (th) { // صورة الإيصال + رابط «فتح الإيصال» تحتها (يبقى الرابط فعّالاً في Google Sheets)
            const src = th.getAttribute('src') || '';
            if (/^data:image\/(png|jpe?g|gif)/.test(src)) { const ext = /png/.test(src.slice(0, 20)) ? 'png' : /gif/.test(src.slice(0, 20)) ? 'gif' : 'jpeg';
              const dim = IMDIM.get(src) || { w: 4, h: 5 }; const H = 150, Wd = Math.max(60, Math.min(150, Math.round(H * dim.w / dim.h)));
              ws.addImage(wb.addImage({ base64: src, extension: ext }), Object.assign({ tl: { col: c - 1 + 0.08, row: r - 1 + 0.03 }, ext: { width: Wd, height: H }, editAs: 'oneCell' }, lnk ? { hyperlinks: { hyperlink: lnk, tooltip: 'فتح الإيصال بالحجم الكامل' } } : {})); maxLines = Math.max(maxLines, 12); }
            widths[c] = Math.max(widths[c] || 8, 24);
            cell.value = lnk ? { text: '🧾 فتح الإيصال', hyperlink: lnk } : '';
            cell.alignment = { horizontal: 'center', vertical: 'bottom', wrapText: true }; cell.font = { name: 'Tajawal', size: 10.5, underline: true, color: { argb: 'FF1565C0' } };
          } else if (lnk) { cell.value = { text: v || '🧾 فتح الإيصال', hyperlink: lnk }; cell.font = Object.assign({}, cell.font, { underline: true, color: { argb: 'FF1565C0' } }); }
          const lines = v.split('\n'); const longest = Math.max(...lines.map(l => l.length));
          if (cs === 1) widths[c] = Math.max(widths[c] || 4, Math.min(longest + 2, head ? 16 : 42));
          maxLines = Math.max(maxLines, lines.length + (longest > 42 ? Math.floor(longest / 42) : 0));
          c += cs;
        });
        ws.getRow(r).height = Math.max(isHead ? 24 : 19, Math.min(15 * maxLines + 5, 160));
        r++; ri++;
      });
      r++;
    };
    const walk = el => {
      if (el.nodeType !== 1 || el.classList.contains('no-print')) return;
      const cl = el.classList;
      if (cl.contains('rep-head')) {
        ws.getRow(r).height = 48; full(cellText($('h2', el)), { bold: true, size: 16, color: XL.teal, align: 'center', h: 48 });
        $$('.c > div', el).forEach(d => full(cellText(d), { align: 'center', size: 11, color: 'FF4E5A58' }));
        if (imgR) ws.addImage(imgR, { tl: { col: 0.1, row: 0.1 }, ext: { width: 56, height: 56 } });
        if (imgL) ws.addImage(imgL, { tl: { col: W - 0.9, row: 0.1 }, ext: { width: 56, height: 56 } });
        r++; return;
      }
      if (cl.contains('rep-meta')) return full([...el.children].map(cellText).filter(Boolean).join('    ·    ') || cellText(el), { fill: XL.tealPale, size: 11 });
      if (cl.contains('kpis')) return full($$('.kpi', el).map(k => cellText($('.t', k)) + ': ' + cellText($('.v', k))).join('    ·    '), { bold: true, fill: XL.gold });
      if (el.tagName === 'TABLE') return table(el);
      if (cl.contains('rep-sec') || /^H[1-6]$/.test(el.tagName)) { r > 2 && r++; return full(cellText(el), { bold: true, size: 12.5, color: XL.teal }); }
      if (cl.contains('rep-foot')) { r++; return full([...el.children].map(cellText).join('          '), { size: 11 }); }
      if (el.querySelector('table,.rep-head,.rep-meta,.kpis,.rep-sec,h2,h3,h4,.rep-foot')) return [...el.children].forEach(walk);
      const t = cellText(el); if (t) full(t.slice(0, 1500));
    };
    [...rep.children].forEach(walk);
    for (let i = 1; i <= W; i++) ws.getColumn(i).width = Math.max(4.5, widths[i] || 4);
    ws.headerFooter.oddFooter = '&C' + (S.settings.complexName || '') + ' — صفحة &P من &N';
  });
  const buf = await wb.xlsx.writeBuffer();
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = name + '.xlsx'; a.click();
  toast('✔️ تم تصدير ملف Excel');
}

/* ——— Word ——— */
const REPORT_DOC_CSS = `body{font-family:'Tajawal','Arial';direction:rtl;font-size:11pt;color:#1f2a2a}
.rep-head{display:flex;align-items:center;justify-content:space-between;border-bottom:2pt solid #0f5c55;padding-bottom:6pt;margin-bottom:8pt;text-align:center}
.rep-head img{height:56pt}.rep-head h2{color:#0f5c55;margin:0;font-size:16pt}
.rep-meta{background:#e8f4f1;padding:5pt 8pt;margin:6pt 0}.rep-meta span{margin-left:14pt}
.kpis{background:#fdf3d6;padding:5pt 8pt;margin:6pt 0}.kpi{display:inline-block;margin-left:16pt}.kpi .v{font-weight:bold;font-size:13pt;color:#0f5c55}
.rep-sec{color:#0f5c55;font-weight:bold;font-size:12.5pt;margin:10pt 0 4pt}
table{border-collapse:collapse;width:100%;margin:4pt 0}th{background:#0f5c55;color:#fff;border:1pt solid #0f5c55;padding:4pt;font-size:10.5pt}
td{border:1pt solid #b7c8c3;padding:3pt 4pt;vertical-align:top;font-size:10pt}tr:nth-child(even) td{background:#f7faf9}
td.abs{background:#fde2e4;color:#b4232f;text-align:center;font-weight:bold}td.exc{background:#e6f0fb;text-align:center}
.wk-sub,.wk-name,.wk-tot{background:#e8f4f1}.wk-rev,.wk-p,.wk-g{font-size:9pt}.chip{border:1pt solid #ccc;padding:0 4pt}
.rcp-th{width:70pt;height:90pt;border:1pt solid #b7c8c3}.rep-foot{margin-top:14pt;display:flex;justify-content:space-between}.page-break{page-break-after:always}.no-print,button{display:none}`;
function cleanClone(root) {
  const c = root.cloneNode(true);
  $$('.no-print,button,input,select,script', c).forEach(x => x.remove());
  $$('img', c).forEach(im => { if (im.getAttribute('src') && !/^data:|^https?:/.test(im.getAttribute('src'))) im.setAttribute('src', new URL(im.getAttribute('src'), location.href).href); });
  $$('table', c).forEach(t => { t.classList.remove('stackable'); t.setAttribute('border', '1'); t.setAttribute('cellpadding', '4'); });
  return c;
}
async function exportReportWord(root, name) {
  const c = cleanClone(root); const parts = []; let n = 0;
  for (const im of $$('img', c)) {
    let src = im.getAttribute('src') || ''; if (!src) { im.remove(); continue; }
    if (!/^data:/.test(src)) src = await imgB64(src) || '';
    const m = src.match(/^data:(image\/[\w.+-]+);base64,(.*)$/); if (!m) { im.remove(); continue; }
    const fn = 'img' + (n++) + '.' + (m[1].split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg'));
    parts.push({ fn, mime: m[1], b64: m[2] }); im.setAttribute('src', 'file:///C:/tz/' + fn);
    if (im.classList.contains('rcp-th')) { im.setAttribute('width', '70'); im.setAttribute('height', '90'); } else if (im.closest('.rep-head')) { im.setAttribute('height', '70'); im.removeAttribute('width'); }
  }
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(name)}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>@page Section1{${EXP_OR === 'p' ? 'size:595.3pt 841.9pt;mso-page-orientation:portrait' : 'size:841.9pt 595.3pt;mso-page-orientation:landscape'};margin:28pt 28pt 28pt 28pt}div.Section1{page:Section1}${REPORT_DOC_CSS}</style></head>
  <body dir="rtl"><div class="Section1">${c.innerHTML}</div></body></html>`;
  const B = '----=_NextPart_TZ_' + Date.now(); const wrap = x => x.replace(/.{76}/g, '$&\r\n');
  const u8b64 = str => { const by = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < by.length; i += 8192) bin += String.fromCharCode.apply(null, by.subarray(i, i + 8192)); return btoa(bin); };
  let mht = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///C:/tz/doc.htm\r\n\r\n${wrap(u8b64(html))}\r\n`;
  parts.forEach(p => { mht += `--${B}\r\nContent-Type: ${p.mime}\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///C:/tz/${p.fn}\r\n\r\n${wrap(p.b64)}\r\n`; });
  mht += `--${B}--\r\n`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([mht], { type: 'application/msword' })); a.download = name + '.doc'; a.click();
  toast('✔️ تم تصدير ملف Word');
}
/* ——— PDF ——— */
function exportReportPDF(root, name) {
  const c = cleanClone(root);
  downloadPDF(`<div class="pdf-holder">${c.innerHTML}</div>`, name, EXP_OR !== 'p');
}

/* ——— 🟩 تصدير مباشر إلى Google Sheets (ملف جديد في Drive المجمع، بالتنسيق والروابط الفعالة) ——— */
/* العام الدراسي الحالي: يبدأ من أغسطس — مثل 2026-2027 */
function academicYear(d) { d = d ? parseISO(d) : new Date(); const y = d.getFullYear(); return d.getMonth() >= 7 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
async function exportReportGSheet(root, name, gs) {
  toast('⏳ جاري إنشاء ملف Google Sheets…', 6000);
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const blocks = $$('.report', root); const list = blocks.length ? blocks : [root]; const sheets = [];
  list.forEach((rep, bi) => {
    const meta = $('.rep-meta b', rep); let sn = (list.length > 1 && meta ? meta.textContent : ($('.rep-head h2', rep) || {}).textContent || name) || ('تقرير ' + (bi + 1));
    const W = Math.max(4, ...$$('table', rep).map(gridCols)); const rows = [], styles = [], merges = [];
    const line = (t, st) => { if (!t) return; const row = new Array(W).fill(''); row[0] = t; rows.push(row); styles.push(st); merges.push([rows.length, 1, 1, W]); };
    const table = t => { const occ = new Set(); const r0 = rows.length;
      $$('tr', t).forEach((tr, ri) => { const row = new Array(W).fill(''); let c = 0; const isHead = tr.parentElement.tagName === 'THEAD' || [...tr.children].every(x => x.tagName === 'TH');
        $$('th,td', tr).forEach(td => { while (occ.has(ri + ':' + c)) c++; const rs = +(td.getAttribute('rowspan') || 1), cs = +(td.getAttribute('colspan') || 1);
          let v = richCell(td);
          const rims = $$('img.rcp-th[data-f]', td); if (rims.length === 1 && v && typeof v === 'object') v.img = rims[0].dataset.f; // صورة الإيصال داخل الخلية
          if (typeof v === 'string' && /^=/.test(v)) v = "'" + v;
          if (c < W) row[c] = v;
          for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) if (y || x) occ.add((ri + y) + ':' + (c + x));
          if (rs > 1 || cs > 1) merges.push([r0 + ri + 1, c + 1, rs, cs]); c += cs; });
        rows.push(row); styles.push(isHead ? 'head' : 'body'); });
      rows.push(new Array(W).fill('')); styles.push('gap'); };
    const walk = el => { if (el.nodeType !== 1 || el.classList.contains('no-print')) return; const cl = el.classList;
      if (cl.contains('rep-head')) { line(cellText($('h2', el)), 'title'); $$('.c > div', el).forEach(d => line(cellText(d), 'sub')); return; }
      if (cl.contains('rep-meta')) return line([...el.children].map(cellText).filter(Boolean).join('    ·    ') || cellText(el), 'meta');
      if (cl.contains('kpis')) return line($$('.kpi', el).map(k => cellText($('.t', k)) + ': ' + cellText($('.v', k))).join('    ·    '), 'meta');
      if (el.tagName === 'TABLE') return table(el);
      if (cl.contains('rep-sec') || /^H[1-6]$/.test(el.tagName)) return line(cellText(el), 'sec');
      if (cl.contains('rep-foot')) return line([...el.children].map(cellText).join('          '), 'body');
      if (el.querySelector('table,.rep-head,.rep-meta,.kpis,.rep-sec,h2,h3,h4,.rep-foot')) return [...el.children].forEach(walk);
      const t = cellText(el); if (t) line(t.slice(0, 1500), 'body'); };
    [...rep.children].forEach(walk);
    sheets.push({ name: sn.replace(/[\[\]\*\?\/\\:]/g, ' ').trim().slice(0, 90) || 'تقرير', rows, styles, merges });
  });
  try {
    if (gs && gs.sheet && sheets.length === 1) sheets[0].name = gs.sheet;
    const r = await api('exportSheet', gs && gs.title ? { title: gs.title, sheets, reuse: true } : { title: name + ' — ' + fmtDate(todayISO(), false), sheets });
    if (!r.ok) throw new Error(r.error || 'تعذر الإنشاء');
    const m = modal({ title: '🟩 تم إنشاء ملف Google Sheets', body: `<p>${gs && gs.title ? `حُفظ في ملف العام الدراسي «<b>${esc(gs.title)}</b>» — ${r.reused ? 'حُدِّثت ورقة «' + esc(sheets.length === 1 ? sheets[0].name : 'الكشف') + '» داخله' : 'أُنشئ الملف'}` : 'حُفظ الملف'} في Google Drive الخاص بالمجمع (مجلد «التصدير»). روابط الإيصالات فيه فعّالة: اضغط على «🧾 فتح الإيصال» لفتح الإيصال.</p><a class="btn block" href="${esc(r.url)}" target="_blank">📂 فتح الملف</a>`, foot: false });
    try { window.open(r.url, '_blank'); } catch (e) {}
  } catch (e) { toast('⚠️ ' + e.message); }
}

/* 🔗 إتاحة روابط الإيصالات للعرض والتحميل من أي جهاز (لمن يصله ملف Excel أو Google Sheets) */
async function shareRcpFiles(ids) {
  if (isLocal() || !navigator.onLine) return;
  let done = {}; try { done = JSON.parse(localStorage.getItem('tz_rcp_shared') || '{}'); } catch (e) {}
  const need = [...new Set(ids.filter(f => f && !done[f]))]; if (!need.length) return;
  toast('⏳ تجهيز روابط الإيصالات…', 4000);
  for (let i = 0; i < need.length; i += 150) {
    try { const r = await api('shareReceipts', { ids: need.slice(i, i + 150) }); if (r && r.ok) (r.done || []).forEach(f => done[f] = 1); } catch (e) { console.warn(e); }
  }
  try { localStorage.setItem('tz_rcp_shared', JSON.stringify(done)); } catch (e) {}
}
