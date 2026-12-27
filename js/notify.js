/* ===================== 🔔 تنبيه الإدارة بإيصالات السداد المنتظرة =====================
   شريط ثابت لا يختفي حتى الاعتماد + رنّة عند وصول إيصال جديد وتذكير متكرر + إشعار الجهاز
   (+ رسالة واتساب للإدارة من الخادم إن كان مزود الواتساب مُعدّاً). */
const RCA = { last: -1, lastTs: 0, timer: null, remind: 0, audio: null };
const rcaOn = () => !isLocal() && S.me && can('receipts') && can('fees') && features().fees !== false && S.settings.receiptOn !== false;
const rcaCfg = () => Object.assign({ sound: true, every: 5, sys: true }, S.settings.receiptAlert || {});
const rcaPending = () => T('receipts').filter(x => x.status === 'pending');
/* الصوت: رنّة جرس قصيرة بثلاث نغمات */
function rcaRing() {
  if (!rcaCfg().sound) return;
  try {
    const C = RCA.audio = RCA.audio || new (window.AudioContext || window.webkitAudioContext)();
    if (C.state === 'suspended') C.resume();
    const t0 = C.currentTime;
    [[880, 0], [1175, .18], [1568, .36], [1175, .75], [1568, .93]].forEach(([f, d]) => {
      const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t0 + d); g.gain.linearRampToValueAtTime(.35, t0 + d + .02); g.gain.exponentialRampToValueAtTime(.001, t0 + d + .5);
      o.connect(g).connect(C.destination); o.start(t0 + d); o.stop(t0 + d + .55);
    });
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}
// المتصفح لا يسمح بالصوت قبل أول لمسة — نجهّزه عند أول لمسة
document.addEventListener('pointerdown', () => { try { if (!RCA.audio) RCA.audio = new (window.AudioContext || window.webkitAudioContext)(); if (RCA.audio.state === 'suspended') RCA.audio.resume(); } catch (e) {} }, { once: true });

async function rcaSysNotify(n, names, title) {
  if (!rcaCfg().sys || !('Notification' in window) || Notification.permission !== 'granted') return;
  try { const reg = await navigator.serviceWorker.ready;
    reg.showNotification(title || ('🔔 ' + n + ' إيصال سداد بانتظار اعتمادك'), { body: (names || []).join('، ') || 'افتح التطبيق: الرسوم ← الإيصالات', tag: 'tz-receipts', renotify: true, requireInteraction: true, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png', data: { url: location.href.split('#')[0] + '#/fees/receipts' } });
  } catch (e) {}
}
async function rcaCloseSys() { try { const reg = await navigator.serviceWorker.ready; (await reg.getNotifications({ tag: 'tz-receipts' })).forEach(n => n.close()); } catch (e) {} }

function rcaBar() {
  let b = $('#rc-alert');
  const n = rcaOn() ? rcaPending().length : 0;
  if (!n) { if (b) b.remove(); if (RCA.last > 0) rcaCloseSys(); RCA.last = n; return; }
  if (!b) { b = document.createElement('div'); b.id = 'rc-alert'; document.body.appendChild(b);
    b.onclick = e => { const t = e.target.closest('button'); if (t && t.dataset.k === 'perm') { Notification.requestPermission().then(() => rcaBar()); return; } if (t && t.dataset.k === 'mute') { RCA.mutedUntil = Date.now() + 30 * 60000; toast('🔕 أُوقف صوت التذكير 30 دقيقة — الشريط يبقى حتى الاعتماد'); return; } location.hash = '#/fees/receipts'; }; }
  const askPerm = 'Notification' in window && Notification.permission === 'default';
  const on = location.hash.startsWith('#/fees/receipts');
  b.className = on ? 'on-page' : '';
  b.innerHTML = `<span class="bell">🔔</span><b>${n} ${n === 1 ? 'إيصال سداد' : 'إيصالات سداد'} بانتظار اعتمادك</b><span class="small">${esc(rcaPending().slice(-3).map(x => x.studentName).join('، '))}</span><span class="sp"></span>${askPerm ? '<button class="btn sm light" data-k="perm">📲 تفعيل إشعارات الجهاز</button>' : ''}${on ? '' : '<button class="btn sm gold">مراجعة واعتماد ◀</button>'}<button class="btn sm ghost" data-k="mute" title="إيقاف صوت التذكير مؤقتاً">🔕</button>`;
  RCA.last = n;
}
async function rcaPoll(first) {
  if (!rcaOn() || document.hidden && !first) return rcaBar();
  let n = rcaPending().length, lastTs = Math.max(0, ...rcaPending().map(x => x.createdAt || 0)), names = [];
  try { const r = await api('pendingReceipts', {}); if (r && r.ok) { names = r.names || []; RCA.newest = r.newest || null; if (r.count !== n || (r.last || 0) > lastTs) { await pull(true); if (!$('.modal-bg')) bgRender(); } n = r.count; lastTs = r.last || lastTs; } } catch (e) {}
  const seen = +(localStorage.getItem('tz_rca_seen') || 0);
  // إيصال جديد اعتُمد تلقائياً (لا ينتظر): رنّة وإشعار مرة واحدة
  if (RCA.newest && RCA.newest.status !== 'pending' && RCA.newest.ts > seen && RCA.newest.ts > Date.now() - 6 * 3600e3 && RCA.newest.ts > lastTs) { const w = RCA.newest; rcaRing(); rcaSysNotify(0, [w.name + (w.amount ? ' — ' + w.amount : '') + ' · رفعه: ' + w.by], '✅ إيصال سداد جديد (اعتُمد تلقائياً)'); localStorage.setItem('tz_rca_seen', String(w.ts)); toast('✅ إيصال جديد: ' + w.name + (w.amount ? ' — ' + w.amount : '') + ' (اعتُمد تلقائياً)', 6000); }
  if (n && lastTs > seen) { rcaRing(); rcaSysNotify(n, names); localStorage.setItem('tz_rca_seen', String(lastTs)); RCA.remind = Date.now(); }
  else if (n && rcaCfg().every > 0 && Date.now() - RCA.remind > rcaCfg().every * 60000 && !(RCA.mutedUntil > Date.now())) { if (RCA.remind) { rcaRing(); rcaSysNotify(n, names); } RCA.remind = Date.now(); }
  rcaBar();
}
setInterval(rcaBar, 4000);
setInterval(() => rcaPoll(), 45000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) rcaPoll(); });
setTimeout(() => rcaPoll(true), 6000);

