/* ===================== الاختبارات: الكتب، أنواع الأسئلة، التوليد، النماذج ===================== */
const EXAM_KINDS = { level: 'اختبار تقييم مستوى', monthly: 'اختبار شهري', term1: 'اختبار الفصل الدراسي الأول', term2: 'اختبار الفصل الدراسي الثاني' };
const EXAM_KIND_ICON = { level: '🧭', monthly: '🗓️', term1: '📘', term2: '📗' };
const DEFAULT_SCALE = [{ min: 90, label: 'ممتاز' }, { min: 80, label: 'جيد جداً' }, { min: 65, label: 'جيد' }, { min: 50, label: 'مقبول' }, { min: 0, label: 'يحتاج متابعة' }];
const REPORT_SHOW = [['mark', 'الدرجة'], ['pct', 'النسبة'], ['grade', 'التقدير'], ['rank', 'الترتيب'], ['notes', 'الملاحظات'], ['qdetail', 'درجات الأسئلة'], ['quran', 'أخطاء القرآن'], ['media', 'التسجيلات وأوراق الإجابة'], ['paper', 'نموذج الاختبار'], ['errs', 'أخطاء الطالب']];
const examScale = () => (S.settings.examScale && S.settings.examScale.length ? S.settings.examScale : DEFAULT_SCALE).slice().sort((a, b) => b.min - a.min);
function examGrade(pct) { if (pct == null || isNaN(pct)) return ''; return (examScale().find(x => pct >= x.min) || {}).label || ''; }
function gradeColor(pct) { return pct >= 90 ? '#2c8a4b' : pct >= 80 ? '#4aa35c' : pct >= 65 ? '#d9a21b' : pct >= 50 ? '#e8913a' : '#d1495b'; }
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const toAr = n => String(n).replace(/\d/g, d => AR_D[d]);
const fromAr = s => +String(s).replace(/[٠-٩]/g, d => AR_D.indexOf(d));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let GEN_MAP = null, GEN_LI = null; // لمعرفة الدرس/السورة الذي جاء منه السؤال (لترتيب الأسئلة)
const pick = a => { const r = a[Math.floor(Math.random() * a.length)]; if (GEN_MAP) { if (r && typeof r === 'object' && r._li != null) GEN_LI = r._li; else if (GEN_LI == null && GEN_MAP.has(r)) GEN_LI = GEN_MAP.get(r); } return r; };
const sample = (a, n) => shuffle(a).slice(0, n);
const r05 = x => Math.round(x * 2) / 2;

/* ——— الكتب المتاحة للاختبار ——— */
function examBooks(cids) {
  const f = features(); const B = []; const allow = cids === undefined ? null : new Set(subjectsOf(cids));
  if (f.quran) B.push({ id: 'quran', name: 'القرآن الكريم', icon: '📖', kind: 'quran', groups: JUZ_LIST.map(j => ({ name: j.name, lessons: j.surahs.map(n => ({ key: 's' + n, t: 'سورة ' + Q.names[n - 1], s: n })) })) });
  if (f.noor) B.push({ id: 'noor', name: 'القاعدة النورانية', icon: '🔤', kind: 'noor', groups: [{ name: '', lessons: NOORANIA.map((l, i) => ({ key: 'n' + (i + 1), t: l.title, items: l.items })) }] });
  if (f.zad) B.push({ id: 'zad', name: 'زاد الطفل المسلم', icon: '🌸', kind: 'zad', groups: zadCurriculum().map(c => ({ name: c.icon + ' ' + c.name, lessons: c.items.map((it, i) => ({ key: c.id + '_' + i, t: it, cat: c.id })) })) });
  curricula().forEach(c => {
    const kind = c.lessons.some(l => /^حرف\s/.test(l.t)) ? 'letters' : c.lessons.some(l => /^الرقم\s/.test(l.t)) ? 'numbers' : 'custom';
    B.push({ id: c.id, name: c.name, icon: c.icon, kind, groups: [{ name: '', lessons: c.lessons.map((l, i) => ({ key: 'l' + (i + 1), t: l.t, items: l.items, p: l.p })) }] });
  });
  return allow ? B.filter(b => allow.has(b.id)) : B;
}
const bookById = id => examBooks().find(b => b.id === id);
const bookLessons = b => b.groups.flatMap(g => g.lessons);

