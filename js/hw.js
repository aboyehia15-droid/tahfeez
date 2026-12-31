/* ===================== ✍️ قراءة الكتابة باليد (حرف أو رقم) لتصحيحها آلياً =====================
   الشكل الأساسي يُطابَق بخوارزمية سحابة النقاط ($P) مع قوالب مرسومة من خط عربي،
   والنقاط تُعدّ وحدها (عددها وموضعها فوق/تحت) فتُميِّز ب ت ث ن ي، ج ح خ، ع غ … */
const HW = (() => {
  const N = 40;
  // الحرف ← [هيكل الحرف بلا نقاط، عدد النقاط، موضعها]
  const L = { 'ا': ['ا', 0], 'ب': ['ٮ', 1, 'b'], 'ت': ['ٮ', 2, 'a'], 'ث': ['ٮ', 3, 'a'], 'ج': ['ح', 1, 'b'], 'ح': ['ح', 0], 'خ': ['ح', 1, 'a'], 'د': ['د', 0], 'ذ': ['د', 1, 'a'], 'ر': ['ر', 0], 'ز': ['ر', 1, 'a'], 'س': ['س', 0], 'ش': ['س', 3, 'a'], 'ص': ['ص', 0], 'ض': ['ص', 1, 'a'], 'ط': ['ط', 0], 'ظ': ['ط', 1, 'a'], 'ع': ['ع', 0], 'غ': ['ع', 1, 'a'], 'ف': ['ڡ', 1, 'a'], 'ق': ['ڡ', 2, 'a'], 'ك': ['ك', 0], 'ل': ['ل', 0], 'م': ['م', 0], 'ن': ['ٮ', 1, 'a'], 'ه': ['ه', 0], 'و': ['و', 0], 'ي': ['ٮ', 2, 'b'], 'ة': ['ه', 2, 'a'], 'ء': ['ء', 0] };
  const RASM = [...new Set(Object.values(L).map(x => x[0]))].concat(['ں', 'ى', 'ٯ']);
  const MERGE = { 'ں': 'ٮ', 'ى': 'ٮ', 'ٯ': 'ڡ' }; // أشكال متقاربة تُفرَّق بالنقاط
  const DIG = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  const DIG_T = Object.keys(DIG).filter(d => d !== '٠').concat(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  const toAr = d => '٠١٢٣٤٥٦٧٨٩'[DIG[d] != null ? DIG[d] : +d];
  let TPL = null;
  const norm = pts => { let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9; pts.forEach(p => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }); const s = Math.max(maxX - minX, maxY - minY) || 1; const q = pts.map(p => ({ x: (p.x - minX) / s, y: (p.y - minY) / s })); const cx = q.reduce((a, p) => a + p.x, 0) / q.length, cy = q.reduce((a, p) => a + p.y, 0) / q.length; return q.map(p => ({ x: p.x - cx, y: p.y - cy })); };
  // إعادة أخذ عينات متساوية المسافات على طول الخطوط
  function resample(strokes, n) {
    let len = 0; strokes.forEach(s => { for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); });
    const out = []; if (!len) { strokes.forEach(s => s.forEach(p => out.push({ x: p[0], y: p[1] }))); while (out.length && out.length < n) out.push(out[out.length - 1]); return out.slice(0, n); }
    const I = len / (n - 1); let D = 0;
    strokes.forEach(s0 => { const s = s0.map(p => p.slice()); if (!out.length || s.length === 1) out.push({ x: s[0][0], y: s[0][1] });
      for (let i = 1; i < s.length; i++) { const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (D + d >= I && d > 0) { const t = (I - D) / d; const q = [s[i - 1][0] + t * (s[i][0] - s[i - 1][0]), s[i - 1][1] + t * (s[i][1] - s[i - 1][1])]; out.push({ x: q[0], y: q[1] }); s.splice(i, 0, q); D = 0; } else D += d; } });
    while (out.length < n) out.push(out[out.length - 1]); return out.slice(0, n);
  }
  // قالب من رسم الحرف بخط عربي: أخذ نقاط موزعة على جسم الحرف
  function glyphCloud(ch) {
    const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "500 110px Tajawal, 'Noto Naskh Arabic', 'Noto Sans Arabic', 'Geeza Pro', 'Segoe UI', Arial, 'DejaVu Sans', sans-serif"; x.fillText(ch, 80, 85);
    const d = x.getImageData(0, 0, 160, 160).data, px = []; for (let y = 0; y < 160; y += 2) for (let X = 0; X < 160; X += 2) if (d[(y * 160 + X) * 4 + 3] > 120) px.push({ x: X, y });
    if (px.length < 3) return null;
    const pick = [px[0]], dist = px.map(p => Math.hypot(p.x - px[0].x, p.y - px[0].y)); // أبعد نقطة فأبعد: تغطية متساوية
    while (pick.length < N) { let k = 0; for (let i = 1; i < px.length; i++) if (dist[i] > dist[k]) k = i; pick.push(px[k]); for (let i = 0; i < px.length; i++) dist[i] = Math.min(dist[i], Math.hypot(px[i].x - px[k].x, px[i].y - px[k].y)); }
    return norm(pick);
  }
  function templates() { if (TPL) return TPL; TPL = { rasm: RASM.map(r => ({ k: r, c: glyphCloud(r) })).filter(t => t.c), dig: DIG_T.map(d => ({ k: d, c: glyphCloud(d) })).filter(t => t.c) }; return TPL; }
  // مسافة سحابة النقاط ($P)
  function cloudDist(a, b) { const n = a.length, step = Math.floor(Math.pow(n, .5)); let best = Infinity;
    const run = (A, B, s) => { const used = new Array(n).fill(false); let sum = 0, w = n; for (let i = s, k = 0; k < n; k++, i = (i + 1) % n) { let m = Infinity, idx = -1; for (let j = 0; j < n; j++) if (!used[j]) { const d = Math.hypot(A[i].x - B[j].x, A[i].y - B[j].y); if (d < m) { m = d; idx = j; } } used[idx] = true; sum += (1 - (k / n)) * m; } return sum; };
    for (let s = 0; s < n; s += step) best = Math.min(best, run(a, b, s), run(b, a, s)); return best; }
  const parse = w => String(w || '').split('|').filter(Boolean).map(sg => sg.split(' ').map(p => p.split(',').map(Number)));
  const bbox = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  // فصل النقاط (خطوط قصيرة صغيرة) عن جسم الحرف
  function split(strokes) {
    const all = bbox(strokes.flat()); const D = Math.hypot(all.x1 - all.x0, all.y1 - all.y0) || 1;
    const info = strokes.map(s => { const b = bbox(s); const dg = Math.hypot(b.x1 - b.x0, b.y1 - b.y0); let len = 0; for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return { s, b, dg, len }; });
    const big = Math.max(...info.map(i => i.dg)); const dots = info.filter(i => i.dg < Math.max(7, .22 * D) && i.dg < .5 * big), body = info.filter(i => !dots.includes(i));
    return { body: body.map(i => i.s), dots, bodyBox: body.length ? bbox(body.flatMap(i => i.s)) : all };
  }
  function dotsInfo(dots, bb) { let n = 0, above = 0, below = 0; const mid = (bb.y0 + bb.y1) / 2;
    dots.forEach(d => { const w = d.b.x1 - d.b.x0, h = d.b.y1 - d.b.y0; const k = w > 2.4 * Math.max(h, 1.5) && w > 5 ? (w > 4.2 * Math.max(h, 1.5) ? 3 : 2) : 1; /* شرطة = نقطتان، والطويلة جداً = ثلاث */ n += k; const cy = (d.b.y0 + d.b.y1) / 2; if (cy < mid) above += k; else below += k; });
    return { n, pos: n ? (above >= below ? 'a' : 'b') : '' }; }
  const rankRasm = body => { const T = templates(); if (!body.length || !T.rasm.length) return []; const c = norm(resample(body, N)); return T.rasm.map(t => ({ k: MERGE[t.k] || t.k, d: cloudDist(c, t.c) })).sort((a, b) => a.d - b.d).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i); };
  const letterOf = (rasm, di) => { const hit = Object.entries(L).filter(([, v]) => v[0] === rasm && v[1] === di.n && (!v[1] || v[2] === di.pos)); return hit.length ? hit[0][0] : null; };
  // قراءة حرف: يعيد {ch, ok} حيث ok صحيح إن طابق الحرف المتوقع
  function readLetter(w, expected) {
    const st = parse(w); if (!st.length) return null; const { body, dots, bodyBox } = split(st); const di = dotsInfo(dots, bodyBox); const R = rankRasm(body); if (!R.length) return null;
    const exp = String(expected || '').replace(/[\u064B-\u0652\u0670]/g, '').replace(/[أإآ]/g, 'ا')[0]; const E = L[exp];
    let ch = letterOf(R[0].k, di); if (!ch) { const alt = R.slice(0, 5).find(x => letterOf(x.k, di)); ch = alt ? letterOf(alt.k, di) : R[0].k; } // الشكل الذي تناسبه النقاط
    // تسامح يسير مع خط الصغار: الشكل المتوقع ضمن أقرب ثلاثة أشكال والنقاط مطابقة تماماً
    if (E && ch !== exp && R.slice(0, 3).some(x => x.k === E[0]) && E[1] === di.n && (!E[1] || E[2] === di.pos)) ch = exp;
    // قبول الكتابة القريبة من شكل الحرف: الشكل المتوقع قريب من أفضل شكل، والنقاط قريبة (نقطة زائدة أو ناقصة، أو في غير موضعها)
    let near = false;
    if (E && ch !== exp) { const i = R.findIndex(x => x.k === E[0]); const dE = i >= 0 ? R[i].d : Infinity, d0 = R[0].d; // ما كان قريباً من شكل الحرف الأساسي بأي صورة يُقبل (لا يُحاسَب الطفل على النقاط ولا على إتقان الشكل)
      const shapeNear = i >= 0 && (i <= 4 || dE <= d0 * 1.5);
      if (shapeNear) near = true; }
    return { ch: near ? exp : ch, ok: !!exp && (ch === exp || near), near, dots: di };
  }
  // عدد الرؤوس العليا (٢ له رأسان، و٣ له ثلاثة)
  function tops(strokes, b) { const h = b.y1 - b.y0 || 1, c = []; strokes.forEach(s => s.forEach((p, i) => { const a = s[i - 1], z = s[i + 1]; if ((!a || p[1] <= a[1]) && (!z || p[1] <= z[1]) && p[1] < b.y0 + .5 * h) c.push(p); }));
    const m = []; c.forEach(p => { if (!m.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 8)) m.push(p); }); return m.length; }
  // قراءة عدد (رقم أو أكثر): تُجمع الخطوط في أرقام حسب مواضعها أفقياً
  function readNumber(w, expected) {
    const st = parse(w); if (!st.length) return null; const T = templates();
    const items = st.map(s => ({ s, b: bbox(s) })).sort((a, b) => a.b.x0 - b.b.x0); const groups = [];
    items.forEach(it => { const g = groups[groups.length - 1]; if (g && it.b.x0 <= g.b.x1 + 2) { g.s.push(it.s); g.b = { x0: Math.min(g.b.x0, it.b.x0), x1: Math.max(g.b.x1, it.b.x1), y0: Math.min(g.b.y0, it.b.y0), y1: Math.max(g.b.y1, it.b.y1) }; } else groups.push({ s: [it.s], b: Object.assign({}, it.b) }); });
    const H = Math.max(...groups.map(g => g.b.y1 - g.b.y0), 1);
    const cand = [];
    const digits = groups.map(g => { const gw = g.b.x1 - g.b.x0, gh = g.b.y1 - g.b.y0; if (Math.max(gw, gh) < .3 * H || Math.max(gw, gh) < 5) { cand.push([{ k: '٠', d: 0 }]); return '٠'; } if (gw < .25 * gh && g.s.length === 1) { cand.push([{ k: '١', d: 0 }]); return '١'; } const c = norm(resample(g.s, N)); const r = T.dig.map(t => ({ k: toAr(t.k), d: cloudDist(c, t.c) })).sort((a, b) => a.d - b.d).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i); cand.push(r); let k = r.length ? r[0].k : '؟'; if (k === '٢' || k === '٣') k = tops(g.s, g.b) >= 3 ? '٣' : '٢'; return k; });
    const val = digits.join(''); const exp = String(expected || '').replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/[^٠-٩]/g, '');
    // قبول الرقم القريب من الشكل الصحيح: الرقم المتوقع بين أقرب ثلاثة أشكال أو قريب جداً من أفضلها
    let near = false;
    const CLOSE = { '٢': '٣', '٣': '٢', '٠': '٥', '٥': '٠' }; // أشكال متقاربة في خط الصغار
    const okDigit = (e, got, r, g) => { if (got === e || CLOSE[e] === got) return true; const j = (r || []).findIndex(x => x.k === e); if (j < 0) return e === '١' && g && (g.b.x1 - g.b.x0) < .6 * (g.b.y1 - g.b.y0); return j <= 1 || r[j].d <= r[0].d * 1.35; };
    if (exp && val !== exp && exp.length === digits.length) near = [...exp].every((e, i) => okDigit(e, digits[i], cand[i], groups[i]));
    // رقم واحد كتبه الطفل بخطوط متفرقة: يُقرأ كله شكلاً واحداً
    if (exp && !near && val !== exp && exp.length === 1 && digits.length > 1) { const all = st; const b = bbox([].concat(...all)); const c = norm(resample(all, N)); const r = T.dig.map(t => ({ k: toAr(t.k), d: cloudDist(c, t.c) })).sort((a, x) => a.d - x.d).filter((x, i, a) => a.findIndex(y => y.k === x.k) === i); near = okDigit(exp, r[0] && r[0].k, r, { b, s: all }); }
    return { ch: near ? exp : val, ok: !!exp && (val === exp || near), near };
  }
  return { readLetter, readNumber, templates };
})();