function rcAlertSettings() {
  const c = rcaCfg();
  const m = modal({ title: '🔔 تنبيه الإيصالات المنتظرة', body: `
    <p class="small muted" style="margin-top:0">عند وصول إيصال يحتاج اعتمادك يظهر شريط أحمر في أعلى التطبيق لا يختفي حتى تعتمده أو ترفضه، مع رنّة وإشعار على الجهاز.</p>
    <label class="row" style="margin:6px 0"><input type="checkbox" id="ra-snd" ${c.sound ? 'checked' : ''}> 🔊 رنّة عند وصول إيصال جديد</label>
    <div class="field"><label>🔁 تكرار التذكير بالرنّة ما دام هناك إيصال منتظر</label><select class="inp" id="ra-ev">${[[0, 'بدون تكرار'], [2, 'كل دقيقتين'], [5, 'كل 5 دقائق'], [10, 'كل 10 دقائق'], [30, 'كل 30 دقيقة'], [60, 'كل ساعة']].map(([v, t]) => `<option value="${v}" ${+c.every === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <label class="row" style="margin:6px 0"><input type="checkbox" id="ra-sys" ${c.sys ? 'checked' : ''}> 📲 إشعار على الجهاز (يبقى ظاهراً حتى تفتحه)</label>
    ${'Notification' in window ? (Notification.permission === 'granted' ? '<div class="small" style="color:var(--green,#2e7d32)">✔️ إشعارات الجهاز مفعّلة على هذا الجهاز</div>' : Notification.permission === 'denied' ? '<div class="small" style="color:var(--red)">⛔ الإشعارات ممنوعة في إعدادات المتصفح لهذا الموقع — فعّلها من إعدادات المتصفح</div>' : '<button class="btn sm light" id="ra-perm">📲 السماح بإشعارات الجهاز</button>') : '<div class="small muted">هذا المتصفح لا يدعم إشعارات الجهاز</div>'}
    <hr><label class="row" style="margin:6px 0"><input type="checkbox" id="ra-wa" ${S.settings.receiptNotifyWA !== false ? 'checked' : ''}> 💬 رسالة واتساب للإدارة بكل إيصال جديد <span class="small muted">(تعمل إذا كان مزود الواتساب التلقائي مُعدّاً في الإعدادات)</span></label>
    <label class="row" style="margin:6px 0"><input type="checkbox" id="ra-staff" ${S.settings.receiptNotifyStaff !== false ? 'checked' : ''}> 👥 إرسال التنبيه أيضاً لجوال المدير وكل المشرفين <span class="small muted">(الجوال المسجّل في «الفصول والمعلمون»)</span></label>
    <div class="field"><label>رقم (أو أرقام) واتساب إضافية لاستقبال التنبيه — افصل بينها بفاصلة</label><input class="inp" id="ra-ph" dir="ltr" value="${esc(S.settings.receiptNotifyPhone || S.settings.payWhats || '')}"></div>
    <button class="btn sm light" id="ra-test">🔔 تجربة الرنّة والإشعار</button>`, foot: '<button class="btn" data-ok>💾 حفظ</button>' });
  const el = m.el; const p = $('#ra-perm', el); if (p) p.onclick = () => Notification.requestPermission().then(() => { m.close(); rcAlertSettings(); });
  $('#ra-test', el).onclick = () => { rcaRing(); rcaSysNotify(1, ['تجربة التنبيه']); };
  $('[data-ok]', el).onclick = () => { saveSettings({ receiptAlert: { sound: $('#ra-snd', el).checked, every: +$('#ra-ev', el).value, sys: $('#ra-sys', el).checked }, receiptNotifyWA: $('#ra-wa', el).checked, receiptNotifyStaff: $('#ra-staff', el).checked, receiptNotifyPhone: $('#ra-ph', el).value.trim() }); m.close(); toast('✔️ حُفظت إعدادات التنبيه'); };
}
