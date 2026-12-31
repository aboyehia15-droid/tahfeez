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
  { id: 'sem2', name: 'شهادة الفصل الدراسي الثاني', icon: '🌙', title: 'شهادة الفصل الدراسي الثاني', sem: 2,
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
const CERT_FONT_LIST = [['Tajawal', 'تجوال — واضح'], ["'Aref Ruqaa'", 'الرقعة — زخرفي'], ['Lalezar', 'لاله زار — عريض للأطفال'], ['Lemonada', 'ليمونادة — طفولي مرح'], ['Marhey', 'مرحي — طفولي'], ['Amiri', 'الأميري — نسخ'], ["'Noto Naskh Arabic'", 'نسخ نوتو'], ["'Reem Kufi'", 'ريم كوفي'], ['Cairo', 'القاهرة'], ['Changa', 'شانغا'], ["'El Messiri'", 'المسيري'], ['Rakkas', 'رقّاص — عناوين'], ["'Scheherazade New'", 'شهرزاد — نسخ تقليدي'], ['Mada', 'مدى'], ['Almarai', 'المراعي — حديث واضح'], ["'Noto Kufi Arabic'", 'كوفي نوتو'], ['Kufam', 'كوفام — كوفي مزخرف'], ["'Baloo Bhaijaan 2'", 'بالو — مدوّر للأطفال'], ['Katibeh', 'كاتبة — عناوين'], ['Jomhuria', 'جمهورية — عريض جداً'], ['Mirza', 'ميرزا — نسخ أنيق'], ['Lateef', 'لطيف — نسخ'], ["'Markazi Text'", 'مركزي — نسخ حديث'], ['Vibes', 'فايبز — زخرفي'], ['Gulzar', 'كلزار — نستعليق'], ['Ruwudu', 'رُوُدو — ديواني'], ["'Readex Pro'", 'ريدكس — بسيط'], ["'IBM Plex Sans Arabic'", 'آي بي إم — رسمي']];
const CERT_STYLE_PARTS = [['title', 'عنوان الشهادة', "'Aref Ruqaa'", 66], ['name', 'اسم الطالب', "'Aref Ruqaa'", 52], ['body', 'نص الشهادة', 'Tajawal', 27], ['free', 'النص الحر الإضافي', 'Tajawal', 22], ['org', 'اسم المجمع والبرنامج', 'Tajawal', 19]];
function certStyle() { const st = S.settings.certStyle || {}; const o = {}; CERT_STYLE_PARTS.forEach(([k, , f, z]) => o[k] = Object.assign({ font: f, size: z }, st[k] || {})); return o; }
function certStyleVars() { const st = certStyle(); return CERT_STYLE_PARTS.map(([k]) => `--${k}-f:${st[k].font};--${k}-s:${st[k].size}px${st[k].color ? `;--${k}-c:${st[k].color}` : ''}`).join(';'); }
const certCol = k => (certStyle()[k] || {}).color || '';
const CERT_SIZE_LIST = [14, 16, 18, 20, 22, 24, 26, 28, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 72, 80, 90];
const CERT_COLORS = [['', 'الأصلي'], ['#0f5c55', 'فيروزي داكن'], ['#00897b', 'فيروزي'], ['#1e7b34', 'أخضر'], ['#558b2f', 'أخضر زيتي'], ['#b8860b', 'ذهبي'], ['#c9a227', 'ذهبي فاتح'], ['#1446be', 'أزرق'], ['#0d47a1', 'كحلي'], ['#0288d1', 'سماوي'], ['#6a1b9a', 'بنفسجي'], ['#ad1457', 'وردي'], ['#c62828', 'أحمر'], ['#8d1c1c', 'عنابي'], ['#e65100', 'برتقالي'], ['#5d4037', 'بني'], ['#455a64', 'رمادي'], ['#212121', 'أسود']];
const CERT_COLOR_SWATCH = ['#0f5c55', '#1e7b34', '#b8860b', '#c62828', '#1446be', '#6a1b9a', '#e65100', '#212121'];
const CERT_EDIT = {}; // تعديلات النص غير المحفوظة (للشهادة الحالية فقط)
const certTexts = id => Object.assign({ free: '' }, certDef(id) || {}, (S.settings.certTexts || {})[id] || {}, CERT_EDIT[id] || {});
/* ——— العناصر الظاهرة في الشهادة (اختيارية) ——— */
const CERT_PARTS = [['logoR', 'الشعار الأيمن'], ['logoL', 'الشعار الأيسر'], ['bsm', 'البسملة'], ['org', 'اسم المجمع والبرنامج'], ['title', 'العنوان'], ['body', 'نص الشهادة'], ['free', 'النص الحر'],
  ['st_att', 'نسبة الحضور', 1], ['st_hifz', 'أوجه الحفظ', 1], ['st_rev', 'أوجه المراجعة', 1], ['st_noor', 'دروس النورانية', 1], ['st_zad', 'زاد الطفل', 1], ['st_cur', 'دروس المناهج', 1], ['st_grade', 'التقدير العام', 1], ['sur', 'السور المحفوظة', 1],
  ['dateH', 'التاريخ الهجري'], ['dateG', 'التاريخ الميلادي'], ['sigT', 'توقيع المعلم'], ['sigM', 'توقيع المدير'], ['stamp', 'الختم'], ['deco', 'النجوم والزينة'], ['ill', 'الرسومات (بالونات، سحب، كأس…)']];
const CUSTOM_PARTS = [['stamp', 'الختم'], ['stats', 'ملخص الإنجاز (الحضور والحفظ…)'], ['title', 'العنوان'], ['intro', 'المقدمة'], ['name', 'الاسم'], ['body', 'نص الشهادة'], ['free', 'النص الحر'], ['date', 'التاريخ'], ['sig1', 'توقيع المعلم'], ['sig2', 'توقيع المدير'], ['logos', 'الشعارات']];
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
/* ——— رسومات طفولية ——— */
const face = (r, c = '#5d4037') => `<circle cx="${-r * .32}" cy="${-r * .12}" r="${r * .09}" fill="${c}"/><circle cx="${r * .32}" cy="${-r * .12}" r="${r * .09}" fill="${c}"/><path d="M${-r * .32} ${r * .18} Q0 ${r * .45} ${r * .32} ${r * .18}" stroke="${c}" stroke-width="${Math.max(2, r * .07)}" fill="none" stroke-linecap="round"/><circle cx="${-r * .55}" cy="${r * .15}" r="${r * .1}" fill="#ff8a80" opacity=".7"/><circle cx="${r * .55}" cy="${r * .15}" r="${r * .1}" fill="#ff8a80" opacity=".7"/>`;
const faceStar = (x, y, r, c, rot = 0) => `<g class="ill" transform="translate(${x} ${y}) rotate(${rot})">${star(0, 0, r, c)}<g transform="translate(0 ${r * .08})">${face(r * .5)}</g></g>`;
const sunny = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -58 L7 -44 L-7 -44Z" fill="#ffb300" transform="rotate(${i * 30})"/>`).join('')}<circle r="40" fill="#ffd54f" stroke="#ffb300" stroke-width="4"/>${face(40)}</g>`;
const moon = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M10 -46 A 46 46 0 1 0 10 46 A 36 36 0 1 1 10 -46Z" fill="#ffe082" stroke="#ffca28" stroke-width="3"/><circle cx="-24" cy="-6" r="3.4" fill="#5d4037"/><path d="M-32 10 Q-24 18 -16 10" stroke="#5d4037" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-34" cy="4" r="4" fill="#ff8a80" opacity=".7"/></g>`;
const fcloud = (x, y, s = 1, c = '#fff') => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><g fill="${c}" stroke="#bfd9f2" stroke-width="2"><circle cx="0" cy="20" r="22"/><circle cx="28" cy="6" r="28"/><circle cx="60" cy="18" r="22"/></g><rect x="0" y="16" width="62" height="26" rx="13" fill="${c}"/><g transform="translate(30 22)">${face(16, '#607d8b')}</g></g>`;
const kite = (x, y, c1, c2, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s}) rotate(-12)"><path d="M0 -50 L34 0 L0 60 L-34 0Z" fill="${c1}"/><path d="M0 -50 L0 60 M-34 0 L34 0" stroke="#fff" stroke-width="2.5"/><path d="M0 -50 L34 0 L0 0Z" fill="${c2}"/><path d="M0 60 C 10 80, -12 92, 2 112 C 14 128, -8 140, 4 158" stroke="#90a4ae" stroke-width="2" fill="none"/>${[78, 104, 132].map((yy, i) => `<path d="M-8 ${yy} L8 ${yy + 6} L-8 ${yy + 12}Z" fill="${i % 2 ? c1 : c2}"/>`).join('')}</g>`;
const lantern = (x, y, c, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M0 -70 V-46" stroke="#8d6e63" stroke-width="2"/><path d="M-14 -46 H14 L18 -38 H-18Z" fill="#8d6e63"/><path d="M-20 -38 Q-28 0 -16 28 H16 Q28 0 20 -38Z" fill="${c}" stroke="#8d6e63" stroke-width="2"/><path d="M-8 -30 Q-12 0 -6 22 M8 -30 Q12 0 6 22" stroke="#fff3" stroke-width="3" fill="none"/><ellipse cx="0" cy="-2" rx="7" ry="13" fill="#fff59d" opacity=".9"/><path d="M-16 28 H16 L10 38 H-10Z" fill="#8d6e63"/></g>`;
const bunting = (y, cols, x0 = 230, x1 = 893, n = 13) => { const w = (x1 - x0) / n; return `<g class="ill"><path d="M${x0} ${y} Q ${(x0 + x1) / 2} ${y + 22} ${x1} ${y}" stroke="#a1887f" stroke-width="2" fill="none"/>${Array.from({ length: n }, (_, i) => { const xa = x0 + i * w, xb = xa + w, sag = t => y + 22 * 4 * t * (1 - t); const ta = (xa - x0) / (x1 - x0), tb = (xb - x0) / (x1 - x0); return `<path d="M${xa + 2} ${sag(ta).toFixed(1)} L${xb - 2} ${sag(tb).toFixed(1)} L${(xa + xb) / 2} ${(sag((ta + tb) / 2) + 26).toFixed(1)}Z" fill="${cols[i % cols.length]}"/>`; }).join('')}</g>`; };
const grass = (c1, c2) => `<g class="ill"><path d="M0 794 V748 Q 60 724 120 748 T 240 748 T 360 748 V794Z" fill="${c1}"/><path d="M763 794 V748 Q 823 724 883 748 T 1003 748 T 1123 748 V794Z" fill="${c1}"/><path d="M0 794 V766 Q 90 748 180 766 T 360 766 V794Z M763 794 V766 Q 853 748 943 766 T 1123 766 V794Z" fill="${c2}"/></g>`;
const bookCute = (x, y, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M0 -6 C -20 -18, -46 -18, -60 -10 V40 C -46 32, -20 32, 0 44Z" fill="#4fc3f7" stroke="#0277bd" stroke-width="3"/><path d="M0 -6 C 20 -18, 46 -18, 60 -10 V40 C 46 32, 20 32, 0 44Z" fill="#81d4fa" stroke="#0277bd" stroke-width="3"/><g transform="translate(-30 12)">${face(14, '#01579b')}</g>${star(30, 10, 11, '#ffd54f')}</g>`;
const hotAir = (x, y, c1, c2, s = 1) => `<g class="ill" transform="translate(${x} ${y}) scale(${s})"><path d="M0 -60 C 40 -60, 52 -20, 30 14 L12 34 H-12 L-30 14 C -52 -20, -40 -60, 0 -60Z" fill="${c1}"/><path d="M0 -60 C 16 -60, 20 -20, 10 14 L5 34 H-5 L-10 14 C -20 -20, -16 -60, 0 -60Z" fill="${c2}"/><path d="M-12 34 L-9 48 M12 34 L9 48" stroke="#8d6e63" stroke-width="2"/><rect x="-11" y="48" width="22" height="16" rx="3" fill="#a1887f"/></g>`;
const dots = (cols, seed) => { let r = seed, o = ''; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 40; i++) { const side = i % 4; const x = side === 0 ? 20 + rnd() * 40 : side === 1 ? 1063 + rnd() * 40 : 80 + rnd() * 963; const y = side < 2 ? 80 + rnd() * 634 : side === 2 ? 14 + rnd() * 30 : 750 + rnd() * 30; o += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(3 + rnd() * 5).toFixed(1)}" fill="${cols[i % cols.length]}" opacity=".55"/>`; } return `<g class="deco">${o}</g>`; };
/* إطار متموّج لطيف */
const wavyFrame = (c, w = 9, m = 22) => { const X0 = m, Y0 = m, X1 = 1123 - m, Y1 = 794 - m, A = 9; let d = `M${X0} ${Y0 + 30}`; const seg = (x0, y0, x1, y1) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 46)); let out = ''; for (let i = 1; i <= n; i++) { const xa = x0 + (x1 - x0) * (i - .5) / n, ya = y0 + (y1 - y0) * (i - .5) / n, xb = x0 + (x1 - x0) * i / n, yb = y0 + (y1 - y0) * i / n; const nx = -(y1 - y0) / Math.hypot(x1 - x0, y1 - y0), ny = (x1 - x0) / Math.hypot(x1 - x0, y1 - y0); out += ` Q${(xa - nx * A).toFixed(1)} ${(ya - ny * A).toFixed(1)} ${xb.toFixed(1)} ${yb.toFixed(1)}`; } return out; };
  d += ` Q${X0} ${Y0} ${X0 + 30} ${Y0}` + seg(X0 + 30, Y0, X1 - 30, Y0) + ` Q${X1} ${Y0} ${X1} ${Y0 + 30}` + seg(X1, Y0 + 30, X1, Y1 - 30) + ` Q${X1} ${Y1} ${X1 - 30} ${Y1}` + seg(X1 - 30, Y1, X0 + 30, Y1) + ` Q${X0} ${Y1} ${X0} ${Y1 - 30}` + seg(X0, Y1 - 30, X0, Y0 + 30) + 'Z';
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`; };
const CERT_THEME = {
  // ⭐ تقدير: نجوم مبتسمة وإطار ذهبي متموّج
  appr: { c1: '#0f5c55', c2: '#d4a017', bg: '#fffdf5', title: '#0f5c55', name: '#b8860b',
    svg: () => `<defs><radialGradient id="ga" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fff4d6"/></radialGradient></defs><rect width="1123" height="794" fill="url(#ga)"/>
      ${wavyFrame('#d4a017', 10)}<rect x="40" y="40" width="1043" height="714" rx="26" fill="none" stroke="#0f5c55" stroke-width="2.5" stroke-dasharray="3 9" stroke-linecap="round"/>
      ${faceStar(255, 78, 26, '#ffca28', -12)}${faceStar(868, 78, 26, '#ffca28', 12)}${faceStar(66, 300, 22, '#ffcc80', 6)}${faceStar(1057, 300, 22, '#ffcc80', -6)}${faceStar(82, 700, 28, '#4db6ac', 8)}${faceStar(1041, 700, 28, '#4db6ac', -8)}
      ${star(150, 60, 10, '#d4a017')}${star(973, 60, 10, '#d4a017')}${star(60, 400, 9, '#80cbc4')}${star(1063, 400, 9, '#80cbc4')}${dots(['#d4a017', '#4db6ac', '#ffcc80'], 7)}` },
  // 💐 شكر: زهور وبالونات وقلوب
  thanks: { c1: '#2e7d32', c2: '#ec407a', bg: '#f4fbf4', title: '#2e7d32', name: '#c2185b',
    svg: () => `<rect width="1123" height="794" fill="#f6fcf5"/>${wavyFrame('#81c784', 10)}<rect x="40" y="40" width="1043" height="714" rx="26" fill="none" stroke="#f48fb1" stroke-width="2.5" stroke-dasharray="12 8"/>
      ${grass('#a5d6a7', '#66bb6a')}${flower(60, 742, 14, '#f06292')}${flower(118, 758, 11, '#ffb74d')}${flower(176, 744, 13, '#ba68c8')}${flower(1063, 742, 14, '#f06292')}${flower(1005, 758, 11, '#ffb74d')}${flower(947, 744, 13, '#ba68c8')}
      ${balloon(70, 330, '#ef5350', .9)}${balloon(118, 360, '#f8bbd0', .75)}${balloon(1053, 330, '#ffca28', .9)}${balloon(1005, 360, '#f8bbd0', .75)}${heart(70, 250, 1.6, '#f06292')}${heart(1040, 250, 1.6, '#f06292')}
      ${dots(['#f06292', '#81c784', '#ffb74d'], 3)}` },
  // 🌤️ الفصل الأول: شمس مبتسمة وغيوم وطائرة ورقية
  sem1: { c1: '#1565c0', c2: '#ffb300', bg: '#eef7ff', title: '#1565c0', name: '#e65100',
    svg: () => `<defs><linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4ecff"/><stop offset=".7" stop-color="#fffdf2"/></linearGradient></defs><rect width="1123" height="794" fill="url(#sky1)"/>
      ${wavyFrame('#42a5f5', 10)}<rect x="40" y="40" width="1043" height="714" rx="26" fill="none" stroke="#ffb300" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/>
      ${sunny(250, 82, .62)}${fcloud(820, 50, .75)}${fcloud(36, 300, .7)}${fcloud(1036, 300, .7)}${kite(1050, 520, '#ef5350', '#ffca28', .7)}${bookCute(95, 560, .9)}${grass('#c5e1a5', '#9ccc65')}
      ${dots(['#ffb300', '#42a5f5', '#9ccc65'], 11)}` },
  // 🌙 الفصل الثاني: هلال مبتسم ونجوم وفوانيس
  sem2: { c1: '#4527a0', c2: '#fb8c00', bg: '#f6f3ff', title: '#4527a0', name: '#e65100',
    svg: () => `<defs><linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e3ff"/><stop offset=".75" stop-color="#fffaf3"/></linearGradient></defs><rect width="1123" height="794" fill="url(#sky2)"/>
      ${wavyFrame('#7e57c2', 10)}<rect x="40" y="40" width="1043" height="714" rx="26" fill="none" stroke="#fb8c00" stroke-width="2.5" stroke-dasharray="16 8"/>
      ${moon(870, 86, .72)}${faceStar(812, 60, 14, '#ffd54f', 10)}${faceStar(250, 78, 22, '#ffd54f', -10)}${faceStar(68, 300, 18, '#ffe082', 8)}${faceStar(1055, 300, 18, '#ffe082', -8)}${star(300, 120, 8, '#ffca28')}${star(60, 240, 7, '#b39ddb')}${star(1075, 260, 7, '#b39ddb')}
      ${lantern(80, 560, '#ffb74d', 1.05)}${lantern(1043, 560, '#9575cd', 1.05)}${lantern(140, 600, '#ef9a9a', .75)}${lantern(983, 600, '#80cbc4', .75)}
      ${dots(['#7e57c2', '#fb8c00', '#ffd54f'], 23)}` },
  // 🏆 إنجاز: كأس وميدالية ومناطيد
  achv: { c1: '#b8860b', c2: '#c62828', bg: '#fffaf0', title: '#a8740a', name: '#c62828',
    svg: () => `<defs><radialGradient id="glow" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#ffe9a8"/></radialGradient></defs><rect width="1123" height="794" fill="url(#glow)"/>
      ${wavyFrame('#c9a227', 12)}<rect x="40" y="40" width="1043" height="714" rx="24" fill="none" stroke="#c62828" stroke-width="2.5"/>
      ${medal(110, 640, 1.05)}<g class="ill" transform="translate(1013 640)">${trophy(0, 0, 1.2)}<g transform="translate(0 -14)">${face(14, '#8d5a00')}</g></g>${hotAir(85, 250, '#ef5350', '#ffca28', .9)}${hotAir(1040, 250, '#42a5f5', '#ffca28', .9)}
      ${faceStar(255, 80, 22, '#ffca28', -8)}${faceStar(868, 80, 22, '#ffca28', 8)}${confetti(60, 5, ['#fbc02d', '#c62828', '#1e88e5'])}` }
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
  const sig = shw(sh, 'sigT') || shw(sh, 'sigM') || shw(sh, 'stamp') ? `<div class="cert-sig">${shw(sh, 'sigT') && t ? `<div><b>${s.id ? 'معلم الحلقة' : 'المعلم'}</b><span>${esc(t.name)}</span><i></i></div>` : '<div></div>'}${shw(sh, 'stamp') ? `<div class="cert-stamp img"><img src="${stampUrl()}" alt="الختم"></div>` : '<div></div>'}${shw(sh, 'sigM') ? `<div><b>مدير المجمع</b><span>${esc(S.settings.managerName || '')}</span><i></i></div>` : '<div></div>'}</div>` : '';
  const dts = [shw(sh, 'dateH') ? hijri(CERT.date || todayISO()) : '', shw(sh, 'dateG') ? fmtDate(CERT.date || todayISO(), false) + 'م' : ''].filter(Boolean);
  const dateL = dts.length ? `<div class="cert-date">حُررت في: ${dts.join(' — ')}</div>` : '<div class="cert-date"></div>';
  if (String(id).startsWith('u_')) return certCustomHTML(certDef(id), s, st);
  const btp = certBgTp(id); if (btp) return certCustomHTML(btp, s, st);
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
const CERT_STAMPS = [['stamp', '🔵 الختم الأزرق'], ['stamp2', '🟢 الختم الملوّن'], ['stamp3', '🟢 الملوّن بشعار تعلّم']];
const stampKey = () => { const k = CERT.stampSel || S.settings.certStamp || 'stamp'; return CERT_STAMPS.some(x => x[0] === k) ? k : 'stamp'; };
const stampUrl = () => new URL('assets/certs/' + stampKey() + '.png?v=2', location.href).href;
const CUSTOM_FIELDS = [['stamp', 'الختم'], ['stats', 'ملخص الإنجاز'], ['title', 'العنوان'], ['intro', 'المقدمة'], ['name', 'الاسم'], ['body', 'نص الشهادة'], ['date', 'التاريخ'], ['sig1', 'توقيع المعلم'], ['sig2', 'توقيع المدير'], ['free', 'النص الحر'], ['logos', 'الشعارات']];
function splitBody(b) { const L = String(b || '').split('\n'); const i = L.findIndex(l => /\{الاسم\}/.test(l)); return i < 0 ? ['', b] : [L.slice(0, i).join('\n'), L.slice(i + 1).join('\n')]; }
/* ——— 🖼️ خلفيات جاهزة تُطبَّق على أي شهادة من النماذج الجاهزة (بنفس نصها) ——— */
const CL = (title, intro, name, body, date, s1, s2, x = 15, w = 70, tx = 25, tw = 50, stats = body + 10, free = body + 19) => ({ stats: { on: true, x: x + 4, y: stats, w: w - 8, size: 15, color: '#1f3b38' }, title: { on: true, x: tx, y: title, w: tw, size: 46, color: '#0f5c55', font: "'Aref Ruqaa'" }, logos: { on: false, x: 6, y: 4, w: 88, size: 20, color: '#1f3b38' },
  intro: { on: true, x, y: intro, w, size: 22, color: '#1f3b38' }, name: { on: true, x, y: name, w, size: 40, color: '#b8860b', font: "'Aref Ruqaa'" }, body: { on: true, x, y: body, w, size: 22, color: '#1f3b38' },
  free: { on: true, x, y: free, w, size: 19, color: '#1f3b38' }, date: { on: true, x: date[0], y: date[1], w: 30, size: 16, color: '#1f3b38' }, sig1: { on: true, x: s1[0], y: s1[1], w: 22, size: 16, color: '#1f3b38' }, sig2: { on: true, x: s2[0], y: s2[1], w: 22, size: 16, color: '#1f3b38' } });
const CERT_BGS = [
  { id: 'bg1', name: '🌿 الحديقة والفوانيس', f: Object.assign(CL(17, 30, 36, 44, [35, 84], [24, 75], [54, 75], 14, 72), { title: { on: true, x: 29, y: 18, w: 42, size: 40, color: '#0f5c55', font: "'Aref Ruqaa'" } }) },
  { id: 'bg2', name: '🎈 الاحتفال والبالونات', f: Object.assign(CL(17, 30, 36, 44, [35, 74], [16, 70], [62, 70], 14, 72), { title: { on: true, x: 29, y: 19, w: 42, size: 40, color: '#0f5c55', font: "'Aref Ruqaa'" } }) },
  { id: 'bg3', name: '📖 الذهبي والفيروزي', f: Object.assign(CL(20, 33, 39, 47, [35, 75], [22, 79], [54, 79], 12, 76, 24, 52), { logos: { on: true, x: 7, y: 18, w: 86, size: 18, color: '#1f3b38' }, title: { on: true, x: 24, y: 21, w: 52, size: 44, color: '#0f5c55', font: "'Aref Ruqaa'" } }) },
];
const certBgOf = id => { if (String(id).startsWith('u_')) return null; const k = CERT.bgSel && CERT.bgSel[id] !== undefined ? CERT.bgSel[id] : (S.settings.certBg || {})[id]; return CERT_BGS.find(b => b.id === k) || null; };
function certBgTp(id) { const b = certBgOf(id); if (!b) return null; const d = certDef(id) || {}; return Object.assign({ id, name: d.name, orient: 'l', bgUrl: new URL('assets/certs/' + b.id + '.jpg', location.href).href }, d, { f: JSON.parse(JSON.stringify((S.settings.certBgLayout || {})[b.id] || b.f)), bgId: undefined, bgData: undefined }); }
function certCustomHTML(tp, s, st) {
  tp.f.free = tp.f.free || { on: true, x: 15, y: tp.orient === 'p' ? 66 : 68, w: 70, size: 20, color: (tp.f.body || {}).color || '#1f3b38' };
  if (!tp.f.stamp) { const s1 = tp.f.sig1 || { y: 84 }; tp.f.stamp = { on: true, x: 43, y: Math.max(5, (s1.y || 84) - 9), w: 14, size: 16, color: '#1446be' }; }
  tp.f.intro = tp.f.intro || { on: true, x: 15, y: tp.orient === 'p' ? 30 : 31, w: 70, size: 22, color: (tp.f.body || {}).color || '#1f3b38' };
  const T0 = certTexts(tp.id); const c = s.id ? classOf(s) : null; const t = c ? teacherOf(c) : null;
  const val = k => k === 'title' ? esc(certFill(T0.title, s)) : k === 'name' ? `${esc(CERT.lqb)}: <b>${esc(s.name)}</b>` : k === 'intro' ? certLines(splitBody(T0.body)[0], s, st) : k === 'body' ? certLines(splitBody(T0.body)[1], s, st) : k === 'date' ? `${hijri(CERT.date || todayISO())}` : k === 'sig1' ? (t ? `<b>معلم الحلقة</b><br>${esc(t.name)}` : '') : k === 'sig2' ? `<b>مدير المجمع</b><br>${esc(S.settings.managerName || '')}` : k === 'logos' ? `<img src="${logoR()}"><span></span><img src="${logoL()}">` : k === 'free' ? certLines(T0.free || '', s, st) : k === 'stamp' ? `<img class="cf-stampimg" src="${stampUrl()}" alt="الختم">` : k === 'stats' ? (st ? (() => { const sh = certShow(tp.id); return `<div class="cert-stats">${st.items.filter(x => shw(sh, x[3])).map(([ic, l, v]) => `<div><span>${ic}</span><b>${v}</b><small>${l}</small></div>`).join('')}<div class="g"><span>⭐</span><b>${esc(st.grade)}</b><small>التقدير العام</small></div></div>`; })() : '') : '';
  const bg = certBgSrc(tp);
  return `<div class="cert cert-u ${tp.orient === 'p' ? 'portrait' : ''}" data-tp="${tp.id}" style="${certStyleVars()}"><img class="cert-ubg" src="${bg}" alt="" style="object-position:${tp.pos || 'center'}">${tp.veil ? `<div class="cert-veil" style="opacity:${tp.veil}"></div>` : ''}
    ${CUSTOM_FIELDS.filter(([k]) => (tp.f[k] || {}).on && shw(certShow(tp.id), k) && (k !== 'free' || T0.free) && (k !== 'stats' || st)).map(([k]) => { const f = tp.f[k]; const oc = certCol({ title: 'title', name: 'name', body: 'body', intro: 'body', free: 'free', logos: 'org', stats: 'body', date: 'body', sig1: 'body', sig2: 'body' }[k] || ''); return `<div class="cf cf-${k}" data-f="${k}" style="left:${f.x}%;top:${f.y}%;width:${f.w}%;font-size:${f.size}px;color:${(k !== 'stamp' && oc) || f.color};text-align:${f.align || 'center'};font-family:${f.font || 'Tajawal'}">${val(k)}</div>`; }).join('')}</div>`;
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
      ${String(CERT.type).startsWith('u_') ? '' : `<div class="field"><label>🖼️ تصميم الشهادة</label><div class="cbg-pick">${[{ id: '', name: '🎨 التصميم الأصلي' }].concat(CERT_BGS).map(b => { const on = ((certBgOf(CERT.type) || {}).id || '') === b.id; return `<button type="button" class="cbg ${on ? 'on' : ''}" data-cbg="${b.id}" title="${esc(b.name)}">${b.id ? `<img src="assets/certs/${b.id}-t.jpg" alt="">` : `<span class="cbg-o">${(certDef(CERT.type) || {}).icon || '⭐'}</span>`}<small>${esc(b.name)}</small></button>`; }).join('')}</div>${can('certsDesign') ? `<div class="small muted" style="margin-top:3px">التصميم المختار يُحفظ لهذا النوع من الشهادات.${certBgOf(CERT.type) ? ' <a href="javascript:void 0" id="cbg-adj">🎯 ضبط مواضع النصوص</a>' : ''}</div>` : ''}</div>`}
      ${can('certsDesign') ? `<div class="field"><label>🔤 الخطوط وأحجامها وألوانها <span class="small muted">(لكل الشهادات)</span></label><table class="ccol-t">${CERT_STYLE_PARTS.map(([k, n]) => { const sk = certStyle()[k]; return `<tr><td><b>${n}</b></td><td><select class="inp" data-qf="${k}">${CERT_FONT_LIST.map(([f, fn]) => `<option value="${esc(f)}" ${sk.font === f ? 'selected' : ''} style="font-family:${esc(f)}">${fn}</option>`).join('')}</select></td><td><select class="inp" data-qs="${k}">${[...new Set(CERT_SIZE_LIST.concat([+sk.size]))].sort((x, y) => x - y).map(z => `<option value="${z}" ${+sk.size === z ? 'selected' : ''}>${toAr(z)}</option>`).join('')}</select></td><td><select class="inp" data-qc="${k}" style="color:${sk.color || '#555'};font-weight:700">${CERT_COLORS.map(([c, cn]) => `<option value="${c}" ${(sk.color || '') === c ? 'selected' : ''} style="color:${c || '#555'};font-weight:700">● ${cn}</option>`).join('')}</select></td></tr>`; }).join('')}</table><button type="button" class="btn sm ghost" id="qreset" style="margin-top:4px">↩️ الخطوط والألوان الأصلية</button></div>` : ''}
      <div class="field"><label>🔏 شكل الختم <span class="small muted">(إظهاره أو إخفاؤه من «العناصر الظاهرة»)</span></label><div class="cbg-pick">${CERT_STAMPS.map(([k, n]) => `<button type="button" class="cbg st ${stampKey() === k ? 'on' : ''}" data-cst="${k}"><img src="assets/certs/${k}.png?v=2" alt=""><small>${n}</small></button>`).join('')}</div></div>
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
        <div class="row" style="flex-wrap:wrap;gap:5px">${(String(CERT.type).startsWith('u_') || certBgOf(CERT.type) ? CUSTOM_PARTS : CERT_PARTS.filter(x => !x[2] || sem)).map(([k, t]) => `<label class="chip" style="padding:5px 9px;cursor:pointer"><input type="checkbox" data-shw="${k}" ${shw(certShow(CERT.type), k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>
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
  const setQ = (k, p, val) => { const cs = Object.assign({}, S.settings.certStyle || {}); cs[k] = Object.assign({}, cs[k] || {}); if (val === '' || val == null) delete cs[k][p]; else cs[k][p] = val; saveSettings({ certStyle: cs }); re(); };
  $$('[data-qf]', v).forEach(i => i.onchange = () => setQ(i.dataset.qf, 'font', i.value));
  $$('[data-qs]', v).forEach(i => i.onchange = () => setQ(i.dataset.qs, 'size', +i.value));
  $$('[data-qc]', v).forEach(i => i.onchange = () => setQ(i.dataset.qc, 'color', i.value));
  on('#qreset', () => { saveSettings({ certStyle: null }); toast('↩️ أُعيدت الخطوط والألوان الأصلية'); re(); }, 'click');
  $$('[data-cst]', v).forEach(b => b.onclick = () => { CERT.stampSel = b.dataset.cst; if (can('certsDesign')) saveSettings({ certStamp: b.dataset.cst }); re(); });
  $$('[data-cbg]', v).forEach(b => b.onclick = () => { const k = b.dataset.cbg; CERT.bgSel = Object.assign({}, CERT.bgSel, { [CERT.type]: k }); if (can('certsDesign')) saveSettings({ certBg: Object.assign({}, S.settings.certBg || {}, { [CERT.type]: k }) }); re(); });
  on('#cbg-adj', () => { const b = certBgOf(CERT.type); const tp = certBgTp(CERT.type); tp._bgKey = b.id; certLayoutEditor(tp); }, 'click');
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
const CERT_FONTS = 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Amiri+Quran&family=Aref+Ruqaa:wght@400;700&family=Lalezar&family=Amiri:wght@400;700&family=Lemonada:wght@500;700&family=Marhey:wght@500;700&family=Noto+Naskh+Arabic:wght@500;700&family=Reem+Kufi:wght@500;700&family=Cairo:wght@500;700&family=Changa:wght@500;700&family=El+Messiri:wght@500;700&family=Rakkas&family=Scheherazade+New:wght@400;700&family=Mada:wght@500;700&family=Almarai:wght@400;700;800&family=Noto+Kufi+Arabic:wght@500;700&family=Kufam:wght@500;700&family=Baloo+Bhaijaan+2:wght@500;700&family=Katibeh&family=Jomhuria&family=Mirza:wght@500;700&family=Lateef:wght@400;700&family=Markazi+Text:wght@500;700&family=Vibes&family=Gulzar&family=Ruwudu:wght@500;700&family=Readex+Pro:wght@400;600&family=IBM+Plex+Sans+Arabic:wght@500;700&display=swap';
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
  $('[data-save]', el).onclick = () => { if (T._bgKey) { saveSettings({ certBgLayout: Object.assign({}, S.settings.certBgLayout || {}, { [T._bgKey]: T.f }) }); m.close(); toast('✔️ حُفظت مواضع النصوص لهذا التصميم'); render(); return; } const list = certCustomList().map(x => x.id === T.id ? T : x); saveSettings({ certCustom: list }); m.close(); toast('✔️ حُفظ النموذج'); render(); };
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
    <div class="card"><h3>🔤 الخطوط وأحجامها وألوانها في الشهادات</h3><p class="small muted">تُطبّق على كل الشهادات (الجاهزة والمرفوعة). شاهد المعاينة بالأسفل.</p>
      <div class="grid g2">${CERT_STYLE_PARTS.map(([k, t]) => `<div class="card" style="padding:10px;margin:0"><b>${t}</b>
        <div class="row" style="gap:6px;margin-top:6px"><select class="inp" data-sf="${k}" style="flex:1">${CERT_FONT_LIST.map(([f, n]) => `<option value="${esc(f)}" ${st[k].font === f ? 'selected' : ''} style="font-family:${esc(f)}">${n}</option>`).join('')}</select>
        <label class="small" style="white-space:nowrap">الحجم <input type="number" class="inp" data-ss="${k}" value="${st[k].size}" min="10" max="110" style="width:72px;padding:4px"></label></div>
        <div class="row small" style="gap:4px;margin-top:6px;flex-wrap:wrap"><span>اللون:</span><input type="color" data-sc="${k}" value="${st[k].color || '#0f5c55'}" style="width:38px;height:28px;padding:0;border:0">${CERT_COLOR_SWATCH.map(c => `<button type="button" class="csw ${st[k].color === c ? 'on' : ''}" data-scc="${k}|${c}" style="background:${c}"></button>`).join('')}<button type="button" class="btn sm ghost" data-scc="${k}|" title="لون التصميم الأصلي">↩️ الأصلي</button></div>
        <div style="font-family:${esc(st[k].font)};font-size:${Math.min(st[k].size, 44)}px;margin-top:6px;line-height:1.4;color:${st[k].color || '#0f5c55'}">${k === 'name' ? 'إبراهيم محمد' : k === 'title' ? 'شهادة تقدير' : 'تتقدم إدارة المجمع بالشكر'}</div></div>`).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn ghost" id="cs-def">↩️ الخطوط الافتراضية</button></div></div>
    <div class="card"><h3>👁️ معاينة</h3><div class="cert-scale" id="cs-prev"></div></div>`;
    const s0 = activeStudents()[0] || { name: 'إبراهيم محمد', id: '' }; const keep = CERT.type; if (String(CERT.type).startsWith('u_') && !certDef(CERT.type)) CERT.type = 'appr';
    $('#cs-prev', box).innerHTML = certHTML(s0); fitCerts(box); certLoadBgs(box);
  };
  const setSt = (k, p, v) => { const cs = Object.assign({}, S.settings.certStyle || {}); cs[k] = Object.assign({}, cs[k] || {}, { [p]: v }); saveSettings({ certStyle: cs }); draw(); };
  box.onchange = e => { const t = e.target; if (t.dataset.sc) setSt(t.dataset.sc, 'color', t.value); if (t.dataset.sf) setSt(t.dataset.sf, 'font', t.value); if (t.dataset.ss) setSt(t.dataset.ss, 'size', Math.max(10, Math.min(110, +t.value || 20)));
    if (t.dataset.cn) { renameCert(t.dataset.cn, t.value); draw(); } };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.scc) { const [k, c] = b.dataset.scc.split('|'); setSt(k, 'color', c || undefined); return; } if (b.id === 'cs-def') { saveSettings({ certStyle: null }); toast('↩️ أُعيدت الخطوط الافتراضية'); draw(); }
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
