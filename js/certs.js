/* ===================== 🎓 الشهادات =====================
   خمسة نماذج مصممة للأطفال (تقدير، شكر وتقدير، الفصل الأول، الفصل الثاني، إنجاز)
   + نماذج يرفعها المستخدم من الجهاز أو من الإنترنت، تُضبط تلقائياً ويمكن تحريك النصوص عليها.
   الشعار الأيمن في أعلى اليمين والأيسر في أعلى اليسار كما في التقارير. */
const CERT_TYPES = [
  { id: 'appr', name: 'شهادة تقدير', icon: '⭐', title: 'شهادة تقدير', reason: 'تميّزه وجدّه واجتهاده في حلقته',
    body: 'تتقدم إدارة {المجمع} بأجمل عبارات التقدير إلى\n{اللقب} / {الاسم}\nتقديراً ل{السبب}\nسائلين الله أن يبارك فيه، وأن يجعله من أهل القرآن الذين هم أهل الله وخاصته' },
  { id: 'thanks', name: 'شهادة شكر وتقدير', icon: '💐', title: 'شهادة شكر وتقدير', reason: 'حسن تعاونه وتميّزه وحرصه الدائم',
    body: 'يسرّ إدارة {المجمع} أن تتقدم بالشكر الجزيل والتقدير إلى\n{اللقب} / {الاسم}\nعلى {السبب}\nجزاه الله خيراً، وبارك فيه، ونفع به' },
  { id: 'sem1', name: 'شهادة الفصل الدراسي الأول', icon: '🌤️', title: 'شهادة الفصل الدراسي الأول', sem: 1,
    body: 'تشهد إدارة {المجمع} بأن\n{اللقب} / {الاسم}\nمن {الفصل} قد أتمّ الفصل الدراسي الأول للعام {العام}هـ بتقدير عام «{التقدير}»\nوفيما يلي ملخص إنجازه، سائلين الله له التوفيق والسداد' },
  { id: 'sem2', name: 'شهادة الفصل الدراسي الثاني', icon: '🌈', title: 'شهادة الفصل الدراسي الثاني', sem: 2,
    body: 'تشهد إدارة {المجمع} بأن\n{اللقب} / {الاسم}\nمن {الفصل} قد أتمّ الفصل الدراسي الثاني للعام {العام}هـ بتقدير عام «{التقدير}»\nوفيما يلي ملخص إنجازه، سائلين الله له التوفيق والسداد' },
  { id: 'achv', name: 'شهادة إنجاز', icon: '🏆', title: 'شهادة إنجاز', reason: 'إتمام حفظ جزء عمّ كاملاً',
    body: 'يسعد إدارة {المجمع} أن تهنئ\n{اللقب} / {الاسم}\nبمناسبة إنجازه المبارك: {الإنجاز}\nفهنيئاً له هذا الإنجاز، ونسأل الله أن يجعل القرآن ربيع قلبه ونور صدره' }
];
const CERT_TITLES = ['الطالب', 'الطالبة', 'المعلم', 'المعلمة', 'الأستاذ', 'الأستاذة', 'ولي الأمر', 'الأخ الكريم', 'الأخت الكريمة'];
let CERT = { type: 'appr', mode: 'stu', cls: '', stu: '', names: '', lqb: 'الطالب', reason: '', date: '', from: '', to: '', stats: null, teacherSig: true };
const certCustomList = () => S.settings.certCustom || [];
const certDef = id => CERT_TYPES.find(t => t.id === id) || certCustomList().find(t => t.id === id);
const certName = id => { const d = certDef(id) || {}; return (S.settings.certNames || {})[id] || d.name || ''; };
/* ——— الخطوط وأحجامها (تُضبط من الإعدادات ← الشهادات) ——— */
const CERT_FONT_LIST = [['Tajawal', 'تجوال — واضح'], ["'Aref Ruqaa'", 'الرقعة — زخرفي'], ['Lalezar', 'لاله زار — عريض للأطفال'], ['Lemonada', 'ليمونادة — طفولي مرح'], ['Marhey', 'مرحي — طفولي'], ['Amiri', 'الأميري — نسخ'], ["'Noto Naskh Arabic'", 'نسخ نوتو'], ["'Reem Kufi'", 'ريم كوفي'], ['Cairo', 'القاهرة'], ['Changa', 'شانغا'], ["'El Messiri'", 'المسيري'], ['Rakkas', 'رقّاص — عناوين'], ["'Scheherazade New'", 'شهرزاد — نسخ تقليدي'], ['Mada', 'مدى']];
const CERT_STYLE_PARTS = [['title', 'عنوان الشهادة', "'Aref Ruqaa'", 66], ['name', 'اسم الطالب', "'Aref Ruqaa'", 52], ['body', 'نص الشهادة', 'Tajawal', 27], ['free', 'النص الحر الإضافي', 'Tajawal', 22], ['org', 'اسم المجمع والبرنامج', 'Tajawal', 19]];
function certStyle() { const st = S.settings.certStyle || {}; const o = {}; CERT_STYLE_PARTS.forEach(([k, , f, z]) => o[k] = Object.assign({ font: f, size: z }, st[k] || {})); return o; }
function certStyleVars() { const st = certStyle(); return CERT_STYLE_PARTS.map(([k]) => `--${k}-f:${st[k].font};--${k}-s:${st[k].size}px`).join(';'); }
const CERT_EDIT = {}; // تعديلات النص غير المحفوظة (للشهادة الحالية فقط)
const certTexts = id => Object.assign({ free: '' }, certDef(id) || {}, (S.settings.certTexts || {})[id] || {}, CERT_EDIT[id] || {});
/* ——— العناصر الظاهرة في الشهادة (اختيارية) ——— */
const CERT_PARTS = [['logoR', 'الشعار الأيمن'], ['logoL', 'الشعار الأيسر'], ['bsm', 'البسملة'], ['org', 'اسم المجمع والبرنامج'], ['title', 'العنوان'], ['body', 'نص الشهادة'], ['free', 'النص الحر'],
  ['st_att', 'نسبة الحضور', 1], ['st_hifz', 'أوجه الحفظ', 1], ['st_rev', 'أوجه المراجعة', 1], ['st_noor', 'دروس النورانية', 1], ['st_zad', 'زاد الطفل', 1], ['st_cur', 'دروس المناهج', 1], ['st_grade', 'التقدير العام', 1], ['sur', 'السور المحفوظة', 1],
  ['dateH', 'التاريخ الهجري'], ['dateG', 'التاريخ الميلادي'], ['sigT', 'توقيع المعلم'], ['sigM', 'توقيع المدير'], ['stamp', 'الختم'], ['deco', 'النجوم والزينة'], ['ill', 'الرسومات (بالونات، سحب، كأس…)']];
const CUSTOM_PARTS = [['title', 'العنوان'], ['intro', 'المقدمة'], ['name', 'الاسم'], ['body', 'نص الشهادة'], ['free', 'النص الحر'], ['date', 'التاريخ'], ['sig1', 'توقيع المعلم'], ['sig2', 'توقيع المدير'], ['logos', 'الشعارات']];
const CERT_SHOW_TMP = {};
function certShow(type) { return Object.assign({}, (S.settings.certShow || {})[type] || {}, CERT_SHOW_TMP[type] || {}); }
const shw = (sh, k) => sh[k] !== false;
function semRange(n) {
  const d = parseISO(todayISO()); const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return n === 1 ? [y + '-08-15', (y + 1) + '-01-15'] : [(y + 1) + '-01-16', (y + 1) + '-06-30'];
}
function hijriYear() { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { year: 'numeric' }).format(new Date()).replace(/[^\d]/g, ''); } catch (e) { return S.settings.year || ''; } }