const QTYPES = {
  quran: [['full', 'تسميع السورة كاملة', 'oral'], ['recite', 'تسميع من موضع', 'oral'], ['complete', 'أكمل الآية', 'written'], ['next', 'اذكر الآية التالية', 'oral'], ['which', 'اختر اسم السورة', 'written'], ['order', 'رتّب السور حسب المصحف', 'written'], ['ayat', 'كم عدد آيات السورة؟', 'written']],
  noor: [['read', 'اقرأ ما يلي', 'oral'], ['circle', 'ضع دائرة حول ما يُطلب', 'written'], ['dictate', 'إملاء: اكتب ما تسمع', 'written']],
  zad: [['oral', 'أجب / سمّع شفهياً', 'oral'], ['mcq', 'اختر الإجابة الصحيحة', 'written'], ['tf', 'ضع ✓ أو ✗', 'written'], ['complete', 'أكمل الحديث أو الذكر', 'written']],
  letters: [['pic', 'صِل الصورة بالحرف الذي تبدأ به', 'written'], ['picfirst', 'انظر إلى الصورة واكتب الحرف الأول', 'written'], ['first', 'اكتب الحرف الأول من الكلمة', 'written'], ['circle', 'ضع دائرة حول الحرف', 'written'], ['match', 'صِل الحرف بالكلمة', 'written'], ['dictate', 'اكتب الحرف الذي تسمعه', 'written'], ['say', 'انطق الحرف بالحركات', 'oral']],
  numbers: [['picnum', 'صِل الصورة بالرقم', 'written'], ['count', 'عُدّ واكتب العدد', 'written'], ['write', 'اكتب الرقم', 'written'], ['match', 'صِل الرقم بالكمية', 'written'], ['seq', 'أكمل التسلسل', 'written'], ['big', 'ضع دائرة حول العدد الأكبر', 'written'], ['say', 'اقرأ الرقم', 'oral']],
  custom: [['oral', 'سؤال شفهي', 'oral'], ['written', 'سؤال تحريري', 'written'], ['tf', 'ضع ✓ أو ✗', 'written']]
};
const qtypeInfo = (kind, t) => (QTYPES[kind] || []).find(x => x[0] === t) || [t, t, 'written'];
const EMO = ['⭐', '🍎', '🌙', '🐟', '🌸', '⚽', '🎈', '🍌'];
/* صور كلمات كتب الحروف (رموز ملوّنة تعمل بلا إنترنت وتُطبع) */
const WORD_EMO = { 'اقصى': '🕌', 'اذن': '👂', 'ابرة': '🪡', 'بيت': '🏠', 'برتقال': '🍊', 'تاج': '👑', 'تفاحة': '🍎', 'ثوب': '👕', 'ثياب': '👔', 'ثوم': '🧄', 'جرس': '🔔', 'جسر': '🌉', 'جمل': '🐫', 'حبل': '🪢', 'حصان': '🐎', 'خلاط': '🥤', 'خروف': '🐑', 'دراجة': '🚲', 'دب': '🐻', 'ذرة': '🌽', 'راية': '🚩', 'زهرة': '🌼', 'زرافة': '🦒', 'ساعة': '⏰', 'سمكة': '🐟', 'شجرة': '🌳', 'صاروخ': '🚀', 'صندوق': '📦', 'ضرس': '🦷', 'ضروس': '🦷', 'ضفدع': '🐸', 'طائرة': '✈️', 'ظرف': '✉️', 'ظفر': '💅', 'علم': '🏳️', 'عش': '🪺', 'عنب': '🍇', 'غسالة': '🧺', 'غصن': '🌿', 'غيمة': '☁️', 'فراولة': '🍓', 'فيل': '🐘', 'قلم': '✏️', 'قران': '📖', 'قطار': '🚂', 'كعبة': '🕋', 'كرة': '⚽', 'لبن': '🥛', 'ليمون': '🍋', 'مسجد': '🕌', 'مقص': '✂️', 'موز': '🍌', 'نخلة': '🌴', 'نجوم': '⭐', 'نار': '🔥', 'هرم': '🔺', 'هدهد': '🐦', 'هاتف': '📱', 'وردة': '🌹', 'ورود': '💐', 'يوسفي': '🍊', 'يد': '✋', 'ارنب': '🐇', 'بطة': '🦆', 'ثعلب': '🦊' };
const normW = w => String(w || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').trim();
const picOf = w => WORD_EMO[normW(w)] || '';
/* كلمات الدرس التي لها صورة وتبدأ بحرف الدرس */
function letterWords(l, x) { const W = [x.word].concat((l.items || []).filter(it => !/[«①②③④:()]|تحليل|كتابة|اختر|أكمل|حلّل/.test(it) && it.trim().split(/\s+/).length === 1)); return W.filter((w, i, a) => a.indexOf(w) === i && picOf(w) && normW(w)[0] === normW(x.letter)[0]).map(w => ({ w, pic: picOf(w) })); }

/* ——— توليد الأسئلة ——— */
function letterInfo(l) { const m = String(l.t).match(/^حرف\s+(\S+)\s*\((.+?)\)\s*—\s*(.+)$/); return m ? { name: m[1], letter: m[2], word: m[3].trim() } : null; }
function numberInfo(l) { const m = String(l.t).match(/^الرقم\s+(\S+)\s*—\s*(.+)$/); return m ? { n: fromAr(m[1]), ar: m[1], word: m[2].trim() } : null; }
/* أسئلة بند من «زاد الطفل» من محتواه: [{q, a, full?, lead?}] */
function zadItemQAs(l, ZL) {
  const t0 = String(l.t).replace(/^[٠-٩0-9]+\.\s*/, '').trim(); const B = window.ZAD_QA || {}; const out = [];
  const add = arr => (arr || []).forEach(([q, a]) => out.push({ q, a }));
  if (l.cat === 'zadact') { const m = /العقيدة|التوحيد/.test(t0) ? ['aqeedah'] : /الأحاديث|الحديث/.test(t0) ? ['hadith'] : /الذكر|الأذكار/.test(t0) ? ['azkar'] : ['aqeedah', 'hadith', 'azkar']; return ZL.filter(y => m.includes(y.cat)).flatMap(y => zadItemQAs(y, ZL)); }
  if (t0.includes('؟')) { const i = t0.indexOf('؟'); out.push({ q: t0.slice(0, i + 1).trim(), a: t0.slice(i + 1).replace(/^\s*[—–-]\s*/, '').trim() }); }
  if (l.cat === 'hadith') { const matn = t0.includes(':') ? t0.slice(t0.indexOf(':') + 1).trim() : t0; add(B[matn]); out.push({ q: `سمّع ${t0.includes(':') ? t0.slice(0, t0.indexOf(':')) : 'الحديث'}: «${matn.split(/\s+/).slice(0, 2).join(' ')} …»`, a: matn, full: matn, lead: 'أكمل الحديث: قال رسول الله ﷺ' }); }
  else if (l.cat === 'azkar') { const k = t0.split(':')[0].replace(/\s*\(.*?\)\s*/g, '').trim(); const zk = t0.includes(':') ? t0.slice(t0.indexOf(':') + 1).trim() : ''; add(B[k]); if (zk) out.push({ q: (B[k] && B[k][0] ? B[k][0][0] : 'سمّع الذكر: ' + k), a: zk, full: zk, lead: 'أكمل الذكر' }); }
  else add(B[t0]);
  if (!out.length) out.push({ q: (l.cat === 'adab' || l.cat === 'fiqh' ? 'اذكر ' : '') + t0 + (/[؟.]$/.test(t0) ? '' : '.'), a: '' });
  return out.filter((v, i, a2) => a2.findIndex(y => y.q === v.q && y.a === v.a) === i);
}
function zadQA(it) { const i = it.indexOf('؟'); return i > 0 ? { q: it.slice(0, i + 1).trim(), a: it.slice(i + 1).trim() } : null; }
function genQuestions(sub) {
  const b = bookById(sub.book); if (!b) return [];
  const L = bookLessons(b).filter(l => (sub.lessons || []).includes(l.key));
  if (!L.length) return [];
  const out = []; const used = new Set();
  // لا تكرار: السؤال المكرر (ولو بترتيب خيارات مختلف) لا يُضاف، وإذا نفدت الأسئلة المختلفة يُكتفى بما وُجد
  const usedP = new Set(); const pk = pairCore;
  GEN_MAP = new Map(); L.forEach((l, i) => { GEN_MAP.set(l, i); if (l.s) GEN_MAP.set(l.s, i); });
  /* التنوع: لا يتكرر نفس الحرف أو الرقم أو الكلمة في أكثر من سؤال، وتتوزع الأسئلة على الدروس المختارة بالتساوي قدر الإمكان */
  const LC = new Array(L.length).fill(0), focus = new Set(), focusP = new Set();
  const fN = v => String(v == null ? '' : v).replace(/\p{Extended_Pictographic}|\uFE0F|\u200D|[\u064B-\u0652\u0670\u0640\s،,.:؟?!«»()×x*]/gu, '');
  const fToks = q => { const t = []; const add = v => { const x = fN(v); if (x && x.length <= 4) t.push(x); }; if (q.answer != null && !q.tf) { add(q.answer); add(String(q.answer).trim().split(/[\s(—←]+/)[0]); } if (q.bigText) add(q.bigText); const m = String(q.text || '').match(/[:：]\s*([\u0660-\u06690-9]{1,3})\s*$/); if (m) add(m[1]); return [...new Set(t)]; };
  const pToks = q => { const t = []; (q.pairs || []).forEach(p => p.forEach(v => { const x = fN(v); if (x && x.length <= 4) t.push(x); })); return t; };
  const uniq = (fn, tries = 160) => { for (let i = 0; i < tries; i++) { GEN_LI = null; const q = fn(); if (!q) continue; q._li = GEN_LI; const k = qKey(q); if (used.has(k)) continue;
      const strict = i < tries * 0.7, ft = fToks(q), pt = pToks(q);
      if (strict && L.length > 1 && q._li != null && LC[q._li] > Math.min(...LC)) continue; // من الدرس الأقل أسئلة أولاً
      if (strict && ft.some(x => focus.has(x))) continue; // لا سؤالين على نفس الحرف أو الرقم
      if (i < tries * 0.35 && (ft.some(x => focusP.has(x)) || pt.some(x => focus.has(x)))) continue; // وتجنّب ما جاء في أسئلة «صِل» أيضاً قدر الإمكان
      if (q.pairs) { const ov = q.pairs.filter(p => usedP.has(pk(p))).length; if (ov * 2 > q.pairs.length) continue; q.pairs.forEach(p => usedP.add(pk(p))); } // «صِل» لا تتكرر عناصرها
      if (q.items && q.items.length > 2 && q.type !== 'order') { const ik = v => 'i|' + String(v).replace(/[\u064B-\u0652\u0670\s]/g, ''); const ov = q.items.filter(v => usedP.has(ik(v))).length; if (ov * 2 > q.items.length) continue; q.items.forEach(v => usedP.add(ik(v))); }
      if (q._li != null) LC[q._li]++; ft.forEach(x => focus.add(x)); pt.forEach(x => focusP.add(x)); used.add(k); return q; } return null; };
  Object.entries(sub.types || {}).forEach(([type, cfg]) => {
    for (let i = 0; i < (+cfg.count || 0); i++) {
      const q = uniq(() => genOne(b, type, L));
      if (q) out.push(Object.assign({ id: uid('q'), type, mode: qtypeInfo(b.kind, type)[2], mark: +cfg.mark || 1 }, q));
    }
  });
  GEN_MAP = null;
  // ترتيب الأسئلة: حسب ترتيب الدروس والسور (القرآن: الفاتحة ثم الناس فالفلق…) أو عشوائي
  if (sub.order === 'rand') return shuffle(out);
  if (sub.order === 'seq') return out.map((q, i) => [q, i]).sort((a, b2) => ((a[0]._li ?? 1e9) - (b2[0]._li ?? 1e9)) || a[1] - b2[1]).map(x => x[0]);
  return out;
}
const pairCore = p => p.map(v => String(v).replace(/\p{Extended_Pictographic}|\uFE0F|\u200D|\s/gu, '')).join('');
/* مفتاح السؤال لمنع التكرار: نصه وصورته ومحتواه بغض النظر عن ترتيب الخيارات */
function qKey(q) { const n = v => String(v == null ? '' : v).replace(/[\u064B-\u0652\u0670\u0640\s]/g, ''); const srt = a => (a || []).map(x => n(Array.isArray(x) ? x.join('↔') : x)).sort().join('،');
  if (q.base) return 'b|' + n(q.base); // السؤال نفسه بصيغة أخرى (صح/خطأ، اختيار) يُعد تكراراً
  if (q.opts) return 'o|' + n(q.text) + '|' + n(q.emo) + '|' + n(q.answer); // نفس السؤال بخيارات مختلفة = تكرار
  if (q.pairs) return 'p|' + n(q.text) + '|' + srt(q.pairs.map(pairCore)); // نفس مجموعة الحروف/الأرقام = تكرار ولو اختلفت الصور
  return [n(q.text), n(q.bigText), n(q.answer), srt(q.items), (q.seq || []).map(n).join(','), q.s ? q.s + ':' + (q.a1 || '') : ''].join('|'); }
function genOne(b, type, L) {
  const k = b.kind;
  if (k === 'quran') {
    const surs = L.map(l => l.s);
    const s = pick(surs); const c = Q.count(s); const txt = ayahTextAvailable(s);
    if (type === 'full') return { text: `سمّع سورة ${Q.names[s - 1]} كاملة (${toAr(c)} ${c > 10 ? 'آية' : 'آيات'})`, answer: `سورة ${Q.names[s - 1]} من آية ١ إلى ${toAr(c)}`, s, a1: 1, a2: c };
    if (type === 'recite') { const a = 1 + Math.floor(Math.random() * Math.max(1, c - 2)); const a2 = Math.min(c, a + Math.max(2, Math.min(5, Math.round(c / 3)))); return { text: `سمّع من قوله تعالى: ﴿${txt ? txt[a - 1].split(' ').slice(0, 4).join(' ') : ''}…﴾ (سورة ${Q.names[s - 1]} آية ${toAr(a)})`, answer: `سورة ${Q.names[s - 1]} من آية ${toAr(a)} إلى ${toAr(a2)}`, s, a1: a, a2 }; }
    if (type === 'complete' && txt) { let a = 1 + Math.floor(Math.random() * c); const w = txt[a - 1].split(' '); if (w.length < 4 && c > 1) { a = a < c ? a + 1 : a - 1; } const ww = txt[a - 1].split(' '); const cut = Math.max(2, Math.ceil(ww.length / 2)); return { text: `أكمل قوله تعالى: ﴿${ww.slice(0, cut).join(' ')} …………………﴾`, answer: ww.slice(cut).join(' ') || '—', s, a1: a, quranText: true }; }
    if (type === 'next' && txt && c > 1) { const a = 1 + Math.floor(Math.random() * (c - 1)); return { text: `ما الآية التي تلي قوله تعالى: ﴿${txt[a - 1]}﴾؟`, answer: txt[a], s, a1: a + 1, quranText: true }; }
    if (type === 'which' && txt) { const a = 1 + Math.floor(Math.random() * c); const others = sample(surs.filter(x => x !== s).concat(JUZ_LIST[1].surahs.filter(x => x !== s && !surs.includes(x))), 2); return { text: `في أي سورة وردت هذه الآية: ﴿${txt[a - 1].split(' ').slice(0, 6).join(' ')}…﴾؟`, opts: shuffle([Q.names[s - 1]].concat(others.map(o => Q.names[o - 1]))), answer: Q.names[s - 1], s, a1: a }; }
    if (type === 'order') { const set = sample(surs.length >= 3 ? surs : surs.concat(JUZ_LIST[1].surahs.filter(x => !surs.includes(x))), Math.min(4, Math.max(3, surs.length))); const order = set.slice().sort((a, b2) => a - b2); return { text: 'رتّب السور التالية حسب ترتيبها في المصحف (اكتب ١، ٢، ٣…):', items: shuffle(set.map(x => Q.names[x - 1])), answer: order.map(x => Q.names[x - 1]).join(' ← ') }; }
    if (type === 'ayat') { const opts = shuffle([c, c + 2, Math.max(3, c - 3)].filter((v, i, a) => a.indexOf(v) === i)).map(toAr); return { text: `كم عدد آيات سورة ${Q.names[s - 1]}؟`, opts, answer: toAr(c) }; }
    return { text: `سمّع سورة ${Q.names[s - 1]}`, answer: `سورة ${Q.names[s - 1]} كاملة`, s, mode: 'oral' };
  }
  if (k === 'noor') {
    const l = pick(L); const items = l.items.filter(x => x && x.length <= 12);
    if (type === 'read') { const n = Math.min(6, items.length); const set = sample(items, n); return { text: `اقرأ (${l.t.split(' - ').slice(1).join(' - ') || l.t}):`, big: set, answer: set.join(' — ') }; }
    if (type === 'circle') { const t = pick(items); const opts = shuffle([t].concat(sample(items.filter(x => x !== t), 3))); return { text: `ضع دائرة حول: «${t}»`, opts, answer: t, bigOpts: true }; }
    const t = pick(items); return { text: 'اكتب ما يمليه عليك المعلم:', answer: t, dictate: t, lines: 1 };
  }
  if (k === 'zad') {
    const ZL = bookLessons(bookById('zad'));
    const qas = L.flatMap((l, li) => zadItemQAs(l, ZL).map(x => Object.assign({ cat: l.cat, _li: li }, x))); if (!qas.length) return null;
    const bank = ZL.flatMap(l => zadItemQAs(l, ZL).map(x => Object.assign({ cat: l.cat }, x))).filter(x => x.a && !x.full);
    const withA = qas.filter(x => x.a && !x.full); const x = pick(type === 'oral' ? qas : withA.length ? withA : qas); if (GEN_MAP) GEN_LI = x._li;
    const dis = n => { const same = bank.filter(y => y.a !== x.a && y.cat === x.cat && y.a.length < 70); const any = bank.filter(y => y.a !== x.a && y.a.length < 70); return sample((same.length >= n ? same : any).map(y => y.a).filter((v, i, a2) => a2.indexOf(v) === i), n); };
    if (type === 'mcq' && x.a && x.a.length < 90) return { text: x.q, opts: shuffle([x.a].concat(dis(2))), answer: x.a, base: x.q };
    if (type === 'tf' && x.a) { const right = Math.random() < .5; const w = dis(1)[0]; return { text: `${x.q} ${right || !w ? x.a : w}`, answer: right || !w ? '✓' : '✗', tf: true, base: x.q }; }
    if (type === 'complete') { const c = qas.filter(y => y.full && y.full.split(/\s+/).length >= 2); const c2 = qas.filter(y => !y.full && y.a && y.a.split(/\s+/).length >= 4);
      if (c.length) { const y = pick(c); if (GEN_MAP) GEN_LI = y._li; const ww = y.full.split(/\s+/); const cut = Math.max(1, Math.ceil(ww.length / 2)); return { text: `${y.lead}: «${ww.slice(0, cut).join(' ')} …»`, answer: ww.slice(cut).join(' '), lines: 1 }; }
      if (c2.length) { const y = pick(c2); if (GEN_MAP) GEN_LI = y._li; const ww = y.a.split(/\s+/); const cut = Math.ceil(ww.length / 2); return { text: `${y.q} أكمل الإجابة: «${ww.slice(0, cut).join(' ')} …»`, answer: ww.slice(cut).join(' '), lines: 1 }; } }
    return { text: x.q, answer: x.a || '', base: x.q };
  }
  if (k === 'letters') {
    const infos = L.map((l, li) => { const i = letterInfo(l); return i ? Object.assign(i, { _li: li }) : null; }).filter(Boolean); if (!infos.length) return null; const x = pick(infos);
    const all = bookLessons(b).map(letterInfo).filter(Boolean);
    const withPics = L.map((l, li) => { const i = letterInfo(l); return i ? Object.assign(i, { words: letterWords(l, i), _li: li }) : null; }).filter(y => y && y.words.length);
    const allPics = bookLessons(b).map(l => { const i = letterInfo(l); return i ? Object.assign(i, { words: letterWords(l, i) }) : null; }).filter(y => y && y.words.length);
    if (type === 'pic' && withPics.length) { const set = sample(withPics.length >= 3 ? withPics : withPics.concat(sample(allPics.filter(y => !withPics.some(z => z.letter === y.letter)), 3 - withPics.length)), Math.min(4, Math.max(3, withPics.length))).map(y => Object.assign({}, y, { ww: pick(y.words) })); return { text: 'صِل الصورة بالحرف الذي تبدأ به:', pairs: set.map(y => [y.ww.pic, y.letter]), right: shuffle(set.map(y => y.letter)), answer: set.map(y => y.ww.w + ' ← ' + y.letter).join('، '), picPairs: true }; }
    if ((type === 'picfirst' || type === 'pic') && withPics.length) { const y = pick(withPics); const ww = pick(y.words); return { text: 'انظر إلى الصورة واكتب الحرف الأول من اسمها:', emo: ww.pic, answer: y.letter + ' (' + ww.w + ')', box: true }; }
    if (type === 'first') { const ww = picOf(x.word); return { text: `اكتب الحرف الأول من كلمة: «${x.word}»`, emo: ww || undefined, answer: x.letter, box: true }; }
    if (type === 'circle') return { text: `ضع دائرة حول حرف ${x.name}:`, opts: shuffle([x.letter].concat(sample(all.filter(y => y.letter !== x.letter).map(y => y.letter), 3))), answer: x.letter, bigOpts: true };
    if (type === 'match') { const set = sample(infos.length >= 3 ? infos : all, Math.min(4, Math.max(3, infos.length))); return { text: 'صِل الحرف بالكلمة التي تبدأ به:', pairs: set.map(y => [y.letter, (picOf(y.word) ? picOf(y.word) + ' ' : '') + y.word]), right: shuffle(set.map(y => (picOf(y.word) ? picOf(y.word) + ' ' : '') + y.word)), picPairs: true, answer: set.map(y => y.letter + ' ← ' + y.word).join('، ') }; }
    if (type === 'dictate') return { text: 'اكتب الحرف الذي يمليه المعلم:', dictate: 'حرف ' + x.name, answer: x.letter, box: true };
    return { text: `انطق: ${x.letter}َ  ${x.letter}ُ  ${x.letter}ِ`, answer: `${x.letter} بالفتح والضم والكسر` };
  }
  if (k === 'numbers') {
    const infos = L.map((l, li) => { const i = numberInfo(l); return i ? Object.assign(i, { _li: li }) : null; }).filter(Boolean); if (!infos.length) return null; const x = pick(infos); const n = x.n;
    if (type === 'picnum') { const set = sample((infos.length >= 3 ? infos : infos.concat(bookLessons(b).map(numberInfo).filter(y => y && y.n <= 10 && !infos.some(z => z.n === y.n)))).filter(y => y.n >= 1 && y.n <= 10), Math.min(4, Math.max(3, infos.length))); const em = sample(EMO, set.length); return { text: 'صِل الصورة بالرقم المناسب:', pairs: set.map((y, i) => [em[i].repeat(y.n), toAr(y.n)]), right: shuffle(set.map(y => toAr(y.n))), answer: set.map((y, i) => em[i] + '×' + toAr(y.n)).join('، '), picPairs: true }; }
    if (type === 'count') { const e = pick(EMO); return { text: 'عُدّ واكتب العدد:', emo: e.repeat(n), answer: toAr(n), box: true }; }
    if (type === 'write') return { text: `اكتب الرقم: (${x.word})`, emo: n <= 10 ? pick(EMO).repeat(n) : undefined, answer: toAr(n), box: true };
    if (type === 'match') { const set = sample(infos.length >= 3 ? infos : bookLessons(b).map(numberInfo).filter(y => y && y.n <= 10), Math.min(4, Math.max(3, infos.length))); const e = pick(EMO); return { text: 'صِل الرقم بالكمية المناسبة:', pairs: set.map(y => [toAr(y.n), e.repeat(y.n)]), right: shuffle(set.map(y => e.repeat(y.n))), answer: set.map(y => toAr(y.n)).join('، ') }; }
    if (type === 'seq') { const st = Math.max(1, n - 1 - Math.floor(Math.random() * 2)); const arr = [st, st + 1, st + 2, st + 3]; const hole = arr.indexOf(n) >= 0 ? arr.indexOf(n) : 2; return { text: 'أكمل التسلسل:', seq: arr.map((v, i) => i === hole ? null : toAr(v)), answer: toAr(arr[hole]) }; }
    if (type === 'big') { const o = sample(infos.map(y => y.n).concat([1, 2, 3, 4, 5, 6, 7, 8, 9]).filter((v, i, a) => a.indexOf(v) === i && v !== n), 2).concat([n]); return { text: 'ضع دائرة حول العدد الأكبر:', opts: shuffle(o.map(toAr)), answer: toAr(Math.max(...o)), bigOpts: true }; }
    return { text: `اقرأ الرقم: ${toAr(n)}`, answer: x.word, bigText: toAr(n) };
  }
  // منهج مضاف
  const l = pick(L); const it = pick(l.items || [l.t]);
  if (type === 'tf') return { text: `${it} (${l.t})`, answer: '✓', tf: true };
  if (type === 'written') return { text: `اكتب عن: ${it} — ${l.t}`, answer: it, lines: 2 };
  return { text: `${l.t}: ${it}`, answer: it };
}

/* ——— ورقة الاختبار ——— */
function examTotals(ex) { (ex.subjects || []).forEach(s => s.total = s.itemsMode ? +s.itemsTotal || 0 : s.genTotal != null && !(s.questions || []).length ? +s.genTotal || 0 : r05((s.questions || []).reduce((a, q) => a + (+q.mark || 0), 0))); ex.total = r05((ex.subjects || []).reduce((a, s) => a + s.total, 0)); return ex.total; }
function qHTML(q, n, ans, b, got) {
  const A = v => ans ? `<span class="ans">${esc(v)}</span>` : '';
  const mk = got != null && got !== '' ? `<span class="qmark" style="color:${+got >= q.mark ? '#2c8a4b' : +got > 0 ? '#d9a21b' : '#d1495b'};font-weight:800">(${toAr(got)} من ${toAr(q.mark)})</span>` : `<span class="qmark">(${toAr(q.mark)} ${q.mark > 2 || q.mark < 1 ? 'درجات' : 'درجة'})</span>`;
  let body = '';
  if (q.big) body += `<div class="qbig">${q.big.map(x => `<span>${esc(x)}</span>`).join('')}</div>`;
  if (q.bigText) body += `<div class="qbig"><span style="font-size:40px">${esc(q.bigText)}</span></div>`;
  if (q.emo) body += `<div class="qemo">${q.emo}</div>`;
  if (q.opts) body += `<div class="qopts ${q.bigOpts ? 'big' : ''}">${q.opts.map(o => `<span class="${ans && o === q.answer ? 'ok' : ''}">${esc(o)}</span>`).join('')}</div>`;
  if (q.items) body += `<div class="qorder">${q.items.map(o => `<span><i class="obox">${ans ? toAr(q.answer.split(' ← ').indexOf(o) + 1) : ''}</i> ${esc(o)}</span>`).join('')}</div>`;
  if (q.pairs) body += `<table class="qmatch${q.picPairs ? ' pics' : ''}"><tr>${'<td></td>'.repeat(0)}</tr>${q.pairs.map((p, i) => `<tr><td class="l">${esc(p[0])} <i class="dot"></i></td><td class="gap">${ans ? '← ' + esc(p[1]) : ''}</td><td class="rr"><i class="dot"></i> ${esc(q.right[i])}</td></tr>`).join('')}</table>`;
  if (q.seq) body += `<div class="qseq">${q.seq.map(v => v == null ? `<i class="obox big">${ans ? esc(q.answer) : ''}</i>` : `<span>${esc(v)}</span>`).join('<b>،</b>')}</div>`;
  if (q.tf) body += `<div class="qopts"><span class="${ans && q.answer === '✓' ? 'ok' : ''}">✓</span><span class="${ans && q.answer === '✗' ? 'ok' : ''}">✗</span></div>`;
  if (q.box) body += `<i class="obox big">${ans ? esc(q.answer) : ''}</i>`;
  if (q.lines || (q.mode === 'written' && !q.opts && !q.items && !q.pairs && !q.seq && !q.tf && !q.box)) body += ans ? `<div>${A(q.answer)}</div>` : '<div class="qlines">' + '<div></div>'.repeat(q.lines || 1) + '</div>';
  if (q.mode === 'oral' && (ans || got == null || got === '')) body += `<div class="qoral"><span>🗣️ شفهي</span>${ans ? A(q.answer) : '<span class="tick">☐ أتقن</span><span class="tick">☐ أتقن جزئياً</span><span class="tick">☐ يحتاج متابعة</span>'}</div>`;
  if (q.dictate && ans) body += `<div class="small">يُملى: <b>${esc(q.dictate)}</b></div>`;
  if (ans && (q.opts || q.tf) && !q.items) body += `<div>${A('الإجابة: ' + q.answer)}</div>`;
  return `<div class="q"><div class="qh"><b class="qn">${toAr(n)}</b><span class="qt ${q.quranText ? 'qq' : ''}">${esc(q.text)}</span>${mk}</div>${body}</div>`;
}
function examPaperHTML(ex, opt = {}) {
  examTotals(ex); const st = S.settings; const ans = !!opt.answers; const RS = opt.res || null; const RT = RS ? resTotals(ex, RS) : null;
  const cls = (ex.classIds || []).map(id => (byId('classes', id) || {}).name).filter(Boolean).join('، ');
  let n = 0;
  return `<div class="paper">
    <div class="rep-head"><img src="${logoR()}" alt=""><div class="c"><h2>${esc(ex.title)}${ans ? ' — نموذج الإجابة' : ''}</h2><div>${esc(st.complexName)} — ${esc(st.programName)}</div><div>${EXAM_KINDS[ex.kind] || ''} · ${fmtDate(ex.date)} · ${hijri(ex.date)}</div></div><img src="${logoL()}" alt=""></div>
    <div class="pinfo"><div>اسم الطالب: <span class="line">${opt.student ? esc(opt.student.name) : ''}</span></div><div>الفصل: <span class="line">${opt.student ? esc((classOf(opt.student) || {}).name || '') : esc(cls)}</span></div><div>الدرجة: <span class="score">${ans ? toAr(ex.total) : RT && RT.pct != null ? toAr(RT.total) : ''}</span> / ${toAr(ex.total)}</div></div>
    ${ex.note ? `<div class="pnote">${esc(ex.note)}</div>` : ''}
    ${(ex.subjects || []).map(s => `<div class="psec"><div class="psh"><span>${s.icon} ${esc(s.name)}${s.personal && s.scopeText ? ` <small style="font-weight:400">(${esc(s.scopeText)})</small>` : ''}</span><span class="pst">${RT && RT.subj[s.id] != null ? toAr(RT.subj[s.id]) + ' من ' : ''}${toAr(s.total)} ${s.total > 2 ? 'درجات' : 'درجة'}</span></div>${(s.questions || []).map(q => qHTML(q, ++n, ans, s, RS && RS.q ? RS.q[q.id] : null)).join('')}</div>`).join('')}
    <div class="rep-foot"><span>المعلم: ....................</span><span>المصحح: ....................</span><span>المشرف: ${esc(st.supervisor || '....................')}</span></div>
  </div>`;
}
const PAPER_CSS = `.paper{font-family:Tajawal,Arial,sans-serif;direction:rtl;color:#1f2a2a;background:#fff;padding:6px}
.paper .rep-head{display:flex;align-items:center;justify-content:space-between;border-bottom:3px double #c9a227;padding-bottom:8px;margin-bottom:10px}.paper .rep-head img{height:70px;max-width:140px;object-fit:contain}.paper .rep-head .c{text-align:center;flex:1}.paper .rep-head h2{margin:0;color:#0f5c55;font-size:20px}.paper .rep-head .c div{font-size:12px;color:#555}
.pinfo{display:flex;gap:14px;flex-wrap:wrap;border:1.5px solid #0f5c55;border-radius:12px;padding:8px 12px;margin-bottom:10px;font-size:14px}.pinfo>div{flex:1;min-width:160px}.pinfo .line{display:inline-block;min-width:150px;border-bottom:1px dotted #999}.pinfo .score{display:inline-block;min-width:40px;border:1.5px solid #c9a227;border-radius:8px;text-align:center}
.pnote{background:#fff8e1;border-radius:10px;padding:6px 10px;font-size:13px;margin-bottom:8px}
.psec{margin-bottom:12px;page-break-inside:auto}.psh{display:flex;justify-content:space-between;background:#0f5c55;color:#fff;border-radius:10px;padding:6px 12px;font-weight:800;font-size:15px}.pst{background:#c9a227;color:#3b2d00;border-radius:20px;padding:0 10px;font-size:13px}
.q{border-bottom:1px dashed #ddd;padding:8px 4px;page-break-inside:avoid}.qh{display:flex;gap:8px;align-items:flex-start}.qn{background:#e3f1ee;color:#0f5c55;border-radius:50%;min-width:26px;height:26px;display:inline-flex;align-items:center;justify-content:center;font-size:13px}.qt{flex:1;font-size:15px;line-height:1.9}.qt.qq{font-family:'Amiri Quran',Amiri,serif;font-size:19px}.qmark{font-size:11px;color:#8a6d0e;white-space:nowrap}
.qopts{display:flex;gap:14px;flex-wrap:wrap;margin:6px 34px 0 0}.qopts span{border:1.5px solid #bbb;border-radius:30px;padding:3px 16px;font-size:15px}.qopts.big span{font-size:26px;font-family:'Amiri Quran',Amiri,serif;padding:0 18px}.qopts span.ok{border-color:#2c8a4b;background:#e3f4e1;color:#2c7a28;font-weight:800;box-shadow:0 0 0 3px #2c8a4b33}
.qbig{display:flex;gap:12px;flex-wrap:wrap;margin:6px 34px 0 0}.qbig span{font-family:'Amiri Quran',Amiri,serif;font-size:28px;border:1px solid #e6e1d4;border-radius:10px;padding:0 12px;background:#fffdf5}
.qemo{font-size:58px;line-height:1.25;letter-spacing:6px;margin:8px 34px 4px 0;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;}
.obox{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border:1.5px solid #777;border-radius:8px;font-style:normal;vertical-align:middle;color:#2c7a28;font-weight:800}.obox.big{width:56px;height:56px;font-size:28px;margin:6px 34px 0 0}
.qorder{display:flex;gap:16px;flex-wrap:wrap;margin:6px 34px 0 0;font-size:16px}
.qmatch{margin:6px 34px 0 0;border-collapse:collapse}.qmatch.pics td{font-size:50px;line-height:1.35;padding:10px 14px;font-family:'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif;}.qmatch.pics td.r{font-size:40px;font-weight:800}.qmatch.pics td.l{max-width:60%}.qmatch td{padding:6px 10px;font-size:20px}.qmatch .gap{width:160px;color:#2c7a28;font-size:15px;text-align:center}.qmatch .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#333;vertical-align:middle}
.qseq{display:flex;gap:8px;align-items:center;margin:6px 34px 0 0;font-size:28px}
.qlines{margin:6px 34px 0 0}.qlines div{border-bottom:1px dotted #999;height:30px}
.qoral{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:6px 34px 0 0;font-size:13px}.qoral span{background:#f3f0e8;border-radius:8px;padding:2px 8px}.qoral .tick{background:none}
.ans{color:#2c7a28;font-weight:800;background:#e3f4e1;border-radius:8px;padding:1px 8px;display:inline-block;margin-top:4px}
.rep-foot{display:flex;justify-content:space-between;margin-top:20px;font-size:13px;color:#555}`;
(function () { const st = document.createElement('style'); st.textContent = PAPER_CSS + '\n@media print{.paper{padding:0}}'; document.head.appendChild(st); })();

/* ——— تصدير ——— */
function absolutize(html) { return html.replace(/src="(?!data:|http)/g, 'src="' + appBase()); }
function openPrint(html, title, landscape) {
  const w = window.open('', '_blank');
  w.document.write(`<html dir="rtl"><head><meta charset="utf-8"><title>${esc(title || 'طباعة')}</title><link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;700;800&family=Amiri+Quran&display=swap" rel="stylesheet"><link rel="stylesheet" href="${new URL('css/style.css', location.href)}"><style>${PAPER_CSS}body{background:#fff;padding:10px}@page{size:A4 ${landscape ? 'landscape' : ''};margin:10mm}.page-break{page-break-after:always}</style></head><body>${absolutize(html)}</body></html>`);
  w.document.close(); setTimeout(() => w.print(), 1100);
}
function downloadWord(html, name) {
  const doc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(name)}</title><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>@page Section1{size:21cm 29.7cm;margin:1.5cm}div.Section1{page:Section1}body{direction:rtl;font-family:Arial}${PAPER_CSS}</style></head><body dir="rtl"><div class="Section1">${absolutize(html)}</div></body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿', doc], { type: 'application/msword' })); a.download = name + '.doc'; a.click();
}
async function downloadPDF(html, name, landscape) {
  toast('⏳ جاري إنشاء ملف PDF…', 4000);
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js');
    const holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + (landscape ? '1100px' : '780px') + ';background:#fff';
    holder.innerHTML = html; document.body.appendChild(holder);
    await new Promise(r => setTimeout(r, 400));
    await html2pdf().set({ margin: 8, filename: name + '.pdf', image: { type: 'jpeg', quality: .95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: landscape ? 'landscape' : 'portrait' }, pagebreak: { mode: ['css', 'legacy'], avoid: '.q' } }).from(holder).save();
    holder.remove();
  } catch (e) { toast('تعذر إنشاء PDF — استخدم «طباعة» ثم «حفظ كـ PDF»'); }
}
function exportBar(getHTML, name, landscape) {
  const el = document.createElement('div'); el.className = 'row no-print';
  el.innerHTML = `<button class="btn" data-x="print">🖨️ طباعة</button><button class="btn light" data-x="pdf">📕 PDF</button><button class="btn light" data-x="word">📘 Word</button>`;
  el.onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; const h = getHTML(); if (b.dataset.x === 'print') openPrint(h, name, landscape); if (b.dataset.x === 'pdf') downloadPDF(h, name, landscape); if (b.dataset.x === 'word') downloadWord(h, name); };
  return el;
}
function showPaper(ex, answers) {
  const name = ex.title + (answers ? ' - نموذج الإجابة' : '');
  const m = modal({ title: (answers ? '✅ نموذج الإجابة' : '📄 نموذج الاختبار') + ' — ' + esc(ex.title), body: `<div style="background:#fff;border-radius:12px;padding:10px">${examPaperHTML(ex, { answers })}</div>`, wide: true, foot: exportBar(() => examPaperHTML(ex, { answers }), name) });
  return m;
}

/* ——— قائمة منسدلة متعددة الاختيار ——— */
function multiDrop(groups, selected, label, onChange, opts = {}) {
  const el = document.createElement('details'); el.className = 'mdrop';
  const sel = new Set(selected || []);
  const all = groups.flatMap(g => g.items.map(i => i.key));
  const sumTxt = () => sel.size ? `✔️ ${label}: ${sel.size === all.length ? 'الكل' : sel.size}` : `— اختر ${label} —`;
  el.innerHTML = `<summary class="inp">${sumTxt()}</summary><div class="mpanel"><div class="row" style="margin-bottom:6px"><input class="inp grow" placeholder="بحث" data-ms><button type="button" class="btn sm light" data-mall>تحديد الكل</button><button type="button" class="btn sm ghost" data-mnone>إلغاء</button></div>
    ${groups.map((g, gi) => `<div class="mgrp" data-g="${gi}">${g.name ? `<div class="mgh"><label><input type="checkbox" data-gall="${gi}"> <b>${esc(g.name)}</b></label></div>` : ''}${g.items.map(i => `<label class="mit" data-n="${esc(Q.norm(i.t))}"><input type="checkbox" value="${esc(i.key)}" ${sel.has(i.key) ? 'checked' : ''}> ${esc(i.t)}</label>`).join('')}</div>`).join('')}
    <button type="button" class="btn sm block" data-mok style="margin-top:6px">✔️ تم</button></div>`;
  const sync = () => { $$('.mit input', el).forEach(c => c.checked = sel.has(c.value)); $$('[data-gall]', el).forEach(c => { const g = groups[+c.dataset.gall]; c.checked = g.items.every(i => sel.has(i.key)); }); $('summary', el).textContent = sumTxt(); onChange([...sel]); };
  el.addEventListener('change', e => { const t = e.target; if (t.dataset.gall != null) groups[+t.dataset.gall].items.forEach(i => t.checked ? sel.add(i.key) : sel.delete(i.key)); else if (t.value && t.type === 'checkbox') t.checked ? sel.add(t.value) : sel.delete(t.value); sync(); });
  el.addEventListener('click', e => { if (e.target.closest('[data-mall]')) { all.forEach(k => sel.add(k)); sync(); } if (e.target.closest('[data-mnone]')) { sel.clear(); sync(); } if (e.target.closest('[data-mok]')) el.open = false; });
  if (opts.onClose) el.addEventListener('toggle', () => { if (!el.open) opts.onClose([...sel]); });
  $('[data-ms]', el).oninput = e => { const q = Q.norm(e.target.value); $$('.mit', el).forEach(l => l.style.display = l.dataset.n.includes(q) ? '' : 'none'); };
  sync();
  return el;
}
document.addEventListener('click', e => { $$('details.mdrop[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