/* ——— زخارف النماذج (SVG بمقاس A4 أفقي 1123×794) ——— */
const star = (x, y, r, c, rot = 0) => { let p = ''; for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2 + rot, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${c}"/>`; };
const star8 = (x, y, r, c, c2) => `<g transform="translate(${x} ${y})"><rect x="${-r * .7}" y="${-r * .7}" width="${r * 1.4}" height="${r * 1.4}" fill="${c}"/><rect x="${-r * .7}" y="${-r * .7}" width="${r * 1.4}" height="${r * 1.4}" fill="${c}" transform="rotate(45)"/><circle r="${r * .45}" fill="${c2}"/></g>`;
const balloon = (x, y, c, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M0 70 C -6 95, 8 110, 0 140" stroke="#9aa" stroke-width="1.5" fill="none"/><ellipse cx="0" cy="30" rx="26" ry="34" fill="${c}"/><ellipse cx="-9" cy="18" rx="6" ry="10" fill="#fff" opacity=".45"/><path d="M-5 63 L5 63 L0 70Z" fill="${c}"/></g>`;
const cloud = (x, y, s = 1, c = '#fff') => `<g class="ill" transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle cx="0" cy="20" r="22"/><circle cx="28" cy="8" r="28"/><circle cx="60" cy="18" r="22"/><rect x="0" y="18" width="62" height="24" rx="12"/></g>`;
const flower = (x, y, r, c, cc = '#ffd54f') => `<g class="ill" transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="${r * .5}" ry="${r}" cy="${-r * .8}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${r * .55}" fill="${cc}"/></g>`;
const heart = (x, y, s, c) => `<path class="ill" transform="translate(${x} ${y}) scale(${s})" d="M0 6 C -6 -4, -16 2, -10 10 L0 20 L10 10 C 16 2, 6 -4, 0 6Z" fill="${c}"/>`;
const confetti = (n, seed, cols, box = [60, 60, 1063, 734]) => { let r = seed, out = ''; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) { const x = box[0] + rnd() * (box[2] - box[0]), y = box[1] + rnd() * (box[3] - box[1]); if (x > 200 && x < 923 && y > 30 && y < 690) continue; const c = cols[i % cols.length]; out += rnd() > .5 ? star(x, y, 5 + rnd() * 7, c, rnd()) : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(2 + rnd() * 4).toFixed(1)}" fill="${c}"/>`; } return `<g class="deco">${out}</g>`; };
const medal = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M-22 -10 L-34 60 L-16 50 L-8 68 L4 -2Z" fill="#e53935"/><path d="M22 -10 L34 60 L16 50 L8 68 L-4 -2Z" fill="#1e88e5"/><circle r="40" fill="#f9a825"/><circle r="32" fill="#ffd54f" stroke="#f57f17" stroke-width="3"/>${star(0, 0, 20, '#f57f17')}</g>`;
const trophy = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M-30 -40 H30 V-10 C30 15, 12 28, 0 30 C -12 28, -30 15, -30 -10Z" fill="#fbc02d" stroke="#f57f17" stroke-width="3"/><path d="M-30 -32 C -52 -32, -50 0, -26 2" fill="none" stroke="#f57f17" stroke-width="5"/><path d="M30 -32 C 52 -32, 50 0, 26 2" fill="none" stroke="#f57f17" stroke-width="5"/><rect x="-6" y="28" width="12" height="16" fill="#f57f17"/><rect x="-24" y="44" width="48" height="12" rx="3" fill="#8d6e63"/>${star(0, -12, 13, '#fff8e1')}</g>`;
const rainbow = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-width="12">${['#ef5350', '#ffa726', '#ffee58', '#66bb6a', '#42a5f5', '#ab47bc'].map((c, i) => `<path d="M${-110 + i * 12} 0 A ${110 - i * 12} ${110 - i * 12} 0 0 1 ${110 - i * 12} 0" stroke="${c}"/>`).join('')}</g>`;
const CERT_THEME = {
  appr: { c1: '#0f5c55', c2: '#d4a017', bg: '#fffdf5', title: '#0f5c55', name: '#b8860b',
    svg: () => `<rect width="1123" height="794" fill="#fffdf5"/><rect x="18" y="18" width="1087" height="758" rx="28" fill="none" stroke="#d4a017" stroke-width="12"/><rect x="38" y="38" width="1047" height="718" rx="20" fill="none" stroke="#0f5c55" stroke-width="3" stroke-dasharray="14 8"/>
      ${[[52, 52], [1071, 52], [52, 742], [1071, 742]].map(([x, y]) => star8(x, y, 26, '#d4a017', '#0f5c55')).join('')}${confetti(60, 7, ['#d4a017', '#0f5c55', '#e57373', '#64b5f6', '#81c784'])}
      <g class="ill" transform="translate(561 700)"><path d="M-150 0 H150 L130 22 L150 44 H-150 L-130 22Z" fill="#0f5c55" opacity=".12"/></g>` },
  thanks: { c1: '#2e7d32', c2: '#ec407a', bg: '#f4fbf4', title: '#2e7d32', name: '#c2185b',
    svg: () => `<rect width="1123" height="794" fill="#f4fbf4"/><rect x="16" y="16" width="1091" height="762" rx="34" fill="none" stroke="#66bb6a" stroke-width="10"/><rect x="34" y="34" width="1055" height="726" rx="24" fill="none" stroke="#f48fb1" stroke-width="3"/>
      ${Array.from({ length: 22 }, (_, i) => flower(70 + i * 47, 26, 7, i % 2 ? '#f06292' : '#ffb74d')).join('')}${Array.from({ length: 22 }, (_, i) => flower(70 + i * 47, 768, 7, i % 2 ? '#ba68c8' : '#4fc3f7')).join('')}
      ${balloon(90, 470, '#ef5350')}${balloon(140, 500, '#42a5f5', .85)}${balloon(1033, 470, '#ffca28')}${balloon(985, 500, '#ab47bc', .85)}
      ${heart(110, 380, 1.4, '#f06292')}${heart(1010, 380, 1.4, '#f06292')}${confetti(30, 3, ['#f06292', '#66bb6a', '#ffb74d'])}` },
  sem1: { c1: '#1565c0', c2: '#ffb300', bg: '#eef7ff', title: '#1565c0', name: '#e65100',
    svg: () => `<defs><linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe9ff"/><stop offset="1" stop-color="#fffdf2"/></linearGradient></defs><rect width="1123" height="794" fill="url(#sky1)"/>
      <rect x="18" y="18" width="1087" height="758" rx="30" fill="none" stroke="#1e88e5" stroke-width="10"/><rect x="36" y="36" width="1051" height="722" rx="22" fill="none" stroke="#ffb300" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
      ${cloud(60, 640, 1.3)}${cloud(150, 680, .9)}${cloud(930, 640, 1.3)}${cloud(860, 690, .8)}
      <g class="ill" transform="translate(561 170)" opacity=".18"><circle r="60" fill="#ffb300"/></g>${confetti(36, 11, ['#ffb300', '#1e88e5', '#66bb6a', '#ef5350'])}
      <g class="ill" transform="translate(80 330)"><path d="M0 0 a 30 30 0 1 0 22 52 a 24 24 0 1 1 -22 -52Z" fill="#ffca28"/></g><g class="ill" transform="translate(1030 330)">${star(0, 30, 18, '#ffca28')}</g>` },
  sem2: { c1: '#6a1b9a', c2: '#fb8c00', bg: '#fbf5ff', title: '#6a1b9a', name: '#e65100',
    svg: () => `<rect width="1123" height="794" fill="#fbf5ff"/><rect x="18" y="18" width="1087" height="758" rx="30" fill="none" stroke="#8e24aa" stroke-width="10"/><rect x="36" y="36" width="1051" height="722" rx="22" fill="none" stroke="#fb8c00" stroke-width="3" stroke-dasharray="16 8"/>
      ${rainbow(140, 760, .9)}${rainbow(983, 760, .9)}${cloud(70, 715, .8)}${cloud(190, 725, .6)}${cloud(915, 715, .8)}${cloud(1030, 725, .6)}
      ${confetti(55, 23, ['#8e24aa', '#fb8c00', '#26c6da', '#ec407a', '#ffee58'])}` },
  achv: { c1: '#b8860b', c2: '#c62828', bg: '#fffaf0', title: '#a8740a', name: '#c62828',
    svg: () => `<defs><radialGradient id="glow" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fff8e1"/><stop offset="1" stop-color="#ffecb3"/></radialGradient></defs><rect width="1123" height="794" fill="url(#glow)"/>
      <rect x="16" y="16" width="1091" height="762" rx="26" fill="none" stroke="#b8860b" stroke-width="14"/><rect x="36" y="36" width="1051" height="722" rx="18" fill="none" stroke="#c62828" stroke-width="2.5"/><rect x="44" y="44" width="1035" height="706" rx="14" fill="none" stroke="#b8860b" stroke-width="1.5"/>
      ${medal(120, 640, 1.1)}${trophy(1003, 640, 1.25)}${[[52, 52], [1071, 52], [52, 742], [1071, 742]].map(([x, y]) => star(x, y, 22, '#c62828')).join('')}
      ${confetti(70, 5, ['#fbc02d', '#c62828', '#1e88e5', '#43a047', '#8e24aa'])}` }
};

/* ——— بيانات المستلم والإنجاز ——— */
function certStats(s, from, to) {
  const o = statsOf(s.id, from, to); const subj = classSubjects(classOf(s));
  const segsH = o.recs.filter(r => r.hifz && r.hifz.s1).map(r => r.hifz).sort((a, b) => 0);
  const surahs = [...new Set(segsH.flatMap(h => segs(h).flatMap(g => { const out = []; for (let k = Math.min(g.s1, g.s2 || g.s1); k <= Math.max(g.s1, g.s2 || g.s1); k++) out.push(k); return out; })))].map(k => Q.names[k - 1]);
  const items = [];
  const att = o.days ? Math.round((o.p + o.l) / o.days * 100) : 0;
  if (o.days) items.push(['📅', 'نسبة الحضور', att + '%', 'st_att']);
  if (subj.includes('quran')) { if (o.hifz) items.push(['📖', 'أوجه الحفظ', num(Math.round(o.hifz * 10) / 10), 'st_hifz']); if (o.review + o.far) items.push(['🔁', 'أوجه المراجعة', num(Math.round((o.review + o.far) * 10) / 10), 'st_rev']); }
  if (subj.includes('noor') && o.noor) items.push(['🔤', 'دروس النورانية', num(o.noor), 'st_noor']);
  if (subj.includes('zad') && o.zad) items.push(['🌸', 'بنود زاد الطفل', num(o.zad), 'st_zad']);
  if (o.cur) items.push(['📚', 'دروس المناهج', num(o.cur), 'st_cur']);
  const g = o.gcnt ? Math.round(o.gsum / o.gcnt) : 0;
  return { items, grade: g ? gradeLabel(g) : 'ممتاز', surahs: surahs.length > 6 ? surahs.slice(0, 3).join('، ') + ' … ' + surahs.slice(-2).join('، ') + ` (${surahs.length} سورة)` : surahs.join('، '), att };
}
function certRecipients() {
  if (CERT.mode === 'names') return CERT.names.split('\n').map(x => x.trim()).filter(Boolean).map(n => ({ name: n }));
  if (CERT.mode === 'stu') { const s = byId('students', CERT.stu); return s ? [s] : []; }
  if (CERT.mode === 'cls') return CERT.cls === '*' ? sortStuds(myClasses().flatMap(c => studentsOfClass(c.id))) : studentsOfClass(CERT.cls);
  return [];
}
function certFill(text, s, extra) {
  const c = s.id ? classOf(s) : null; const t = c ? teacherOf(c) : null;
  const map = { 'المجمع': S.settings.complexName || '', 'البرنامج': S.settings.programName || '', 'اللقب': CERT.lqb, 'الاسم': s.name, 'الفصل': c ? c.name : '', 'المعلم': t ? t.name : '', 'السبب': CERT.reason, 'الإنجاز': CERT.reason, 'العام': S.settings.year || hijriYear(), 'التقدير': (extra && extra.grade) || 'ممتاز', 'التاريخ': hijri(CERT.date || todayISO()) };
  return String(text || '').replace(/\{([^}]+)\}/g, (m, k) => map[k] != null ? map[k] : m);
}
const certLines = (txt, s, extra) => esc(certFill(txt, s, extra)).split('\n').map(l => l.replace(esc(s.name), `<span class="cn">${esc(s.name)}</span>`)).map(l => `<div>${l}</div>`).join('');

/* ——— رسم شهادة واحدة ——— */
function certHTML(s) {
  const id = CERT.type; const T0 = certTexts(id); const sem = (certDef(id) || {}).sem;
  const st = sem && s.id ? certStats(s, CERT.from, CERT.to) : null;
  const c = s.id ? classOf(s) : null; const t = c ? teacherOf(c) : null;
  const sh = certShow(id);
  const sig = shw(sh, 'sigT') || shw(sh, 'sigM') || shw(sh, 'stamp') ? `<div class="cert-sig">${shw(sh, 'sigT') && t ? `<div><b>${s.id ? 'معلم الحلقة' : 'المعلم'}</b><span>${esc(t.name)}</span><i></i></div>` : '<div></div>'}${shw(sh, 'stamp') ? '<div class="cert-stamp">الختم</div>' : '<div></div>'}${shw(sh, 'sigM') ? `<div><b>مدير المجمع</b><span>${esc(S.settings.managerName || '')}</span><i></i></div>` : '<div></div>'}</div>` : '';
  const dts = [shw(sh, 'dateH') ? hijri(CERT.date || todayISO()) : '', shw(sh, 'dateG') ? fmtDate(CERT.date || todayISO(), false) + 'م' : ''].filter(Boolean);
  const dateL = dts.length ? `<div class="cert-date">حُررت في: ${dts.join(' — ')}</div>` : '<div class="cert-date"></div>';
  if (String(id).startsWith('u_')) return certCustomHTML(certDef(id), s, st);
  const th = CERT_THEME[id] || CERT_THEME.appr;
  const free = T0.free && shw(sh, 'free') ? `<div class="cert-free">${certLines(T0.free, s, st)}</div>` : '';
  return `<div class="cert cert-${id} ${shw(sh, 'deco') ? '' : 'no-deco'} ${shw(sh, 'ill') ? '' : 'no-ill'}" style="--c1:${th.c1};--c2:${th.c2};--c2a:${th.c2}4d;--c2b:${th.c2}24;--c1a:${th.c1}73;--ct:${th.title};--cn:${th.name};${certStyleVars()}">
    <svg class="cert-bg" viewBox="0 0 1123 794" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${th.svg()}</svg>
    <div class="cert-in">
      <div class="cert-top">${shw(sh, 'logoR') ? `<img src="${logoR()}" alt="">` : '<span class="lg-sp"></span>'}<div class="cert-org">${shw(sh, 'bsm') ? '<div class="cert-bsm">بسم الله الرحمن الرحيم</div>' : ''}${shw(sh, 'org') ? `<b>${esc(S.settings.complexName || '')}</b><span>${esc(S.settings.programName || '')}</span>` : ''}</div>${shw(sh, 'logoL') ? `<img src="${logoL()}" alt="">` : '<span class="lg-sp"></span>'}</div>
      ${shw(sh, 'title') ? `<div class="cert-title"><span>${esc(certFill(T0.title, s))}</span></div>` : ''}
      ${T0.freePos === 'before' ? free : ''}${shw(sh, 'body') ? `<div class="cert-body ${st ? 'sm' : ''} ${free ? 'has-free' : ''}">${certLines(T0.body, s, st)}</div>` : '<div class="cert-body"></div>'}${T0.freePos !== 'before' ? free : ''}
      ${st ? (() => { const its = st.items.filter(x => shw(sh, x[3])).map(([ic, l, v]) => `<div><span>${ic}</span><b>${v}</b><small>${l}</small></div>`).join('') + (shw(sh, 'st_grade') ? `<div class="g"><span>⭐</span><b>${esc(st.grade)}</b><small>التقدير العام</small></div>` : ''); return (its ? `<div class="cert-stats">${its}</div>` : '') + (st.surahs && shw(sh, 'sur') ? `<div class="cert-sur">📖 السور التي حفظها: ${esc(st.surahs)}</div>` : ''); })() : ''}
      ${dateL}${sig}
    </div></div>`;
}
/* نموذج مرفوع: خلفية + نصوص في مواضعها */
const CUSTOM_FIELDS = [['title', 'العنوان'], ['intro', 'المقدمة'], ['name', 'الاسم'], ['body', 'نص الشهادة'], ['date', 'التاريخ'], ['sig1', 'توقيع المعلم'], ['sig2', 'توقيع المدير'], ['free', 'النص الحر'], ['logos', 'الشعارات']];
function splitBody(b) { const L = String(b || '').split('\n'); const i = L.findIndex(l => /\{الاسم\}/.test(l)); return i < 0 ? ['', b] : [L.slice(0, i).join('\n'), L.slice(i + 1).join('\n')]; }
function certCustomHTML(tp, s, st) {
  tp.f.free = tp.f.free || { on: true, x: 15, y: tp.orient === 'p' ? 66 : 68, w: 70, size: 20, color: (tp.f.body || {}).color || '#1f3b38' };
  tp.f.intro = tp.f.intro || { on: true, x: 15, y: tp.orient === 'p' ? 30 : 31, w: 70, size: 22, color: (tp.f.body || {}).color || '#1f3b38' };
  const T0 = certTexts(tp.id); const c = s.id ? classOf(s) : null; const t = c ? teacherOf(c) : null;
  const val = k => k === 'title' ? esc(certFill(T0.title, s)) : k === 'name' ? `${esc(CERT.lqb)}: <b>${esc(s.name)}</b>` : k === 'intro' ? certLines(splitBody(T0.body)[0], s, st) : k === 'body' ? certLines(splitBody(T0.body)[1], s, st) : k === 'date' ? `${hijri(CERT.date || todayISO())}` : k === 'sig1' ? (t ? `<b>معلم الحلقة</b><br>${esc(t.name)}` : '') : k === 'sig2' ? `<b>مدير المجمع</b><br>${esc(S.settings.managerName || '')}` : k === 'logos' ? `<img src="${logoR()}"><span></span><img src="${logoL()}">` : k === 'free' ? certLines(T0.free || '', s, st) : '';
  const bg = certBgSrc(tp);
  return `<div class="cert cert-u ${tp.orient === 'p' ? 'portrait' : ''}" data-tp="${tp.id}" style="${certStyleVars()}"><img class="cert-ubg" src="${bg}" alt="" style="object-position:${tp.pos || 'center'}">${tp.veil ? `<div class="cert-veil" style="opacity:${tp.veil}"></div>` : ''}
    ${CUSTOM_FIELDS.filter(([k]) => (tp.f[k] || {}).on && shw(certShow(tp.id), k) && (k !== 'free' || T0.free)).map(([k]) => { const f = tp.f[k]; return `<div class="cf cf-${k}" data-f="${k}" style="left:${f.x}%;top:${f.y}%;width:${f.w}%;font-size:${f.size}px;color:${f.color};text-align:${f.align || 'center'};font-family:${f.font || 'Tajawal'}">${val(k)}</div>`; }).join('')}</div>`;
}

/* ——— الشاشة ——— */
function viewCerts(v) {
  const cls = myClasses(); if (!CERT.cls) CERT.cls = (cls[0] || {}).id || ''; if (!CERT.date) CERT.date = todayISO();
  if (!CERT.stu && CERT.mode === 'stu') CERT.stu = (studentsOfClass(CERT.cls)[0] || {}).id || '';
  const def = certDef(CERT.type) ? CERT.type : 'appr'; CERT.type = def;
  const T0 = certTexts(CERT.type); const sem = (certDef(CERT.type) || {}).sem;
  if (sem && (!CERT.from || CERT._sem !== sem)) { [CERT.from, CERT.to] = semRange(sem); CERT._sem = sem; }
  if (!CERT.reason || CERT._rt !== CERT.type) { CERT.reason = T0.reason || ''; CERT._rt = CERT.type; }
  const custom = certCustomList();
  v.innerHTML = `<div class="page-head"><h2>🎓 الشهادات</h2><span class="sp"></span>${can('certsDesign') ? '<button class="btn gold" id="cu-new">📤 رفع نموذج شهادة</button>' : ''}</div>
  <div class="cert-layout">
    <div class="card cert-form">
      <div class="field"><label>نوع الشهادة</label><select class="inp" id="ct-type"><optgroup label="النماذج الجاهزة">${CERT_TYPES.map(t => `<option value="${t.id}" ${CERT.type === t.id ? 'selected' : ''}>${t.icon} ${esc(certName(t.id))}</option>`).join('')}</optgroup>${custom.length ? `<optgroup label="نماذجي المرفوعة">${custom.map(t => `<option value="${t.id}" ${CERT.type === t.id ? 'selected' : ''}>🖼️ ${esc(certName(t.id))}</option>`).join('')}</optgroup>` : ''}</select>
        ${can('certsDesign') ? `<div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm light" id="ct-ren">✏️ تعديل اسم الشهادة</button><a class="btn sm light" href="#/settings/certs">🔤 الخطوط والأحجام</a></div>` : ''}
        ${String(CERT.type).startsWith('u_') && can('certsDesign') ? `<div class="row" style="gap:6px;margin-top:6px"><button class="btn sm light" id="cu-edit">🎯 ضبط مواضع النصوص</button><button class="btn sm ghost" id="cu-del" style="color:var(--red)">🗑️ حذف النموذج</button></div>` : ''}</div>
      <div class="field"><label>لمن الشهادة؟</label><div class="tabs" style="margin:0">${[['stu', '👦 طالب'], ['cls', '🏫 فصل / الجميع'], ['names', '✍️ أسماء يدوية']].map(([k, t]) => `<button data-mode="${k}" class="${CERT.mode === k ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      ${CERT.mode !== 'names' ? `<div class="field"><label>الفصل</label><select class="inp" id="ct-cls">${CERT.mode === 'cls' ? `<option value="*" ${CERT.cls === '*' ? 'selected' : ''}>🏫 جميع الطلاب</option>` : ''}${cls.map(c => `<option value="${c.id}" ${CERT.cls === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>` : ''}
      ${CERT.mode === 'stu' ? `<div class="field"><label>الطالب</label><select class="inp" id="ct-stu">${studentsOfClass(CERT.cls === '*' ? '' : CERT.cls).map(s => `<option value="${s.id}" ${CERT.stu === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>` : ''}
      ${CERT.mode === 'names' ? `<div class="field"><label>الأسماء (كل اسم في سطر)</label><textarea class="inp" id="ct-names" rows="4" placeholder="مثال: أ. محمد عبدالله">${esc(CERT.names)}</textarea></div>` : ''}
      <div class="grid g2"><div class="field"><label>اللقب</label><select class="inp" id="ct-lqb">${CERT_TITLES.map(x => `<option ${CERT.lqb === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="field"><label>تاريخ الشهادة</label><input type="date" class="inp" id="ct-date" value="${CERT.date}"></div></div>
      ${/\{(السبب|الإنجاز)\}/.test(T0.body) ? `<div class="field"><label>${/\{الإنجاز\}/.test(T0.body) ? 'الإنجاز' : 'سبب التقدير'}</label><input class="inp" id="ct-reason" value="${esc(CERT.reason)}"></div>` : ''}
      ${sem || String(CERT.type).startsWith('u_') ? `<div class="field"><label>فترة ${sem ? 'الفصل الدراسي' : 'الإنجاز'} (لحساب الحضور والحفظ والتقدير)</label><div class="row" style="gap:4px"><input type="date" class="inp" id="ct-from" value="${CERT.from || semRange(1)[0]}"><input type="date" class="inp" id="ct-to" value="${CERT.to || todayISO()}"></div></div>` : ''}
      <div class="field"><label>➕ نص حر إضافي <span class="small muted">(يظهر في الشهادة — اختياري)</span></label><textarea class="inp" id="ct-free" rows="3" placeholder="مثال: وذلك لحصوله على المركز الأول في مسابقة الحفظ لعام ${esc(S.settings.year || '')}هـ">${esc(T0.free || '')}</textarea>
        ${String(CERT.type).startsWith('u_') ? '<div class="small muted">مكانه في النموذج المرفوع يُضبط من «🎯 ضبط مواضع النصوص»</div>' : `<div class="row small" style="gap:10px"><label><input type="radio" name="ct-fp" value="after" ${T0.freePos !== 'before' ? 'checked' : ''}> بعد نص الشهادة</label><label><input type="radio" name="ct-fp" value="before" ${T0.freePos === 'before' ? 'checked' : ''}> قبل نص الشهادة</label></div>`}</div>
      <details class="field" ${CERT._open2 ? 'open' : ''} id="ct-show"><summary style="cursor:pointer;font-weight:700">👁️ العناصر الظاهرة في الشهادة</summary>
        <div class="small muted" style="margin:4px 0">أزل العلامة لإخفاء العنصر من الشهادة.</div>
        <div class="row" style="flex-wrap:wrap;gap:5px">${(String(CERT.type).startsWith('u_') ? CUSTOM_PARTS : CERT_PARTS.filter(x => !x[2] || sem)).map(([k, t]) => `<label class="chip" style="padding:5px 9px;cursor:pointer"><input type="checkbox" data-shw="${k}" ${shw(certShow(CERT.type), k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
        <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm light" id="sh-all">✅ إظهار الكل</button>${can('certsDesign') ? '<button class="btn sm" id="sh-save">💾 حفظ كافتراضي لهذا النوع</button>' : ''}</div>
      </details>
      <details class="field" ${CERT._open ? 'open' : ''} id="ct-txt"><summary style="cursor:pointer;font-weight:700">✏️ تعديل نص الشهادة</summary>
        <div class="field"><label>العنوان</label><input class="inp" id="ct-title" value="${esc(T0.title || '')}"></div>
        <div class="field"><label>النص <span class="small muted">— يمكنك استخدام: {الاسم} {اللقب} {الفصل} {المعلم} {السبب} {الإنجاز} {العام} {التقدير} {المجمع}</span></label><textarea class="inp" id="ct-body" rows="6">${esc(T0.body || '')}</textarea></div>
        <div class="field"><label>اسم مدير المجمع (للتوقيع)</label><input class="inp" id="ct-mgr" value="${esc(S.settings.managerName || '')}"></div>
        ${can('certsDesign') ? `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" id="ct-savetxt">💾 حفظ النص كافتراضي لهذا النوع</button><button class="btn sm ghost" id="ct-resettxt">↩️ النص الأصلي</button></div>` : ''}
      </details>
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="ct-print">🖨️ طباعة</button><button class="btn light" id="ct-word">📘 Word</button><button class="btn light" id="ct-pdf">📕 PDF</button><button class="btn light" id="ct-png">🖼️ صورة</button><span class="small muted" id="ct-n"></span></div>
    </div>
    <div class="cert-prev" id="ct-prev"></div>
  </div>`;
  const prev = () => {
    const L = certRecipients(); $('#ct-n', v).textContent = L.length ? `${L.length} شهادة` : '';
    $('#ct-prev', v).innerHTML = L.length ? L.slice(0, 8).map(s => `<div class="cert-scale">${certHTML(s)}</div>`).join('') + (L.length > 8 ? `<div class="small muted" style="text-align:center">… و${L.length - 8} شهادة أخرى تظهر عند الطباعة</div>` : '') : '<div class="card empty">اختر الطالب أو اكتب الأسماء</div>';
    fitCerts($('#ct-prev', v)); certLoadBgs($('#ct-prev', v));
  };
  const re = () => viewCerts(v);
  $('#ct-type', v).onchange = e => { CERT.type = e.target.value; re(); };
  $$('[data-mode]', v).forEach(b => b.onclick = () => { CERT.mode = b.dataset.mode; if (CERT.mode !== 'cls' && CERT.cls === '*') CERT.cls = (cls[0] || {}).id || ''; re(); });
  const on = (id, fn, ev = 'change') => { const el = $(id, v); if (el) el.addEventListener(ev, fn); };
  on('#ct-cls', e => { CERT.cls = e.target.value; CERT.stu = (studentsOfClass(CERT.cls)[0] || {}).id || ''; re(); });
  on('#ct-stu', e => { CERT.stu = e.target.value; prev(); });
  on('#ct-names', e => { CERT.names = e.target.value; prev(); }, 'input');
  on('#ct-lqb', e => { CERT.lqb = e.target.value; prev(); });
  on('#ct-date', e => { CERT.date = e.target.value; prev(); });
  on('#ct-reason', e => { CERT.reason = e.target.value; prev(); }, 'input');
  on('#ct-from', e => { CERT.from = e.target.value; prev(); }); on('#ct-to', e => { CERT.to = e.target.value; prev(); });
  on('#ct-txt', e => { CERT._open = e.target.open; }, 'toggle');
  const tmp = () => { const x = (S.settings.certTexts || {}); return x; };
  on('#ct-title', e => { CERT_TMP(CERT.type).title = e.target.value; prev(); }, 'input');
  on('#ct-body', e => { CERT_TMP(CERT.type).body = e.target.value; prev(); }, 'input');
  on('#ct-free', e => { CERT_TMP(CERT.type).free = e.target.value; prev(); }, 'input');
  $$('[name="ct-fp"]', v).forEach(r => r.onchange = () => { CERT_TMP(CERT.type).freePos = r.value; prev(); });
  on('#ct-ren', async () => { const v2 = await promptBox('✏️ اسم الشهادة (كما يظهر في القائمة)', certName(CERT.type)); if (!v2) return; renameCert(CERT.type, v2); viewCerts(v); }, 'click');
  on('#ct-mgr', e => { saveSettings({ managerName: e.target.value.trim() }); prev(); });
  on('#ct-show', e => { CERT._open2 = e.target.open; }, 'toggle');
  $$('[data-shw]', v).forEach(c => c.onchange = () => { CERT_SHOW_TMP[CERT.type] = Object.assign({}, CERT_SHOW_TMP[CERT.type] || {}, { [c.dataset.shw]: c.checked }); prev(); });
  on('#sh-all', () => { const o = {}; (String(CERT.type).startsWith('u_') ? CUSTOM_PARTS : CERT_PARTS).forEach(([k]) => o[k] = true); CERT_SHOW_TMP[CERT.type] = o; re(); }, 'click');
  on('#sh-save', () => { const all = Object.assign({}, S.settings.certShow || {}); all[CERT.type] = certShow(CERT.type); saveSettings({ certShow: all }); delete CERT_SHOW_TMP[CERT.type]; toast('✔️ حُفظت العناصر الظاهرة كافتراضي'); }, 'click');
  on('#ct-savetxt', () => { const all = Object.assign({}, S.settings.certTexts || {}); all[CERT.type] = { title: $('#ct-title', v).value, body: $('#ct-body', v).value, free: $('#ct-free', v).value, freePos: ($('[name="ct-fp"]:checked', v) || {}).value || 'after' }; saveSettings({ certTexts: all }); toast('✔️ حُفظ النص'); }, 'click');
  on('#ct-resettxt', () => { const all = Object.assign({}, S.settings.certTexts || {}); delete all[CERT.type]; saveSettings({ certTexts: all }); delete CERT_EDIT[CERT.type]; re(); }, 'click');
  on('#ct-print', () => certOutput('print'), 'click'); on('#ct-pdf', () => certOutput('pdf'), 'click'); on('#ct-png', () => certOutput('png'), 'click'); on('#ct-word', () => certOutput('word'), 'click');
  on('#cu-new', () => certUploadDialog(), 'click');
  on('#cu-edit', () => certLayoutEditor(certDef(CERT.type)), 'click');
  on('#cu-del', async () => { const tp = certDef(CERT.type); if (await confirmBox(`حذف نموذج «${esc(tp.name)}»؟`, '🗑️ حذف')) { saveSettings({ certCustom: certCustomList().filter(x => x.id !== tp.id) }); CERT.type = 'appr'; re(); } }, 'click');
  prev();
}
function CERT_TMP(id) { return CERT_EDIT[id] = CERT_EDIT[id] || {}; }

function fitCerts(root) {
  $$('.cert-scale', root).forEach(w => { const c = $('.cert', w); const W = c.classList.contains('portrait') ? 794 : 1123, H = c.classList.contains('portrait') ? 1123 : 794; const k = Math.min(1, w.clientWidth / W); c.style.transform = `scale(${k})`; w.style.height = (H * k) + 'px'; });
}
window.addEventListener('resize', () => { const p = $('#ct-prev'); if (p) fitCerts(p); });

/* ——— الإخراج: طباعة / PDF / صورة ——— */
const CERT_FONTS = 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Amiri+Quran&family=Aref+Ruqaa:wght@400;700&family=Lalezar&family=Amiri:wght@400;700&family=Lemonada:wght@500;700&family=Marhey:wght@500;700&family=Noto+Naskh+Arabic:wght@500;700&family=Reem+Kufi:wght@500;700&family=Cairo:wght@500;700&family=Changa:wght@500;700&family=El+Messiri:wght@500;700&family=Rakkas&family=Scheherazade+New:wght@400;700&family=Mada:wght@500;700&display=swap';
async function certOutput(kind) {
  const L = certRecipients(); if (!L.length) return toast('لا يوجد مستلمون');
  const html = L.map(s => certHTML(s)).join('');
  const box = document.createElement('div'); box.innerHTML = html; await certLoadBgs(box, true);
  const name = certName(CERT.type) + (L.length === 1 ? ' - ' + L[0].name : '');
  const portrait = !!$('.cert.portrait', box);
  if (kind === 'print') {
    const w = window.open('', '_blank'); if (!w) return toast('اسمح بالنوافذ المنبثقة للطباعة');
    w.document.write(`<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>${esc(name)}</title><link rel="stylesheet" href="${CERT_FONTS}"><link rel="stylesheet" href="${new URL('css/style.css', location.href).href}">
      <style>@page{size:A4 ${portrait ? 'portrait' : 'landscape'};margin:0}html,body{margin:0;padding:0;background:#fff}.cert{transform:none!important;margin:0;page-break-after:always;break-after:page}.cert:last-child{page-break-after:auto}</style></head><body>${box.innerHTML}<script>document.fonts.ready.then(()=>setTimeout(()=>{print()},500))<\/script></body></html>`);
    w.document.close(); return;
  }
  toast('⏳ جاري التجهيز…', 4000);
  try {
    if (kind === 'pdf') await loadScript('https://cdn.jsdelivr.net/npm/html2pdf.js@0.10.1/dist/html2pdf.bundle.min.js');
    else if (typeof html2canvas !== 'function') await loadScript('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js');
  } catch (e) { return toast('تعذر تحميل أداة التصدير — تحقق من الإنترنت، أو استخدم «طباعة» ثم «حفظ كـ PDF»'); }
  const holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:0;top:0;z-index:-5;background:#fff;pointer-events:none'; holder.innerHTML = box.innerHTML; document.body.appendChild(holder);
  await document.fonts.ready; await new Promise(r => setTimeout(r, 500));
  try {
    if (kind === 'png' || kind === 'word') {
      const cs = $$('.cert', holder); const imgs = [];
      for (let i = 0; i < cs.length; i++) { if (cs.length > 3) toast(`⏳ ${i + 1} من ${cs.length}…`, 1500); const c = await html2canvas(cs[i], { scale: 2, useCORS: true, backgroundColor: '#fff' }); imgs.push(c.toDataURL(kind === 'png' ? 'image/png' : 'image/jpeg', .93)); }
      if (kind === 'png') { for (let i = 0; i < imgs.length; i++) { const a = document.createElement('a'); a.href = imgs[i]; a.download = (L.length > 1 ? certName(CERT.type) + ' - ' + (L[i].name || i + 1) : name) + '.png'; a.click(); if (imgs.length > 1) await new Promise(r => setTimeout(r, 450)); } }
      else certWord(imgs, name, portrait);
    } else {
      await html2pdf().set({ margin: 0, filename: name + '.pdf', image: { type: 'jpeg', quality: .95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'px', format: portrait ? [794, 1123] : [1123, 794], orientation: portrait ? 'portrait' : 'landscape', hotfixes: ['px_scaling'] }, pagebreak: { mode: ['css'], after: '.cert' } }).from(holder).save();
    }
    toast('✔️ تم');
  } catch (e) { console.error(e); toast('تعذر الإنشاء (' + String(e && e.message || e).slice(0, 80) + ') — استخدم «طباعة» ثم «حفظ كـ PDF»', 6000); }
  holder.remove();
}

/* ===================== 📤 رفع نماذج الشهادات (من الجهاز أو الإنترنت) ===================== */
const CBG = {}; // صور الخلفيات المحمّلة
function certBgSrc(tp) { if (tp.bgData) return tp.bgData; if (tp.bgId && CBG[tp.bgId]) return CBG[tp.bgId]; if (tp.bgId) { try { const c = localStorage.getItem('tz_cimg_' + tp.bgId); if (c) return CBG[tp.bgId] = c; } catch (e) {} return ''; } return tp.bgUrl || ''; }
async function certLoadBgs(root, wait) {
  const ims = $$('.cert-u', root); const need = [...new Set(ims.map(x => certDef(x.dataset.tp)).filter(tp => tp && tp.bgId && !certBgSrc(tp)).map(tp => tp.bgId))];
  const job = Promise.all(need.map(async id => { try { const r = await api('certImg', { id }); if (r.ok) { CBG[id] = r.data; try { localStorage.setItem('tz_cimg_' + id, r.data); } catch (e) {} } } catch (e) {} }))
    .then(() => $$('.cert-u', root).forEach(el => { const tp = certDef(el.dataset.tp); const im = $('.cert-ubg', el); if (tp && im && !im.getAttribute('src')) im.src = certBgSrc(tp); }));
  if (wait) await job;
}
function imgDims(src) { return new Promise(ok => { const im = new Image(); im.onload = () => ok({ w: im.naturalWidth, h: im.naturalHeight, im }); im.onerror = () => ok(null); im.src = src; }); }
/* سطوع منطقة لاختيار لون النص المناسب تلقائياً */
function regionLight(im, x0, y0, x1, y1) { try { const c = document.createElement('canvas'); c.width = 60; c.height = 42; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 60, 42); const d = g.getImageData(Math.floor(x0 * 60), Math.floor(y0 * 42), Math.max(1, Math.floor((x1 - x0) * 60)), Math.max(1, Math.floor((y1 - y0) * 42))).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; return s / (d.length / 4); } catch (e) { return 200; } }
function defaultLayout(orient, light) {
  const col = light < 120 ? '#ffffff' : '#1f3b38'; const P = orient === 'p';
  return { title: { on: true, x: 15, y: P ? 16 : 17, w: 70, size: P ? 54 : 58, color: light < 120 ? '#ffe082' : '#0f5c55', font: "'Aref Ruqaa'" }, logos: { on: false, x: 6, y: 4, w: 88, size: 20, color: col },
    intro: { on: true, x: 15, y: P ? 30 : 31, w: 70, size: 22, color: col }, name: { on: true, x: 15, y: P ? 37 : 39, w: 70, size: P ? 36 : 40, color: light < 120 ? '#fff' : '#b8860b', font: "'Aref Ruqaa'" }, body: { on: true, x: 15, y: P ? 48 : 52, w: 70, size: 22, color: col },
    date: { on: true, x: 35, y: P ? 80 : 78, w: 30, size: 16, color: col }, sig1: { on: true, x: P ? 8 : 10, y: P ? 86 : 84, w: 26, size: 17, color: col }, sig2: { on: true, x: P ? 66 : 64, y: P ? 86 : 84, w: 26, size: 17, color: col } };
}
function certUploadDialog() {
  const m = modal({ title: '📤 رفع نموذج شهادة', body: `
    <p class="small muted" style="margin-top:0">ارفع تصميم شهادة (صورة) من جهازك أو ضع رابط صورة من الإنترنت. سأضبطه تلقائياً على مقاس A4، وأضع الاسم والنص والتاريخ والتوقيعات في أنسب مكان، ثم يمكنك تحريكها وتعديلها. يُفضّل تصميم بمساحة فارغة في الوسط.</p>
    <div class="field"><label>اسم النموذج</label><input class="inp" id="cu-name" placeholder="مثال: شهادة الحفّاظ المتميزين"></div>
    <div class="field"><label>📁 من الجهاز</label><input type="file" class="inp" id="cu-file" accept="image/*,.pdf"></div>
    <div class="field"><label>🌐 أو رابط صورة من الإنترنت</label><input class="inp" id="cu-url" dir="ltr" placeholder="https://…/certificate.png"></div>
    <div class="field"><label>نوع النص المستخدم معه</label><select class="inp" id="cu-base">${CERT_TYPES.map(t => `<option value="${t.id}">${t.icon} نص ${t.name}</option>`).join('')}</select></div>
    <div id="cu-st" class="small"></div>`, foot: '<button class="btn" data-ok>✨ رفع وضبط تلقائي</button>' });
  $('[data-ok]', m.el).onclick = async () => {
    const st = $('#cu-st', m.el); const name = $('#cu-name', m.el).value.trim() || 'نموذج شهادة'; const f = $('#cu-file', m.el).files[0]; const url = $('#cu-url', m.el).value.trim();
    if (!f && !url) return toast('اختر صورة أو ضع رابطاً');
    const b = $('[data-ok]', m.el); b.disabled = true;
    try {
      let data = '', bgId = '', bgUrl = '';
      if (f) { st.textContent = '⏳ جاري تجهيز الصورة…'; if (/pdf/i.test(f.type)) data = await pdfFirstPage(f); else data = await resizeImage(f, 2000); }
      else if (!isLocal()) { st.textContent = '⏳ جاري جلب الصورة من الإنترنت…'; const r = await api('certFetch', { url }); if (!r.ok) throw new Error(r.error || 'تعذر جلب الصورة'); bgId = r.id; data = r.data; CBG[bgId] = data; }
      else { st.textContent = '⏳ جاري جلب الصورة…'; try { const bl = await (await fetch(url)).blob(); data = await resizeImage(new File([bl], 'x', { type: bl.type }), 2000); } catch (e) { bgUrl = url; data = url; } }
      const d = await imgDims(data); if (!d) throw new Error('الملف ليس صورة صالحة');
      const orient = d.h > d.w * 1.05 ? 'p' : 'l';
      const light = regionLight(d.im, .2, .3, .8, .75);
      let layout = defaultLayout(orient, light), veil = 0;
      if (!isLocal()) { st.textContent = '✨ جاري تحليل التصميم لوضع النصوص في أنسب مكان…'; try { const small = await resizeDataURL(data, 900); const r = await api('certLayout', { image: small.split(',')[1], orient }); if (r.ok && r.layout) { layout = mergeLayout(layout, r.layout); if (r.veil) veil = r.veil; } } catch (e) {} }
      if (data && !bgId && !bgUrl && !isLocal()) { st.textContent = '⏳ جاري حفظ النموذج…'; const up = await uploadFile(data, name + '.jpg', 'certs'); bgId = (String(up).match(/\/d\/([\w-]+)/) || [])[1] || ''; CBG[bgId] = data; try { localStorage.setItem('tz_cimg_' + bgId, data); } catch (e) {} }
      const base = certDef($('#cu-base', m.el).value);
      const tp = { id: 'u_' + uid(), name, orient, f: layout, veil, title: base.title, body: base.body, reason: base.reason || '', sem: base.sem, by: (S.me || {}).name || '' };
      if (bgId) tp.bgId = bgId; else if (bgUrl) tp.bgUrl = bgUrl; else tp.bgData = data;
      saveSettings({ certCustom: certCustomList().concat(tp) }); CERT.type = tp.id; m.close(); toast('✔️ أُضيف النموذج — يمكنك ضبط مواضع النصوص'); render(); setTimeout(() => certLayoutEditor(tp), 300);
    } catch (e) { st.textContent = '⚠️ ' + e.message; b.disabled = false; }
  };
}
function mergeLayout(base, ai) { const out = JSON.parse(JSON.stringify(base)); Object.keys(ai || {}).forEach(k => { if (out[k] && ai[k] && typeof ai[k] === 'object') ['on', 'x', 'y', 'w', 'size', 'color'].forEach(p => { if (ai[k][p] != null && ai[k][p] !== '') out[k][p] = p === 'on' ? !!ai[k][p] : p === 'color' ? String(ai[k][p]) : +ai[k][p]; }); }); return out; }
function resizeDataURL(src, max) { return imgDims(src).then(d => { const k = Math.min(1, max / Math.max(d.w, d.h)); const c = document.createElement('canvas'); c.width = d.w * k; c.height = d.h * k; c.getContext('2d').drawImage(d.im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .8); }); }
async function pdfFirstPage(file) {
  await loadScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise; const pg = await pdf.getPage(1); const vp = pg.getViewport({ scale: 2 });
  const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; return c.toDataURL('image/jpeg', .9);
}
/* محرر المواضع: سحب النصوص، الحجم، اللون، الإظهار */
function certLayoutEditor(tp) {
  if (!tp) return; const T = JSON.parse(JSON.stringify(tp)); let sel = 'name';
  const sample = certRecipients()[0] || { name: 'محمد عبدالله', id: '' };
  const m = modal({ title: '🎯 ضبط مواضع النصوص — ' + esc(certName(tp.id) || tp.name), wide: true, body: `<div class="cert-ed"><div class="cert-scale" id="ce-prev"></div>
    <div class="card" style="margin-top:8px"><div class="small muted">اسحب أي نص بإصبعك أو بالفأرة لتغيير مكانه، ثم اضبط حجمه ولونه.</div>
      <div class="row" style="gap:4px;flex-wrap:wrap;margin:8px 0" id="ce-fields">${CUSTOM_FIELDS.map(([k, t]) => `<label class="chip" style="padding:5px 9px;cursor:pointer"><input type="checkbox" data-on="${k}" ${(T.f[k] || {}).on ? 'checked' : ''}> <span data-sel="${k}">${t}</span></label>`).join('')}</div>
      <div class="grid g4" id="ce-ctl"></div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px"><label class="small">🌫️ تفتيح الخلفية لوضوح الكتابة <input type="range" id="ce-veil" min="0" max="0.7" step="0.05" value="${T.veil || 0}"></label>
        <label class="small">موضع الصورة <select class="inp" id="ce-pos" style="width:auto;padding:3px">${[['center', 'الوسط'], ['top', 'أعلى'], ['bottom', 'أسفل']].map(([k, t]) => `<option value="${k}" ${(T.pos || 'center') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="small">الاتجاه <select class="inp" id="ce-or" style="width:auto;padding:3px"><option value="l" ${T.orient !== 'p' ? 'selected' : ''}>أفقي</option><option value="p" ${T.orient === 'p' ? 'selected' : ''}>عمودي</option></select></label>
        <button class="btn sm ghost" id="ce-auto">✨ إعادة الضبط التلقائي</button></div></div></div>`, foot: '<button class="btn" data-save>💾 حفظ</button>' });
  const el = m.el;
  const ctl = () => { const f = T.f[sel] || {}; $$('[data-sel]', el).forEach(x => x.parentElement.style.outline = x.dataset.sel === sel ? '2px solid var(--teal,#0f5c55)' : '');
    $('#ce-ctl', el).innerHTML = `<div class="field"><label>المحدد: ${CUSTOM_FIELDS.find(x => x[0] === sel)[1]}</label><div class="small muted">اضغط اسم الخانة لتحديدها</div></div>
      <div class="field"><label>الحجم: <b id="ce-sz">${f.size}</b></label><input type="range" min="10" max="90" value="${f.size}" data-p="size"></div>
      <div class="field"><label>العرض: <b>${Math.round(f.w)}%</b></label><input type="range" min="10" max="100" value="${f.w}" data-p="w"></div>
      <div class="field"><label>اللون والخط</label><div class="row" style="gap:4px"><input type="color" value="${f.color || '#000000'}" data-p="color" style="width:46px;height:36px;padding:0;border:0"><select class="inp" data-p="font" style="padding:4px">${CERT_FONT_LIST.map(([k, t]) => `<option value="${k}" ${(f.font || 'Tajawal') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`; };
  const draw = () => { const p = $('#ce-prev', el); const old = CERT.type; p.innerHTML = certCustomHTML(T, sample, null); fitCerts(el); certLoadBgs(p);
    $$('.cf', p).forEach(x => { x.classList.toggle('sel', x.dataset.f === sel); }); };
  draw(); ctl();
  el.addEventListener('click', e => { const s = e.target.closest('[data-sel]'); if (s) { sel = s.dataset.sel; ctl(); draw(); } });
  el.addEventListener('input', e => { const t = e.target; if (t.dataset.p) { const v = t.dataset.p === 'color' || t.dataset.p === 'font' ? t.value : +t.value; T.f[sel][t.dataset.p] = v; if (t.dataset.p === 'size') $('#ce-sz', el).textContent = v; draw(); }
    if (t.id === 'ce-veil') { T.veil = +t.value; draw(); } });
  el.addEventListener('change', e => { const t = e.target; if (t.dataset.on) { T.f[t.dataset.on].on = t.checked; sel = t.dataset.on; ctl(); draw(); } if (t.id === 'ce-pos') { T.pos = t.value; draw(); } if (t.id === 'ce-or') { T.orient = t.value; draw(); } if (t.dataset.p === 'font') { T.f[sel].font = t.value; draw(); } });
  $('#ce-auto', el).onclick = async () => { const d = await imgDims(certBgSrc(T)); T.f = defaultLayout(T.orient, d ? regionLight(d.im, .2, .3, .8, .75) : 200); draw(); ctl(); };
  // السحب
  let drag = null;
  $('#ce-prev', el).addEventListener('pointerdown', e => { const f = e.target.closest('.cf'); if (!f) return; e.preventDefault(); sel = f.dataset.f; ctl(); const c = $('.cert', el); const r = c.getBoundingClientRect(); drag = { k: sel, r, sx: e.clientX, sy: e.clientY, x0: T.f[sel].x, y0: T.f[sel].y }; f.setPointerCapture(e.pointerId); $$('.cf', el).forEach(x => x.classList.toggle('sel', x === f)); });
  $('#ce-prev', el).addEventListener('pointermove', e => { if (!drag) return; const f = T.f[drag.k]; f.x = Math.max(-5, Math.min(100 - f.w + 5, drag.x0 + (e.clientX - drag.sx) / drag.r.width * 100)); f.y = Math.max(-2, Math.min(98, drag.y0 + (e.clientY - drag.sy) / drag.r.height * 100)); const n = $(`.cf[data-f="${drag.k}"]`, el); n.style.left = f.x + '%'; n.style.top = f.y + '%'; });
  $('#ce-prev', el).addEventListener('pointerup', () => { drag = null; });
  $('[data-save]', el).onclick = () => { const list = certCustomList().map(x => x.id === T.id ? T : x); saveSettings({ certCustom: list }); m.close(); toast('✔️ حُفظ النموذج'); render(); };
}

function renameCert(id, name) {
  name = String(name || '').trim(); if (!name) return;
  if (String(id).startsWith('u_')) saveSettings({ certCustom: certCustomList().map(x => x.id === id ? Object.assign({}, x, { name }) : x) });
  else { const n = Object.assign({}, S.settings.certNames || {}); if (name === (certDef(id) || {}).name) delete n[id]; else n[id] = name; saveSettings({ certNames: n }); }
  toast('✔️ تم تغيير اسم الشهادة');
}
/* ——— الإعدادات ← 🎓 الشهادات: الأسماء والخطوط والأحجام ——— */
function certSettings(box) {
  const draw = () => {
    const st = certStyle(); const all = CERT_TYPES.concat(certCustomList());
    box.innerHTML = `<div class="card"><h3>🎓 أسماء الشهادات</h3><p class="small muted">الاسم الذي يظهر في قائمة الشهادات. (عنوان الشهادة المطبوع يُعدّل من «✏️ تعديل نص الشهادة» في صفحة الشهادات)</p>
      ${all.map(t => `<div class="row" style="gap:6px;margin-bottom:6px"><span style="font-size:22px;width:30px">${t.icon || '🖼️'}</span><input class="inp" data-cn="${t.id}" value="${esc(certName(t.id))}" style="flex:1">${(S.settings.certNames || {})[t.id] ? `<button class="btn sm ghost" data-cnr="${t.id}" title="الاسم الأصلي">↩️</button>` : ''}</div>`).join('')}</div>
    <div class="card"><h3>🔤 الخطوط وأحجامها في الشهادات</h3><p class="small muted">تُطبّق على كل الشهادات (الجاهزة والمرفوعة). شاهد المعاينة بالأسفل.</p>
      <div class="grid g2">${CERT_STYLE_PARTS.map(([k, t]) => `<div class="card" style="padding:10px;margin:0"><b>${t}</b>
        <div class="row" style="gap:6px;margin-top:6px"><select class="inp" data-sf="${k}" style="flex:1">${CERT_FONT_LIST.map(([f, n]) => `<option value="${esc(f)}" ${st[k].font === f ? 'selected' : ''} style="font-family:${esc(f)}">${n}</option>`).join('')}</select>
        <label class="small" style="white-space:nowrap">الحجم <input type="number" class="inp" data-ss="${k}" value="${st[k].size}" min="10" max="110" style="width:72px;padding:4px"></label></div>
        <div style="font-family:${esc(st[k].font)};font-size:${Math.min(st[k].size, 44)}px;margin-top:6px;line-height:1.4;color:#0f5c55">${k === 'name' ? 'إبراهيم محمد' : k === 'title' ? 'شهادة تقدير' : 'تتقدم إدارة المجمع بالشكر'}</div></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="cs-def">↩️ الخطوط الافتراضية</button></div></div>
    <div class="card"><h3>👁️ معاينة</h3><div class="cert-scale" id="cs-prev"></div></div>`;
    const s0 = activeStudents()[0] || { name: 'إبراهيم محمد', id: '' }; const keep = CERT.type; if (String(CERT.type).startsWith('u_') && !certDef(CERT.type)) CERT.type = 'appr';
    $('#cs-prev', box).innerHTML = certHTML(s0); fitCerts(box); certLoadBgs(box);
  };
  const setSt = (k, p, v) => { const cs = Object.assign({}, S.settings.certStyle || {}); cs[k] = Object.assign({}, cs[k] || {}, { [p]: v }); saveSettings({ certStyle: cs }); draw(); };
  box.onchange = e => { const t = e.target; if (t.dataset.sf) setSt(t.dataset.sf, 'font', t.value); if (t.dataset.ss) setSt(t.dataset.ss, 'size', Math.max(10, Math.min(110, +t.value || 20)));
    if (t.dataset.cn) { renameCert(t.dataset.cn, t.value); draw(); } };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'cs-def') { saveSettings({ certStyle: null }); toast('↩️ أُعيدت الخطوط الافتراضية'); draw(); }
    if (b.dataset.cnr) { const n = Object.assign({}, S.settings.certNames || {}); delete n[b.dataset.cnr]; saveSettings({ certNames: n }); draw(); } };
  draw();
}

/* ملف Word: كل شهادة صفحة كاملة بنفس شكلها تماماً (صورة عالية الدقة داخل الصفحة) */
function certWord(imgs, name, portrait) {
  const W = portrait ? 595.3 : 841.9, H = portrait ? 841.9 : 595.3;
  const parts = imgs.map((d, i) => ({ fn: 'cert' + i + '.jpg', b64: d.split(',')[1] }));
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(name)}</title>
  <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>90</w:Zoom></w:WordDocument></xml><![endif]-->
  <style>@page Section1{size:${W}pt ${H}pt;${portrait ? '' : 'mso-page-orientation:landscape;'}margin:0pt 0pt 0pt 0pt;mso-header-margin:0;mso-footer-margin:0}div.Section1{page:Section1}p{margin:0;line-height:0}</style></head>
  <body><div class="Section1">${parts.map((p, i) => `${i ? '<br clear=all style="page-break-before:always">' : ''}<p><img src="file:///C:/tz/${p.fn}" width="${Math.round(W * 1.333)}" height="${Math.round(H * 1.333) - 2}" style="width:${W}pt;height:${H - 1}pt"></p>`).join('')}</div></body></html>`;
  const B = '----=_NextPart_CERT_' + Date.now(); const wrap = x => x.replace(/.{76}/g, '$&\r\n');
  const u8 = str => { const by = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < by.length; i += 8192) bin += String.fromCharCode.apply(null, by.subarray(i, i + 8192)); return btoa(bin); };
  let mht = `MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary="${B}"; type="text/html"\r\n\r\n--${B}\r\nContent-Type: text/html; charset="utf-8"\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///C:/tz/doc.htm\r\n\r\n${wrap(u8(html))}\r\n`;
  parts.forEach(p => { mht += `--${B}\r\nContent-Type: image/jpeg\r\nContent-Transfer-Encoding: base64\r\nContent-Location: file:///C:/tz/${p.fn}\r\n\r\n${wrap(p.b64)}\r\n`; });
  mht += `--${B}--\r\n`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([mht], { type: 'application/msword' })); a.download = name + '.doc'; a.click();
}
