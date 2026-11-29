// Tek Kalbim — site uygulaması
// Veritabanı kütüphanesi sitenin kendisinden yüklenir (supabase.js, sürüm 2.119.0)
const { createClient } = window.supabase;

// ---------- Sabitler (veritabanıyla aynı olmalı) ----------
const CONSENT_VERSION = 'v2';
const RANGES = ['18-29', '30-39', '40+'];
const DAILY = 20, VOICE_MSGS = 20, VOICE_MAX = 60, COOLDOWN_H = 12;
// Sıra önemli: veritabanı soruları numarasıyla tutar. Yeni soru sona eklenir, schema.sql'deki _nq() güncellenir.
const QS = [
  'Bugün günün nasıl geçti?', 'Şu an ne dinliyorsun?', 'En son izlediğin dizi ya da film?', 'Çay mı kahve mi?',
  'Hayalindeki tatil yeri neresi?', 'Sabah insanı mısın, gece kuşu mu?', 'Seni en çok ne güldürür?',
  'Bir süper gücün olsa ne olurdu?', 'Hafta sonunu nasıl geçirmeyi seversin?', 'Okuduğun son kitap hangisi?',
  'Deniz mi dağ mı?', 'Burada ne arıyorsun: sohbet mi arkadaşlık mı?', 'En sevdiğin yemek ne?',
  'Çocukken ne olmak isterdin?', 'Seni mutlu eden küçük bir şey?', 'Bir günlüğüne başka bir şehirde yaşasan neresi olurdu?',
  'İlk görüşte aşka inanır mısın?', 'Senin için mükemmel bir ilk buluşma nasıl olurdu?', 'Hiç birine mektup yazdın mı?',
  'Bir ilişkide senin için en önemli şey ne?', 'Romantik bir sürpriz yapsan ne yapardın?', 'Seni bir insana bağlayan ilk şey ne olur?'
];
const ROMANTIC_FROM = 16;
// İlgi alanları (veritabanındaki _tags() listesiyle aynı olmalı)
const TAGS = ['Müzik', 'Film & dizi', 'Kitap', 'Spor', 'Futbol', 'Fitness', 'Doğa & kamp', 'Seyahat', 'Yemek', 'Kahve', 'Oyun', 'Teknoloji', 'Sanat', 'Fotoğraf', 'Dans', 'Hayvanlar', 'Tarih', 'Psikoloji', 'Bilim', 'Moda', 'Yoga', 'Satranç', 'Gönüllülük', 'Tiyatro'];
const MAX_TAGS = 5;
// Niyet: ne aradığını baştan söylemek (veritabanındaki listeyle aynı olmalı)
const INTENTS = [
  ['evlilik', 'Evliliğe açığım', 'Doğru kişiyle ciddi ve kalıcı bir birliktelik', 'Evliliğe açık'],
  ['uzun', 'Uzun süreli bir ilişki istiyorum', 'Kısa macera değil, emek verilen bir ilişki', 'Uzun süreli ilişki'],
  ['yavas', 'Yavaş ilerlemek istiyorum', 'Önce tanışmak, acele etmeden', 'Yavaş ilerlemek'],
  ['arkadas', 'Sadece arkadaşlık arıyorum', 'Sohbet edecek, dertleşecek biri', 'Arkadaşlık'],
  ['hazir_degil', 'Henüz ilişkiye hazır değilim', 'Şimdilik sadece tanışmak istiyorum', 'Henüz hazır değil']];
const MAX_INTENTS = 2;
const intentShort = arr => (arr || []).map(v => (INTENTS.find(i => i[0] === v) || [])[3]).filter(Boolean).join(' · ');
const intentLong = arr => (arr || []).map(v => (INTENTS.find(i => i[0] === v) || [])[1]).filter(Boolean).join(' · ');
const LETTER_MIN = 20, LETTER_MAX = 1500;
const HEART = (s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true"><path d="M12 21s-8.5-5.1-8.5-11.2C3.5 6.6 5.8 4.5 8.4 4.5c1.6 0 2.9.8 3.6 2.1.7-1.3 2-2.1 3.6-2.1 2.6 0 4.9 2.1 4.9 5.3C20.5 15.9 12 21 12 21Z" fill="#e8152b"/></svg>`;
const ENVELOPE = (s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.5L20.5 7"/></svg>`;
const REASONS = [['taciz', 'Taciz veya rahatsız edici davranış'], ['mustehcen', 'Müstehcen içerik'],
  ['18_alti', '18 yaşından küçük olduğunu düşünüyorum'], ['kisisel_bilgi', 'Kişisel bilgi isteme veya paylaşma'],
  ['dolandiricilik', 'Para, reklam veya dolandırıcılık'], ['nefret', 'Nefret söylemi veya hakaret'], ['diger', 'Diğer']];
const ERR = {
  UNDER_18: '18 yaşından küçükler bu siteyi kullanamaz.', BAD_DATE: 'Doğum tarihini kontrol et.',
  NO_REROLLS: 'Rumuz değiştirme hakkın bitti.', IN_CHAT: 'Önce mevcut sohbetini bitirmelisin.',
  DAILY_LIMIT: `Bugünkü ${DAILY} eşleşme hakkın bitti. Hakların gece yarısı yenilenir.`,
  SUSPENDED: 'Hesabın geçici olarak askıya alındı.', CHAT_ENDED: 'Bu sohbet sona erdi.',
  OPENING_NOT_DONE: 'Karşı tarafın da sorularını seçmesi bekleniyor.', SLOW_DOWN: 'Biraz yavaş, çok hızlı yazıyorsun.',
  BAD_LENGTH: 'Mesaj en fazla 500 karakter olabilir.', ALREADY_ANSWERED: 'Bu soruyu zaten cevapladın.',
  VOICE_LOCKED: 'Sesli mesaj henüz kilitli.', VOICE_NOT_ALLOWED: 'Sesli mesaj için iki tarafın da izni gerekiyor.',
  FRIEND_SLOT_FULL: 'Tek arkadaş hakkın dolu.', FRIEND_COOLDOWN: `Arkadaşını çıkardıktan sonra ${COOLDOWN_H} saat beklemelisin.`,
  OTHER_HAS_FRIEND: 'Bu kişinin zaten bir arkadaşı var.', ALREADY_FRIENDS: 'Zaten arkadaşsınız.',
  FRIEND_BUSY: 'Arkadaşın şu an başka bir sohbette.', NO_FRIEND: 'Arkadaşın yok.',
  TOO_MANY_SIGNUPS: 'Bu bağlantıdan bugün çok fazla hesap açıldı. Yarın tekrar dene.',
  ALREADY_TODAY: 'Bunu bugün zaten gönderdin. Yarın yeniden gönderebilirsin.',
  BAD_LETTER: `Mektup en az ${LETTER_MIN}, en fazla ${LETTER_MAX} karakter olabilir.`,
  BAD_CODE: 'Kod hatalı ya da süresi dolmuş. Eski cihazdan yeni bir kod alıp tekrar dene.', TOO_MANY_TRIES: 'Çok fazla hatalı deneme yapıldı. Bir saat sonra tekrar dene.',
  HAS_PROFILE: 'Bu cihazda zaten bir hesap var. Kodu kullanmak için önce bu cihazdaki hesabını sil.', NO_PROFILE: 'Önce rumuzunu almalısın.',
  BAD_INTENT: `Ne aradığını listeden seç (en az 1, en fazla ${MAX_INTENTS}).`, NO_INTENT: 'Eşleşme aramadan önce ne aradığını seçmelisin.', NOT_FOUND: 'Bu mektup artık yok.'
};

// ---------- Kısayollar ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const gName = g => g === 'K' ? 'Kadın' : g === 'E' ? 'Erkek' : '';
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
function av(n, size) { return window.tkAvatar(n, size); }
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); document.body.classList.toggle('in-chat', id === 's-chat'); window.scrollTo({ top: 0 }); fitScreen(); }
// Tam ekran: sohbet ekranı telefonun görünen yüksekliğine (klavye açıkken de) oturur
function fitScreen() {
  const vv = window.visualViewport, h = vv ? vv.height : window.innerHeight;
  document.documentElement.style.setProperty('--vvh', h + 'px');
  document.documentElement.style.setProperty('--vvt', (vv ? vv.offsetTop : 0) + 'px');
  const top = document.querySelector('.top'); if (top) document.documentElement.style.setProperty('--top-h', top.offsetHeight + 'px');
  if (document.body.classList.contains('in-chat')) { window.scrollTo(0, 0); const m = document.getElementById('msgs'); if (m) m.scrollTop = 1e9; }
}
if (window.visualViewport) { visualViewport.addEventListener('resize', fitScreen); visualViewport.addEventListener('scroll', () => { if (document.body.classList.contains('in-chat')) window.scrollTo(0, 0); document.documentElement.style.setProperty('--vvt', visualViewport.offsetTop + 'px'); }); }
window.addEventListener('resize', fitScreen); window.addEventListener('orientationchange', fitScreen);
const errMsg = e => { const m = (e && (e.message || e.error_description)) || ''; const code = Object.keys(ERR).find(k => m.includes(k)); return code ? ERR[code] : 'Bir sorun oluştu, tekrar dene.'; };
const errCode = e => Object.keys(ERR).find(k => ((e && e.message) || '').includes(k));

// ---------- Alt pencere ----------
function sheet(html, acts, after) {
  // Klavye açıksa önce kapat: pencere klavyenin arkasında kalmasın
  const ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) ae.blur();
  $('sheet').innerHTML = html + `<div class="acts">${acts.map((a, i) => `<button class="${a[2] || 'ghost'}" data-a="${i}">${esc(a[0])}</button>`).join('')}</div>`;
  $('sheet').querySelectorAll('[data-a]').forEach(b => b.onclick = () => acts[+b.dataset.a][1]());
  $('veil').classList.add('on'); after && after();
  $('sheet').querySelector('[data-a]')?.focus();
}
const closeSheet = () => $('veil').classList.remove('on');
const info = (title, text) => sheet(`<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}`, [['Tamam', closeSheet, 'btn']]);
$('veil').addEventListener('click', e => { if (e.target === $('veil') && !intentGate) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !intentGate) closeSheet(); });

const LOGO = '<svg viewBox="0 0 64 64" width="32" height="32" aria-hidden="true"><defs><linearGradient id="tkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff2a3a"/><stop offset="1" stop-color="#b8001c"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="#0d3b47"/><path d="M32 56C32 56 6 41 6 22.5 6 13.5 12.8 7 21 7c5 0 9 2.6 11 6.8C34 9.6 38 7 43 7c8.2 0 15 6.5 15 15.5C58 41 32 56 32 56Z" fill="url(#tkg)"/><path d="M13.5 18.5c1.6-4.2 5-6.3 9-6.3" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="26" r="5.2" fill="#0d3b47"/><path d="M29.3 29.5h5.4l1.7 11.5h-8.8z" fill="#0d3b47"/></svg>';
$('brand').innerHTML = LOGO + 'Tek Kalbim';
$('brand').onclick = goHome;
$('brand').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } };
function goHome() {
  const on = id => $(id).classList.contains('on');
  if (on('s-chat') || on('s-qs')) return sheet('<h3>Sohbetin devam ediyor</h3><p>Ana sayfaya dönmek için önce bu sohbeti bitirmen gerekiyor.</p>', [['Sohbete dön', closeSheet, 'btn'], ['Sohbeti bitir', () => { closeSheet(); askEnd(); }]]);
  if (on('s-wait')) return sheet('<h3>Arama durdurulsun mu?</h3>', [['Aramaya devam et', closeSheet, 'btn'], ['Aramayı durdur', () => { closeSheet(); $('cancelWait').click(); }]]);
  closeSheet();
  if (!ST || !ST.profile) { if (on('s-gate')) return show('s-intro'); }
  if (ST && ST.profile && ST.profile.gender && !ST.profile.banned_until && on('s-search') === false && !on('s-profile')) { renderSearch(); show('s-search'); return; }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- Bildirim sesi, titreşim, sekme başlığı ----------
let actx = null, unread = 0;
document.addEventListener('pointerdown', () => { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} } }, { once: true });
function ding(kind) {
  try {
    if (!actx) return; const t = actx.currentTime;
    (kind === 'match' ? [660, 880] : [740]).forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.14); g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.14 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.14 + 0.25);
      o.connect(g).connect(actx.destination); o.start(t + i * 0.14); o.stop(t + i * 0.14 + 0.3);
    });
  } catch {}
  try { navigator.vibrate && navigator.vibrate(kind === 'match' ? [120, 80, 120] : 80); } catch {}
}
function bumpUnread() { if (!document.hidden) return; unread++; document.title = `(${unread}) Tek Kalbim`; }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { unread = 0; document.title = 'Tek Kalbim'; } });
$('masks').innerHTML = ['Neşeli Tilki', 'Uykulu Penguen', 'Meraklı Baykuş'].map(n => `<span class="bob">${av(n)}</span>`).join('');
// ---------- Tanıtım sayfası ----------
$('introMasks').innerHTML = ['Âşık Aslan', 'Neşeli Tavşan', 'Utangaç Panda'].map(n => `<span class="bob">${av(n)}</span>`).join('');
const FI = (p, c = '#0d3b47') => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const FEATS = [
  [FI('<path d="M3 10c3-3 6-3 9 0 3-3 6-3 9 0-1 4-4 6-6 6-1.5 0-2.4-1-3-2-.6 1-1.5 2-3 2-2 0-5-2-6-6Z"/><circle cx="8" cy="11" r="1" fill="#0d3b47"/><circle cx="16" cy="11" r="1" fill="#0d3b47"/>'), 'Rumuzla tanış', 'Seni yalnızca rumuzun ve sevimli hayvanınla görürler. Ad, fotoğraf, telefon numarası yok.'],
  [FI('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>', '#1f7f78'), 'Ne aradığını söyle', 'Evlilik, uzun süreli ilişki ya da sadece arkadaşlık. Aynı şeyi arayanlarla önce sen eşleşirsin.'],
  [FI('<path d="M4 5h16v11H9l-5 4Z"/><path d="M9 9h6M9 12h4"/>', '#ff6b5a'), 'Sorularla aç', 'Sohbet hazır sorularla başlar. İlk cümleyi düşünmek zorunda kalmazsın.'],
  [HEART(26), 'Tek arkadaş', 'Aynı anda yalnızca bir arkadaşın olur. Kimse kimseyi oyalamaz, kimse kimseyi aldatmaz.'],
  [ENVELOPE(26), 'Kalp ve mektup', 'Arkadaşına günde bir kalp ve bir mektup gönderebilirsin. Mektuplar ertesi sabah açılır.'],
  [FI('<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6Z"/><path d="m9 12 2 2 4-4"/>', '#1f7f78'), 'Güvende kal', 'Telefon, adres, küfür ve hakaret otomatik gizlenir. Şikâyetler tek tek incelenir.']
];
$('feats').innerHTML = FEATS.map(f => `<div class="feat"><span class="fi">${f[0]}</span><div><b>${esc(f[1])}</b><p>${esc(f[2])}</p></div></div>`).join('');
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; show(g.dataset.go === 'gate' ? 's-gate' : 's-intro'); });

// ---------- Bağlantı ----------
const CFG = window.TK_CONFIG || {};
const configured = CFG.SUPABASE_URL && !CFG.SUPABASE_URL.includes('BURAYA') && CFG.SUPABASE_ANON_KEY && !CFG.SUPABASE_ANON_KEY.includes('BURAYA');
const sb = configured ? createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
let ME = null, ST = null, KL = null;
async function rpc(name, args) { const { data, error } = await sb.rpc(name, args || {}); if (error) throw error; return data; }
async function refresh() { ST = await rpc('my_state'); return ST; }
async function loadKulis() { try { KL = await rpc('kulis'); } catch { KL = null; } return KL; }

// ---------- Yönlendirme ----------
async function route() {
  if (store.get('tk_u18') === '1') return show('s-minor');
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { $('deleteMe').hidden = true; return show('s-intro'); }
  ME = session.user.id; $('deleteMe').hidden = false;
  // Not: supabase-js isteği ancak sonucu beklenince gönderir; bu yüzden then/await şart
  const ping = () => sb.rpc('ping').then(() => {}, () => {});
  if (!window.__ping) window.__ping = setInterval(ping, 30000);
  await ping();
  if (!window.__homePoll) window.__homePoll = setInterval(homePoll, 12000);
  try { await refresh(); } catch (e) { return info('Bağlantı sorunu', errMsg(e)); }
  const p = ST.profile;
  if (!p) {
    // Oturum var ama profil yok: hesap başka cihaza taşınmış ya da kayıt yarım kalmış
    await sb.auth.signOut().catch(() => {});
    if (store.get('tk_had') === '1') { store.set('tk_had', ''); info('Hesabın bu cihazda değil', 'Hesabın başka bir cihaza taşınmış ya da silinmiş. Yeni bir rumuzla başlayabilir ya da taşıma kodunla hesabını geri getirebilirsin.'); }
    $('deleteMe').hidden = true; return show('s-intro');
  }
  store.set('tk_had', '1');
  if (p.banned_until) { $('bannedTxt').textContent = `Askı bitişi: ${new Date(p.banned_until).toLocaleString('tr-TR')}`; return show('s-banned'); }
  if (!p.gender) { renderProfile(); return show('s-profile'); }
  if (ST.chat) return enterChat(ST.chat.id);
  if (ST.in_queue) return startWaiting();
  await loadKulis(); renderSearch(); show('s-search');
  if (!(p.intents && p.intents.length)) askIntent(true);
}

// ---------- Giriş kapısı ----------
$('birth').max = new Date().toISOString().slice(0, 10);
function ageOf(v) { const b = new Date(v + 'T00:00:00'), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--; return a; }
function gateCheck() {
  const v = $('birth').value, age = v ? ageOf(v) : null;
  const minor = age !== null && age < 18;
  $('gateErr').hidden = !minor; $('gateErr').textContent = minor ? ERR.UNDER_18 : '';
  const all = ['c18', 'cTerms', 'cKvkk', 'cCookie'].every(i => $(i).checked);
  $('gateGo').disabled = !(v && age >= 18 && age < 110 && all);
}
['birth', 'c18', 'cTerms', 'cKvkk', 'cCookie'].forEach(i => $(i).addEventListener('input', gateCheck));
$('gateGo').onclick = async () => {
  if (ageOf($('birth').value) < 18) { store.set('tk_u18', '1'); return show('s-minor'); }
  $('gateGo').disabled = true;
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { const { error } = await sb.auth.signInAnonymously(); if (error) throw error; }
    await rpc('start_profile', { p_birth: $('birth').value, p_consent: CONSENT_VERSION });
    await route();
  } catch (e) {
    if (errCode(e) === 'UNDER_18') { store.set('tk_u18', '1'); try { await rpc('delete_me'); } catch {} await sb.auth.signOut(); return show('s-minor'); }
    $('gateErr').hidden = false; $('gateErr').textContent = errMsg(e); $('gateGo').disabled = false;
  }
};

// ---------- Profil ----------
let pickedGender = null, pickedIntent = null; // pickedIntent: Set
function renderProfile() {
  const p = ST.profile;
  $('myRange').textContent = p.age_range + ' (doğum tarihinden otomatik belirlendi)';
  $('nickAv').innerHTML = av(p.nick); $('nickTxt').textContent = p.nick;
  $('reroll').textContent = p.rerolls_left ? `Başka rumuz ver (${p.rerolls_left} hak)` : 'Rumuz değiştirme hakkın bitti';
  $('reroll').disabled = !p.rerolls_left;
  if (!profTags) profTags = new Set(p.interests || []);
  renderTagPicker($('profTags'), profTags);
  if (!pickedIntent) pickedIntent = new Set(p.intents || []);
  renderIntentPicker($('myIntent'), pickedIntent, () => { $('profGo').disabled = !(pickedGender && pickedIntent.size); });
}
function renderIntentPicker(box, set, cb) {
  box.innerHTML = INTENTS.map(i => `<button type="button" aria-pressed="${set.has(i[0])}" data-i="${i[0]}" ${!set.has(i[0]) && set.size >= MAX_INTENTS ? 'disabled' : ''}>${esc(i[1])}<small>${esc(i[2])}</small></button>`).join('')
    + `<p class="small muted" style="margin:0">${set.size ? `${set.size} / ${MAX_INTENTS} seçildi` : `En az 1, en fazla ${MAX_INTENTS} tane seç.`}</p>`;
  box.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const v = b.dataset.i; set.has(v) ? set.delete(v) : set.size < MAX_INTENTS && set.add(v); renderIntentPicker(box, set, cb); cb && cb(set); };
}
let profTags = null;
function renderTagPicker(box, set) {
  box.innerHTML = TAGS.map(t => `<button type="button" class="chip" aria-pressed="${set.has(t)}" data-t="${esc(t)}" ${!set.has(t) && set.size >= MAX_TAGS ? 'disabled' : ''}>${esc(t)}</button>`).join('');
  box.onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; set.has(t) ? set.delete(t) : set.size < MAX_TAGS && set.add(t); renderTagPicker(box, set); };
}
const tagLine = arr => arr && arr.length ? arr.join(' · ') : '';
$('reroll').onclick = async () => { try { ST = await rpc('reroll_nick'); renderProfile(); } catch (e) { info('Olmadı', errMsg(e)); } };
function seg(el, cb) { el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.v); }); }
seg($('myGender'), v => { pickedGender = v; $('profGo').disabled = !(pickedGender && pickedIntent && pickedIntent.size); });
$('profGo').onclick = () => sheet(`<h3>${gName(pickedGender)} olarak devam edilsin mi?</h3><p>Cinsiyet seçimin sonradan değiştirilemez.</p>`,
  [['Evet, devam et', async () => { closeSheet(); try { await rpc('set_interests', { p_tags: [...(profTags || [])] }); await rpc('set_intent', { p_intents: [...pickedIntent] }); ST = await rpc('set_gender', { p_gender: pickedGender }); route(); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]]);

// ---------- Arama ----------
let savedR = null; try { savedR = JSON.parse(store.get('tk_wr') || 'null'); } catch {}
const want = { g: ['K', 'E', '*'].includes(store.get('tk_wg')) ? store.get('tk_wg') : '*', r: new Set((Array.isArray(savedR) && savedR.length ? savedR : RANGES).filter(r => RANGES.includes(r))) };
$('wantGender').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === want.g));
seg($('wantGender'), v => { want.g = v; store.set('tk_wg', v); });
function renderSearch() {
  const p = ST.profile;
  $('meAv').innerHTML = av(p.nick); $('meNick').textContent = p.nick; $('meMeta').textContent = `${gName(p.gender)} · ${p.age_range}`;
  $('wantRange').innerHTML = RANGES.map(r => `<button class="chip" aria-pressed="${want.r.has(r)}" data-r="${r}">${r}</button>`).join('');
  $('searchGo').disabled = !want.r.size;
  $('daily').textContent = `Bugün kalan eşleşme hakkın: ${p.matches_left} / ${DAILY}`;
  $('myTags').textContent = tagLine(p.interests) || 'Henüz seçmedin. Ortak ilgi alanı olanlarla öncelikli eşleşirsin.';
  $('myIntentTxt').textContent = intentLong(p.intents);
  $('liveBar').innerHTML = KL ? `<span>Şu an <b>${KL.online}</b> kişi çevrimiçi</span>` : '';
  $('liveBar').hidden = !KL;
  renderPushBox(); renderInstallBox();
  renderFriend(); renderModes();
}
$('editTags').onclick = () => {
  const set = new Set(ST.profile.interests || []);
  sheet(`<h3>İlgi alanların</h3><p class="muted small">En fazla ${MAX_TAGS} tane seç. Ortak ilgi alanı olanlarla öncelikli eşleşirsin.</p><div class="chips" id="tagEdit"></div>`,
    [['Kaydet', async () => { try { ST = await rpc('set_interests', { p_tags: [...set] }); closeSheet(); renderSearch(); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]],
    () => renderTagPicker($('tagEdit'), set));
};
function askIntent(required) {
  const cur = new Set(ST.profile.intents || []);
  sheet(`<h3>Burada ne arıyorsun?</h3><p class="muted small">En fazla ${MAX_INTENTS} tane seçebilirsin. Aynı şeyi arayanlarla öncelikli eşleşirsin; seçimin eşleştiğin kişiye de görünür.</p><div class="intents" id="intentEdit"></div><p class="err" id="intentErr" hidden></p>`,
    [['Kaydet', async () => { if (!cur.size) { $('intentErr').hidden = false; $('intentErr').textContent = 'En az bir tane seç.'; return; } try { ST = await rpc('set_intent', { p_intents: [...cur] }); closeSheet(); intentGate = false; renderSearch(); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn']].concat(required ? [] : [['Vazgeç', closeSheet]]),
    () => renderIntentPicker($('intentEdit'), cur));
  intentGate = required;
}
let intentGate = false;
$('editIntent').onclick = () => askIntent(false);
$('wantRange').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = b.dataset.r; want.r.has(r) ? want.r.delete(r) : want.r.add(r); store.set('tk_wr', JSON.stringify([...want.r])); renderSearch(); });
function renderFriend() {
  queueMicrotask(() => { if (ST && ST.profile) renderModes(); });
  const box = $('friendBox'), p = ST.profile, f = ST.friend, k = KL || {};
  box.classList.toggle('has', !!f);
  if (!f) {
    if (p.friend_cooldown_until) box.innerHTML = `<div><b>Arkadaş hakkın beklemede</b><div class="small muted">Yeni arkadaş ekleyebilirsin: ${esc(new Date(p.friend_cooldown_until).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }))}</div></div>`;
    else box.innerHTML = `<div><b>Arkadaş hakkın: 1</b><div class="small muted">Sohbet ettiğin biriyle karşılıklı onayla arkadaş olabilirsin. Arkadaşın burada, kulisinde durur.</div></div>`;
    return;
  }
  const day = f.since ? Math.floor((Date.now() - new Date(f.since)) / 86400000) + 1 : null;
  const on = isRecent(f.last_seen);
  const letters = k.letters || [];
  const fresh = letters.filter(l => !l.opened).length;
  const chips = [day ? `Arkadaşlığınızın ${day}. günü` : '', f.intents && f.intents.length ? 'Aradığı: ' + intentShort(f.intents) : '', f.common && f.common.length ? 'Ortak: ' + tagLine(f.common) : ''].filter(Boolean);
  const notes = [];
  if (k.hearts_new) notes.push(`<div class="fnote">${HEART(22)}<span>${esc(f.nick)} sana kalp gönderdi</span></div>`);
  if (fresh) notes.push(`<div class="fnote">${ENVELOPE(22)}<span>${fresh === 1 ? 'Açılmamış bir mektubun var' : `${fresh} açılmamış mektubun var`}</span></div>`);
  else if (k.letter_coming) notes.push(`<div class="small muted">Sana gelen bir mektup yolda, sabah 08.00'de açılacak.</div>`);
  const pend = k.letter_pending ? new Date(k.letter_pending) : null;
  box.innerHTML = `
    <div class="fhead">${av(f.nick, 52)}<div><span class="small muted">Arkadaşın</span><b>${esc(f.nick)}</b><span class="small ${on ? 'on' : 'muted'}">${seenText(f.last_seen, false)}</span></div></div>
    ${chips.length ? `<div class="fmeta">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
    ${notes.join('')}
    <div class="facts">
      <button class="btn" id="fChat">Sohbet et</button>
      <button class="ghost" id="fHeart" ${k.heart_sent ? 'disabled' : ''}>${HEART()}${k.heart_sent ? 'Kalbin gitti' : 'Kalp gönder'}</button>
      <button class="ghost" id="fLetter" ${k.letter_sent ? 'disabled' : ''}>${ENVELOPE()}${k.letter_sent ? 'Mektup yolda' : 'Mektup yaz'}</button>
    </div>
    ${pend ? `<div class="small muted">Mektubun ${pend.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} sabahı 08.00'de ${esc(f.nick)} için açılacak.</div>` : ''}
    ${letters.length ? `<div class="letters"><b class="small">Gelen mektuplar</b>${letters.slice(0, 5).map(l => `<button data-letter="${esc(l.id)}" class="${l.opened ? '' : 'new'}">${esc(new Date(l.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' }))}</button>`).join('')}</div>` : ''}
    <button class="link" id="rmFriend" style="justify-self:start;font-weight:600">Arkadaşlıktan çıkar</button>`;
  if (k.hearts_new) rpc('seen_hearts').then(() => { if (KL) KL.hearts_new = 0; }).catch(() => {});
  $('fChat').onclick = async () => { try { const id = await rpc('open_friend_chat'); enterChat(id); } catch (e) { info('Olmadı', errMsg(e)); } };
  $('fHeart').onclick = async () => { $('fHeart').disabled = true; try { KL = await rpc('send_heart'); renderFriend(); } catch (e) { $('fHeart').disabled = false; info('Olmadı', errMsg(e)); } };
  $('fLetter').onclick = () => writeLetter(f.nick);
  box.querySelectorAll('[data-letter]').forEach(b => b.onclick = () => readLetter(b.dataset.letter, f.nick));
  $('rmFriend').onclick = () => sheet(`<h3>Arkadaşlıktan çıkarılsın mı?</h3><p>${esc(f.nick)} arkadaş listenden çıkar; aranızdaki kalp ve mektuplar da silinir. Yeni bir arkadaş ekleyebilmek için <b>${COOLDOWN_H} saat</b> beklemen gerekir.</p>`,
    [['Evet, çıkar', async () => { closeSheet(); try { ST = await rpc('remove_friend'); await loadKulis(); renderSearch(); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]]);
}
function writeLetter(nick) {
  const draftKey = 'tk_letter_draft';
  sheet(`<h3>${esc(nick)} için mektup</h3><p class="muted small">Günde bir mektup yazabilirsin. Mektubun yarın sabah 08.00'de açılabilir olur. Telefon, adres ve hesap bilgileri otomatik gizlenir.</p>
    <textarea class="letterbox" id="letterTxt" maxlength="${LETTER_MAX}" placeholder="Sevgili ${esc(nick)},"></textarea><p class="small muted" id="letterCnt" style="text-align:end;margin:4px 0 0"></p>`,
    [['Gönder', async () => {
      const t = $('letterTxt').value.trim();
      if (t.length < LETTER_MIN) { $('letterCnt').textContent = `En az ${LETTER_MIN} karakter yaz.`; return; }
      try { KL = await rpc('send_letter', { p_body: t }); store.set(draftKey, ''); closeSheet(); renderFriend(); } catch (e) { info('Olmadı', errMsg(e)); }
    }, 'btn'], ['Sonra yazarım', closeSheet]],
    () => {
      const ta = $('letterTxt'), cnt = () => { $('letterCnt').textContent = `${ta.value.length} / ${LETTER_MAX}`; store.set(draftKey, ta.value); };
      ta.value = store.get(draftKey) || ''; ta.oninput = cnt; cnt();
    });
}
async function readLetter(id, nick) {
  try {
    const n = await rpc('open_note', { p_id: id });
    sheet(`<h3>${esc(nick)} sana yazdı</h3><p class="small muted">${esc(new Date(n.at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }))}</p><div class="letterread">${esc(n.body)}</div>`, [['Kapat', closeSheet, 'btn']]);
    const l = (KL && KL.letters || []).find(x => x.id === id); if (l && !l.opened) { l.opened = true; renderFriend(); }
  } catch (e) { info('Olmadı', errMsg(e)); }
}
// ---------- Hesap taşıma kodu ----------
$('moveBtn').onclick = () => sheet(`<h3>Başka cihaza taşı</h3><p>Yeni cihazda Tek Kalbim'i aç, <b>Başka cihazda hesabım var</b> bağlantısına dokun ve alacağın kodu gir. Rumuzun, arkadaşın, mektupların ve ayarların taşınır.</p><ul class="small"><li>Kodu kimseyle paylaşma; kodu bilen hesabını alabilir.</li><li>Kod kullanılınca bu cihazdaki oturum kapanır.</li><li>Yeni kod alırsan eskisi geçersiz olur. Kod 30 gün geçerlidir.</li></ul>`,
  [['Kodumu göster', async () => {
    try {
      const r = await rpc('make_transfer_code');
      sheet(`<h3>Taşıma kodun</h3><div class="tcode" id="tcode">${esc(r.code)}</div><p class="small muted">Son geçerlilik: ${esc(new Date(r.expires_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }))}. Bu kodu bir yere not et ya da kopyala.</p>`,
        [['Kopyala', async () => { try { await navigator.clipboard.writeText(r.code); $('tcode').insertAdjacentHTML('afterend', '<p class="small" style="text-align:center;margin:0">Kopyalandı.</p>'); } catch { info('Kopyalanamadı', 'Kodu elle not al: ' + r.code); } }, 'btn'], ['Kapat', closeSheet]]);
    } catch (e) { info('Olmadı', errMsg(e)); }
  }, 'btn'], ['Vazgeç', closeSheet]]);
document.addEventListener('click', e => {
  if (!e.target.closest('[data-claim]')) return;
  const replace = !!(ST && ST.profile);
  sheet(`<h3>Hesabını bu cihaza getir</h3><p>Eski cihazında kulisin en altındaki <b>Taşıma kodu al</b> düğmesiyle aldığın kodu gir.</p>${replace ? `<p class="err" style="font-weight:600">Bu cihazdaki şu anki rumuzun (${esc(ST.profile.nick)}) ve onun arkadaşı silinecek, yerine kodun ait olduğu hesap gelecek. Kod yanlışsa hiçbir şey silinmez.</p>` : ''}<input type="text" class="codein" id="codeIn" placeholder="XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" style="width:100%"><p class="err" id="codeErr" hidden></p>`,
    [['Hesabımı getir', async () => {
      const code = $('codeIn').value.trim(); const er = $('codeErr');
      if (code.replace(/[^A-Za-z0-9]/g, '').length !== 12) { er.hidden = false; er.textContent = 'Kod 12 karakter olmalı.'; return; }
      try {
        let { data: { session } } = await sb.auth.getSession();
        if (!session) { const { error } = await sb.auth.signInAnonymously(); if (error) throw error; }
        const r = await rpc('claim_transfer', { p_code: code, p_replace: replace });
        if (r && r.error) { er.hidden = false; er.textContent = ERR[r.error] || 'Kod kabul edilmedi.'; return; }
        closeSheet(); await route(); info('Hoş geldin', 'Hesabın bu cihaza taşındı. Eski cihazdaki oturum kapandı.');
      } catch (err) { er.hidden = false; er.textContent = errMsg(err); }
    }, 'btn'], ['Vazgeç', closeSheet]], () => $('codeIn').focus());
});
// Kulis: Arkadaşım / Yeni biriyle tanış
let homeMode = store.get('tk_mode');
const RADAR = `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#1f7f78" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="#1f7f78"/><path d="M12 12 18 6"/></svg>`;
function renderModes() {
  const f = ST.friend, k = KL || {}, p = ST.profile;
  const mode = homeMode === 'friend' || homeMode === 'new' ? homeMode : (f ? 'friend' : 'new');
  $('mFriendIco').innerHTML = f ? av(f.nick, 42) : HEART(26);
  $('mFriendSub').textContent = f ? f.nick : (p.friend_cooldown_until ? 'Hakkın beklemede' : 'Henüz arkadaşın yok');
  const fresh = (k.letters || []).filter(l => !l.opened).length;
  $('mFriendDot').hidden = !(f && (k.hearts_new || fresh));
  $('mNewIco').innerHTML = RADAR;
  $('mNewSub').textContent = p.matches_left > 0 ? `Bugün ${p.matches_left} eşleşme hakkın var` : 'Bugünkü hakların bitti';
  $('mFriend').setAttribute('aria-selected', mode === 'friend'); $('mNew').setAttribute('aria-selected', mode === 'new');
  $('pFriend').hidden = mode !== 'friend'; $('pNew').hidden = mode !== 'new';
}
$('modes').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; homeMode = b.dataset.m; store.set('tk_mode', homeMode); renderModes(); };
// Arayışı farklı olanlarla eşleşme izni (varsayılan kapalı)
let anyIntent = store.get('tk_any') === '1';
$('anyIntent').checked = anyIntent;
$('anyIntent').onchange = () => { anyIntent = $('anyIntent').checked; store.set('tk_any', anyIntent ? '1' : ''); };
$('anyNow').onclick = () => { anyIntent = true; store.set('tk_any', '1'); $('anyIntent').checked = true; $('anyHint').hidden = true; };
let waitTimer = null;
$('searchGo').onclick = () => {
  if (!(ST.profile.intents && ST.profile.intents.length)) return askIntent(true);
  if (ST.profile.matches_left <= 0) return info('Bugünkü eşleşme hakların bitti', ERR.DAILY_LIMIT);
  startWaiting();
};
function startWaiting() {
  $('waitAv').innerHTML = av(ST.profile.nick);
  $('waitTxt').textContent = `${want.g === '*' ? 'Kadın veya erkek' : gName(want.g)}, ${[...want.r].join(', ')} yaş`;
  show('s-wait');
  const started = Date.now();
  clearInterval(window.__waitClock);
  window.__waitClock = setInterval(() => {
    if (!$('s-wait').classList.contains('on')) return clearInterval(window.__waitClock);
    const s = Math.floor((Date.now() - started) / 1000);
    $('waitClock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    $('waitHint').hidden = s < 45; $('anyHint').hidden = anyIntent;
  }, 1000);
  $('waitClock').textContent = '0:00'; $('waitHint').hidden = true;
  const tick = async () => {
    try {
      const id = await rpc('find_match', { p_want_gender: want.g, p_want_ranges: [...want.r], p_any_intent: anyIntent });
      if (id) { waitTimer = null; clearInterval(window.__waitClock); ding('match'); bumpUnread(); return enterChat(id); }
    } catch (e) { waitTimer = null; await refresh().catch(() => {}); renderSearch(); show('s-search'); return info('Arama durdu', errMsg(e)); }
    if (waitTimer !== null) waitTimer = setTimeout(tick, 3000);
  };
  waitTimer = 0; tick();
}
$('cancelWait').onclick = async () => { clearTimeout(waitTimer); waitTimer = null; await rpc('leave_queue').catch(() => {}); await refresh(); renderSearch(); show('s-search'); };

// ---------- Sohbet ----------
let CH = null; // { id, channel, lastId, seen:Set, poll, voicePaths:[] }
let qPicked = [], answeringQ = null;
async function enterChat(id) {
  if (CH && CH.id !== id) leaveChatLocal();
  if (!CH) {
    CH = { id, lastId: 0, seen: new Set(), voicePaths: [], answered: new Set(), ended: false };
    $('msgs').innerHTML = '';
    CH.channel = sb.channel('chat-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${id}` }, p => addMsg(p.new))
      .on('broadcast', { event: 'typing' }, p => { if (p.payload && p.payload.u !== ME) showTyping(); })
      .on('broadcast', { event: 'read' }, p => { if (CH && p.payload && p.payload.u !== ME) { CH.theirRead = Math.max(CH.theirRead || 0, p.payload.upto || 0); updTicks(); } })
      .on('presence', { event: 'sync' }, () => { if (!CH) return; const st = CH.channel.presenceState(); CH.online = Object.values(st).flat().some(x => x.u && x.u !== ME); if (ST && ST.chat) renderChat(); })
      .subscribe(s => { if (s === 'SUBSCRIBED' && CH) { try { CH.channel.track({ u: ME }); } catch {} } });
    CH.poll = setInterval(pollChat, 4000);
  }
  await refresh();
  if (!ST.chat || ST.chat.id !== id) return chatEnded();
  await fetchMsgs();
  CH.loaded = true;
  renderChat();
  markRead();
}
let readTimer = null;
function markRead() {
  if (!CH || document.hidden || !CH.lastPartnerId || CH.lastPartnerId <= (CH.sentRead || 0)) return;
  clearTimeout(readTimer);
  readTimer = setTimeout(() => {
    if (!CH) return; const upto = CH.lastPartnerId; CH.sentRead = upto;
    sb.rpc('mark_read', { p_chat: CH.id, p_upto: upto }).then(() => {}, () => {});
    try { CH.channel.send({ type: 'broadcast', event: 'read', payload: { u: ME, upto } }); } catch {}
  }, 400);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) markRead(); });
function updTicks() {
  if (!CH) return;
  document.querySelectorAll('#msgs .m.me[data-id]').forEach(el => { const r = +el.dataset.id <= (CH.theirRead || 0); const tk = el.querySelector('.tick'); if (tk) { tk.textContent = r ? '✓✓' : '✓'; tk.classList.toggle('read', r); tk.title = r ? 'Okundu' : 'Gönderildi'; } });
}
const isRecent = iso => iso && Date.now() - new Date(iso).getTime() < 70000;
function seenText(iso, live) {
  if (live || isRecent(iso)) return 'Çevrimiçi';
  if (!iso) return 'Son görülme bilinmiyor';
  const d = new Date(iso), today = new Date().toDateString() === d.toDateString();
  return 'Son görülme ' + (today ? hhmm(iso) : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + hhmm(iso));
}
function leaveChatLocal() { if (!CH) return; clearInterval(CH.poll); sb.removeChannel(CH.channel); CH = null; answeringQ = null; }
async function fetchMsgs() {
  const { data } = await sb.from('messages').select('*').eq('chat_id', CH.id).gt('id', CH.lastId).order('id');
  (data || []).forEach(addMsg);
}
async function pollChat() {
  if (!CH) return;
  try { await refresh(); if (!ST.chat || ST.chat.id !== CH.id) return chatEnded(); await fetchMsgs(); renderChat(); } catch {}
}
function renderChat() {
  const c = ST.chat, p = c.partner;
  if (!c.is_friend_chat && !c.my_questions) {
    $('pAv').innerHTML = av(p.nick); $('pNick').textContent = p.nick; $('pMeta').textContent = `${gName(p.gender)} · ${p.age_range}` + (p.intents && p.intents.length ? ' · ' + intentShort(p.intents) : '');
    $('pTags').textContent = c.common && c.common.length ? 'Ortak ilgi alanlarınız: ' + tagLine(c.common) : (p.interests && p.interests.length ? 'İlgi alanları: ' + tagLine(p.interests) : '');
    if (!$('qlist').children.length) {
      qPicked = [];
      qTab = 0;
      $('qlist').innerHTML = QS.map((q, i) => `<button class="q" aria-pressed="false" data-i="${i}">${esc(q)}</button>`).join('');
      updQ();
    }
    if (!$('s-qs').classList.contains('on')) show('s-qs');
    return;
  }
  $('qlist').innerHTML = '';
  if (CH) CH.meta = { id: CH.id, nick: p.nick, friendChat: c.is_friend_chat, isFriend: c.is_friend };
  $('cAv').innerHTML = av(p.nick); $('cNick').textContent = p.nick;
  $('cMeta').textContent = (c.is_friend_chat ? 'Arkadaşın' : `${gName(p.gender)} · ${p.age_range}` + (p.intents && p.intents.length ? ' · ' + intentShort(p.intents) : '')) + ' · ' + seenText(p.last_seen, CH && CH.online);
  $('cMeta').classList.toggle('online', !!(CH && CH.online) || isRecent(p.last_seen));
  { const m = $('cMeta'); delete m.dataset.typing; m.classList.remove('typing-now'); if (CH && CH.typingUntil > Date.now()) setTypingMeta(true); }
  $('cTags').textContent = c.common && c.common.length ? 'Ortak ilgi: ' + tagLine(c.common) : (p.interests && p.interests.length ? 'İlgi alanları: ' + tagLine(p.interests) : '');
  if (CH) { CH.theirRead = Math.max(CH.theirRead || 0, c.their_read || 0); updTicks(); }
  const open = c.is_friend_chat || c.their_submitted;
  $('msgIn').disabled = $('sendBtn').disabled = !open;
  $('msgIn').placeholder = open ? 'Mesaj yaz…' : 'Karşı tarafın sorularını seçmesi bekleniyor…';
  $('tFriend').textContent = c.is_friend ? 'Arkadaşsınız' : c.friend_out ? 'İstek gönderildi' : 'Arkadaş ekle';
  $('tFriend').disabled = c.is_friend || c.friend_out;
  $('banner').innerHTML = c.friend_in && !c.is_friend
    ? `<div class="banner"><span><b>${esc(p.nick)}</b> seni arkadaş olarak eklemek istiyor. Sadece 1 arkadaş hakkın var.</span><div class="row"><button class="btn" id="fAcc">Kabul et</button><button class="ghost" id="fDec">Reddet</button></div></div>` : '';
  if ($('fAcc')) {
    $('fAcc').onclick = () => act('respond_friend', { p_chat: CH.id, p_accept: true });
    $('fDec').onclick = () => act('respond_friend', { p_chat: CH.id, p_accept: false });
  }
  const vb = $('voiceBtn'), active = c.voice_me && c.voice_them && c.voice_unlocked, n = Math.min(c.msg_count, VOICE_MSGS);
  $('voiceRing').setAttribute('stroke-dasharray', `${c.voice_unlocked ? 100 : n / VOICE_MSGS * 100} 100`);
  vb.classList.toggle('on', active); vb.classList.toggle('locked', !c.voice_unlocked);
  vb.title = active ? 'Sesli mesaj gönder' : c.voice_unlocked ? 'Sesli mesaj: izin gerekli' : `Sesli mesaj kilidi: ${n} / ${VOICE_MSGS} mesaj`;
  vb.setAttribute('aria-label', vb.title);
  if (!$('s-chat').classList.contains('on')) show('s-chat');
}
async function act(fn, args) { try { await rpc(fn, args); await refresh(); if (ST.chat) renderChat(); } catch (e) { info('Olmadı', errMsg(e)); } }

function addMsg(m) {
  if (!CH || m.chat_id !== CH.id || CH.seen.has(m.id)) return;
  CH.seen.add(m.id); CH.lastId = Math.max(CH.lastId, m.id);
  const mine = m.sender === ME, nick = ST?.chat?.partner?.nick || 'Karşı taraf';
  if (m.kind === 'event') {
    const t = { matched: `${nick} ile eşleştin. Saygılı ol, kurallara uy.`, friend_chat: 'Arkadaş sohbeti açıldı.',
      friend_request: mine ? 'Arkadaşlık isteği gönderdin.' : `${nick} arkadaşlık isteği gönderdi.`,
      friend_accepted: 'Artık arkadaşsınız.', friend_declined: mine ? 'Arkadaşlık isteğini reddettin.' : 'Arkadaşlık isteğin kabul edilmedi.',
      voice_on: mine ? 'Sesli mesaja izin verdin.' : `${nick} sesli mesaja izin verdi.`, voice_off: mine ? 'Sesli mesaj iznini geri aldın.' : `${nick} sesli mesaj iznini geri aldı.` }[m.body];
    if (t) sys(t);
    if (m.body === 'ended') { if (!mine) chatEnded(); return; }
    pollChat();
    return;
  }
  const d = document.createElement('div'); d.className = 'm ' + (mine ? 'me' : 'them');
  if (m.kind === 'question') {
    const s = document.createElement('small'); s.textContent = mine ? 'Senin sorun' : 'Onun sorusu'; d.append(s, document.createTextNode(QS[m.q] || ''));
    if (!mine) { const b = document.createElement('button'); b.className = 'ans'; b.textContent = 'Cevapla'; b.dataset.q = m.q; b.onclick = () => startAnswer(m.q); d.append(document.createElement('br'), b); }
  } else if (m.kind === 'answer') {
    const s = document.createElement('small'); s.textContent = 'Cevap: ' + (QS[m.q] || ''); d.append(s, document.createTextNode(m.body));
    if (mine) { CH.answered.add(m.q); document.querySelectorAll(`.ans[data-q="${m.q}"]`).forEach(b => b.remove()); }
  } else if (m.kind === 'voice') {
    d.classList.add('voice'); d.textContent = 'Sesli mesaj yükleniyor…'; CH.voicePaths.push(m.voice_path);
    sb.storage.from('voice').createSignedUrl(m.voice_path, 3600).then(({ data }) => {
      d.textContent = '';
      if (!data) { d.textContent = 'Sesli mesaj açılamadı'; return; }
      const a = document.createElement('audio'); a.controls = true; a.preload = 'none'; a.src = data.signedUrl;
      a.setAttribute('controlsList', 'nodownload noplaybackrate'); a.oncontextmenu = e => e.preventDefault();
      d.append(a, document.createTextNode(` 0:${String(m.voice_sec).padStart(2, '0')}`));
    });
  } else d.textContent = m.body;
  const tm = document.createElement('span'); tm.className = 't'; tm.textContent = hhmm(m.created_at); d.append(tm);
  if (mine) { d.dataset.id = m.id; const tk = document.createElement('span'); tk.className = 'tick'; tm.append(' ', tk); }
  if (!mine) { CH.lastPartnerId = Math.max(CH.lastPartnerId || 0, m.id); $('typing').hidden = true; CH.typingUntil = 0; setTypingMeta(false); if (CH.loaded) { ding('msg'); bumpUnread(); markRead(); } }
  $('msgs').append(d); $('msgs').scrollTop = 1e9;
  if (mine) updTicks();
}
let typingTimer = null, lastTypingSent = 0;
function showTyping() {
  const el = $('typing'); el.hidden = false; $('msgs').scrollTop = 1e9;
  if (CH) CH.typingUntil = Date.now() + 3500;
  setTypingMeta(true);
  clearTimeout(typingTimer); typingTimer = setTimeout(() => { el.hidden = true; setTypingMeta(false); }, 3500);
}
// Sohbetin üstündeki durum yazısı karşı taraf yazarken "yazıyor…" olur
function setTypingMeta(on) {
  const m = $('cMeta'); if (!m) return;
  if (on) { if (!m.dataset.typing) m.dataset.base = m.textContent; m.dataset.typing = '1'; m.textContent = 'yazıyor…'; m.classList.add('typing-now'); }
  else if (m.dataset.typing) { delete m.dataset.typing; m.textContent = m.dataset.base || ''; m.classList.remove('typing-now'); }
}
$('msgIn').addEventListener('input', () => {
  if (!CH || !CH.channel || Date.now() - lastTypingSent < 2000) return;
  lastTypingSent = Date.now();
  try { CH.channel.send({ type: 'broadcast', event: 'typing', payload: { u: ME } }); } catch {}
});
const hhmm = iso => { const d = iso ? new Date(iso) : new Date(); return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); };
const sys = t => { const d = document.createElement('div'); d.className = 'm sys'; d.textContent = t; $('msgs').append(d); $('msgs').scrollTop = 1e9; };

function startAnswer(q) {
  if (CH.answered.has(q)) return;
  answeringQ = q; $('answering').hidden = false; $('answeringTxt').textContent = 'Cevaplıyorsun: ' + QS[q]; $('msgIn').focus();
}
$('answerCancel').onclick = () => { answeringQ = null; $('answering').hidden = true; };
// Mesaj gönderince klavye açık kalsın: gönder düğmesi yazı kutusundan odağı çalmasın
['mousedown', 'pointerdown'].forEach(ev => $('sendBtn').addEventListener(ev, e => { if (document.activeElement === $('msgIn')) e.preventDefault(); }));
const coarse = window.matchMedia('(pointer: coarse)').matches;
let kbTimer = null;
$('msgIn').addEventListener('focus', () => { clearTimeout(kbTimer); if (coarse) { $('kbDown').hidden = false; document.body.classList.add('typing-mode'); setTimeout(fitScreen, 300); } });
$('msgIn').addEventListener('blur', () => { kbTimer = setTimeout(() => { $('kbDown').hidden = true; document.body.classList.remove('typing-mode'); fitScreen(); }, 150); });
$('kbDown').addEventListener('pointerdown', e => { e.preventDefault(); $('msgIn').blur(); $('kbDown').hidden = true; document.body.classList.remove('typing-mode'); });
$('sendForm').onsubmit = async e => {
  e.preventDefault();
  const keepKb = document.activeElement === $('msgIn');
  const v = $('msgIn').value.trim(); if (!v || !CH) return;
  if (keepKb) $('msgIn').focus();
  $('sendBtn').disabled = true;
  try {
    const r = await rpc('send_message', { p_chat: CH.id, p_body: v, p_answer_to: answeringQ });
    $('msgIn').value = ''; answeringQ = null; $('answering').hidden = true;
    await fetchMsgs();
    if (r && r.filtered) sys('Kişisel bilgi, bağlantı ya da uygun olmayan söz içerdiği için mesajının bir kısmı gizlendi.');
    await refresh(); if (ST.chat) renderChat();
  } catch (err) { info('Gönderilemedi', errMsg(err)); }
  $('sendBtn').disabled = false;
  if (keepKb && !$('veil').classList.contains('on')) $('msgIn').focus();
};

// Açılış soruları
function updQ() {
  $('qCount').textContent = `${qPicked.length} / 3 seçildi`; $('qGo').disabled = !qPicked.length;
  $('qGo').textContent = qPicked.length ? `Soruları gönder (${qPicked.length})` : 'Soruları gönder';
  document.querySelectorAll('#qlist .q').forEach(b => { const i = +b.dataset.i, on = qPicked.includes(i); b.setAttribute('aria-pressed', on); b.disabled = !on && qPicked.length >= 3; b.hidden = !Q_CATS[qTab][1].includes(i); });
  $('qTabs').innerHTML = Q_CATS.map((c, k) => { const n = qPicked.filter(i => c[1].includes(i)).length; return `<button type="button" role="tab" aria-selected="${k === qTab}" data-k="${k}">${c[0]}${n ? ` <b>${n}</b>` : ''}</button>`; }).join('');
}
// Soru kategorileri: liste kısa kalsın diye sekmelere ayrıldı
const Q_CATS = [['Gündelik', [0, 1, 2, 3, 5, 8, 9, 12]], ['Eğlenceli', [4, 6, 7, 10, 11, 13, 14, 15]], ['Romantik', [16, 17, 18, 19, 20, 21]]];
let qTab = 0;
$('qTabs').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; qTab = +b.dataset.k; updQ(); });
$('qRandom').onclick = () => { const all = QS.map((_, i) => i); qPicked = []; while (qPicked.length < 3) { const i = all.splice(Math.floor(Math.random() * all.length), 1)[0]; qPicked.push(i); } updQ(); };
$('qlist').addEventListener('click', e => { const b = e.target.closest('.q'); if (!b) return; const i = +b.dataset.i; qPicked = qPicked.includes(i) ? qPicked.filter(x => x !== i) : [...qPicked, i]; updQ(); });
$('qGo').onclick = async () => { $('qGo').disabled = true; try { await rpc('submit_questions', { p_chat: CH.id, p_qs: qPicked }); await fetchMsgs(); await refresh(); renderChat(); } catch (e) { info('Olmadı', errMsg(e)); updQ(); } };

// Araçlar
$('tFriend').onclick = () => sheet(`<h3>${esc(ST.chat.partner.nick)} arkadaş olarak eklensin mi?</h3><p>Sadece <b>1 arkadaş</b> hakkın var. Karşı taraf da kabul ederse arkadaş olursunuz.</p>`,
  [['İstek gönder', () => { closeSheet(); act('request_friend', { p_chat: CH.id }); }, 'btn'], ['Vazgeç', closeSheet]]);
$('tReport').onclick = () => {
  let reason = null;
  sheet(`<h3>Şikayet et</h3><p class="muted small">Şikayetler incelenir. Bu sohbetin kaydı inceleme için saklanır ve kişi engellenir.</p><div class="qlist" id="rs">${REASONS.map(r => `<button class="q" aria-pressed="false" data-r="${r[0]}">${r[1]}</button>`).join('')}</div>`,
    [['Şikayeti gönder', async () => {
      if (!reason) return;
      try { await rpc('report_user', { p_chat: CH.id, p_reason: reason }); closeSheet(); finishChat('Şikayetin alındı ve kişi engellendi. Teşekkürler.'); } catch (e) { info('Olmadı', errMsg(e)); }
    }, 'btn'], ['Vazgeç', closeSheet]],
    () => { $('rs').onclick = e => { const b = e.target.closest('.q'); if (!b) return; reason = b.dataset.r; document.querySelectorAll('#rs .q').forEach(x => x.setAttribute('aria-pressed', x === b)); }; });
};
$('tBlock').onclick = () => sheet(`<h3>${esc(ST.chat.partner.nick)} engellensin mi?</h3><p>Bir daha karşına çıkmaz ve sohbet sona erer.</p>`,
  [['Engelle', async () => { closeSheet(); await removeVoices(); try { await rpc('block_user', { p_chat: CH.id }); finishChat('Kişi engellendi.'); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]]);
const askEnd = () => sheet(`<h3>Sohbet bitirilsin mi?</h3><p>Mesajlar silinir.${ST.chat?.is_friend ? ' Arkadaşın olduğu için ona ana ekrandan tekrar ulaşabilirsin.' : ''}</p>`,
  [['Bitir', async () => { closeSheet(); await removeVoices(); try { await rpc('end_chat', { p_chat: CH.id }); finishChat('Sohbet sona erdi.', true); } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]]);
$('tEnd').onclick = askEnd; $('qEnd').onclick = askEnd;
async function removeVoices() { if (CH && CH.voicePaths.length) await sb.storage.from('voice').remove(CH.voicePaths).catch(() => {}); }
async function finishChat(note, ask) {
  const past = CH && CH.meta ? CH.meta : null;
  if (CH) CH.ended = true; leaveChatLocal(); await refresh(); renderSearch(); show('s-search');
  if (ask && past && !past.friendChat && !past.isFriend && !ST.friend && !ST.profile.friend_cooldown_until) return askLike(past, note);
  info(note, 'Yeni bir eşleşme arayabilirsin.');
}
const likedNicks = new Set();
function askLike(past, title) {
  sheet(`<h3>${esc(title)}</h3><p><b>${esc(past.nick)}</b> ile tekrar konuşmak ister misin?</p><p class="muted small">İkiniz de "Evet" derseniz arkadaş olursunuz ve tek arkadaş hakkınız kullanılır. Karşı taraf, sen "Hayır" dersen bunu görmez.</p>`,
    [['Evet, isterim', async () => {
      closeSheet();
      try {
        const r = await rpc('like_partner', { p_chat: past.id, p_like: true });
        if (r.friends) { ding('match'); await refresh(); renderSearch(); return info('Karşılıklı!', `${past.nick} de seninle konuşmak istiyordu. Artık arkadaşsınız.`); }
        if (r.mutual) return info('Karşılıklı ama…', 'İkiniz de istediniz, ancak birinizin arkadaş hakkı şu an dolu.');
        likedNicks.add(past.nick);
        info('Cevabın kaydedildi', `${past.nick} de isterse arkadaş olacaksınız; sana haber vereceğiz.`);
      } catch (e) { info('Olmadı', errMsg(e)); }
    }, 'btn'], ['Hayır', () => { closeSheet(); rpc('like_partner', { p_chat: past.id, p_like: false }).catch(() => {}); }]]);
}
async function homePoll() {
  if (!ST || !ST.profile || !$('s-search').classList.contains('on') || document.hidden) return;
  const hadFriend = ST.friend && ST.friend.nick;
  try { await refresh(); } catch { return; }
  if (ST.chat) { ding('match'); bumpUnread(); return enterChat(ST.chat.id); }
  const hb = KL ? KL.hearts_new : 0, lb = KL ? (KL.letters || []).length : 0;
  await loadKulis();
  if (KL && (KL.hearts_new > hb || (KL.letters || []).length > lb)) { ding(); bumpUnread(); }
  renderSearch();
  if (!hadFriend && ST.friend && likedNicks.has(ST.friend.nick)) { likedNicks.delete(ST.friend.nick); ding('match'); bumpUnread(); info('Karşılıklı!', `${ST.friend.nick} de seninle tekrar konuşmak istedi. Artık arkadaşsınız.`); }
}
async function chatEnded() {
  if (!CH || CH.ended) return; CH.ended = true;
  const past = CH.meta || null;
  leaveChatLocal(); await refresh().catch(() => {}); renderSearch(); show('s-search');
  if (past && !past.friendChat && !past.isFriend && !ST.friend && !ST.profile.friend_cooldown_until) return askLike(past, `${past.nick} sohbetten ayrıldı`);
  info('Sohbet sona erdi', past ? `${past.nick} sohbetten ayrıldı.` : 'Karşı taraf sohbetten ayrıldı.');
}

// ---------- Sesli mesaj ----------
let rec = null;
$('voiceBtn').onclick = () => {
  const c = ST.chat;
  if (!c.voice_unlocked) return sheet(`<h3>Sesli mesaj henüz kilitli</h3><p>Sesli mesaj, birbirinizi biraz tanıdıktan sonra açılır: açılış sorularından sonra sohbette <b>${VOICE_MSGS} mesaj</b> geçmesi ya da <b>arkadaş olmanız</b> yeterli.</p><p class="muted">Şu an: ${Math.min(c.msg_count, VOICE_MSGS)} / ${VOICE_MSGS} mesaj</p>`, [['Tamam', closeSheet, 'btn']]);
  if (!c.voice_me) return sheet(`<h3>Sesli mesaja izin ver</h3><p>Sesin, seni tanıtan bir özelliktir. İkiniz de izin verirseniz en fazla <b>${VOICE_MAX} saniyelik</b> sesli mesaj gönderebilirsiniz.</p><ul><li>Sesli mesajlar sohbet bitince silinir; şikayet edilenler inceleme için saklanır.</li><li>İznini istediğin zaman geri alabilirsin.</li></ul>`,
    [['İzin veriyorum', () => { closeSheet(); act('set_voice_consent', { p_chat: CH.id, p_on: true }); }, 'btn'], ['Vazgeç', closeSheet]]);
  if (!c.voice_them) return sheet(`<h3>Onay bekleniyor</h3><p>${esc(c.partner.nick)} henüz sesli mesaja izin vermedi.</p>`,
    [['Tamam', closeSheet, 'btn'], ['İznimi geri al', () => { closeSheet(); act('set_voice_consent', { p_chat: CH.id, p_on: false }); }]]);
  openRecorder();
};
function pickMime() { for (const t of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm']) if (window.MediaRecorder && MediaRecorder.isTypeSupported(t)) return t; return ''; }
function openRecorder() {
  sheet(`<h3>Sesli mesaj</h3><div class="rec"><b id="recT">0:00</b><span class="muted small" id="recS">Kayda başlamak için dokun (en fazla ${VOICE_MAX} sn)</span></div>`,
    [['Kayda başla', toggleRec, 'btn'], ['İznimi geri al', () => { stopRec(true); closeSheet(); act('set_voice_consent', { p_chat: CH.id, p_on: false }); }], ['Vazgeç', () => { stopRec(true); closeSheet(); }]]);
}
async function toggleRec() {
  const btn = $('sheet').querySelector('[data-a="0"]');
  if (rec) { stopRec(false); return; }
  const mime = pickMime();
  if (!mime) return info('Desteklenmiyor', 'Bu tarayıcı ses kaydını desteklemiyor.');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch { return info('Mikrofon izni gerekli', 'Tarayıcı ayarlarından bu siteye mikrofon izni ver.'); }
  const chunks = [], mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 96000 });
  rec = { mr, stream, start: Date.now(), cancel: false };
  mr.ondataavailable = e => e.data.size && chunks.push(e.data);
  mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); const r = rec; rec = null; clearInterval(r.timer); if (!r.cancel) uploadVoice(new Blob(chunks, { type: mime.split(';')[0] }), Math.max(1, Math.round((Date.now() - r.start) / 1000))); };
  mr.start();
  rec.timer = setInterval(() => { const s = Math.floor((Date.now() - rec.start) / 1000); const t = $('recT'); if (t) t.textContent = `0:${String(s).padStart(2, '0')}`; if (s >= VOICE_MAX) stopRec(false); }, 250);
  btn.textContent = 'Bitir ve gönder'; $('recS').innerHTML = '<span class="dot" style="display:inline-block"></span> Kaydediliyor';
}
function stopRec(cancel) { if (!rec) return; rec.cancel = cancel; rec.mr.stop(); }
async function uploadVoice(blob, sec) {
  closeSheet();
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const path = `${CH.id}/${ME}/${crypto.randomUUID()}.${ext}`;
  try {
    const { error } = await sb.storage.from('voice').upload(path, blob, { contentType: blob.type, upsert: false });
    if (error) throw error;
    await rpc('send_voice', { p_chat: CH.id, p_path: path, p_sec: Math.min(sec, VOICE_MAX) });
    await fetchMsgs();
  } catch (e) { info('Sesli mesaj gönderilemedi', errMsg(e)); }
}

// ---------- Verilerimi sil ----------
$('deleteMe').onclick = () => sheet(`<h3>Tüm verilerin silinsin mi?</h3><p>Rumuzun, arkadaşın, sohbetlerin ve tercihlerin kalıcı olarak silinir. Bu işlem geri alınamaz.</p>`,
  [['Evet, kalıcı olarak sil', async () => { closeSheet(); try { await removeVoices(); leaveChatLocal(); await rpc('delete_me'); await sb.auth.signOut(); show('s-intro'); info('Verilerin silindi', ''); $('deleteMe').hidden = true; } catch (e) { info('Olmadı', errMsg(e)); } }, 'btn'], ['Vazgeç', closeSheet]]);

// ---------- Hukuki metinler ----------
// Hukuki metinler. Veri sorumlusu bilgileri (VS_AD, VS_EPOSTA) yayından önce doldurulur.
const VS_AD = 'Anıl Önsıra';
const VS_EPOSTA = 'anilonsira@gmail.com';
const DOC_DATE = '29 Kasım 2026';
const DOCS = {
  kvkk: `<h3>KVKK Aydınlatma Metni</h3><p class="small muted">Son güncelleme: ${DOC_DATE}</p>
<p>Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, Tek Kalbim'i kullanırken kişisel verilerinin nasıl işlendiğini anlatır.</p>
<h4>1. Veri sorumlusu</h4><p>${VS_AD} (gerçek kişi). İletişim: ${VS_EPOSTA}</p>
<h4>2. Hangi verileri işliyoruz?</h4><ul>
<li><b>Profil bilgileri:</b> sana verilen rumuz, beyan ettiğin cinsiyet, doğum tarihinden hesaplanan yaş aralığı, seçtiğin ilgi alanları, burada ne aradığına dair seçimin (örneğin uzun süreli ilişki ya da arkadaşlık), kabul ettiğin metinlerin sürümü ve kabul zamanı. Doğum tarihin yalnızca yaş kontrolü için kullanılır, <b>saklanmaz</b>.</li>
<li><b>İletişim içerikleri:</b> sohbetlerdeki yazılı mesajlar, seçilen açılış soruları ve cevapları, iki tarafın izniyle gönderilen sesli mesajlar, arkadaşına gönderdiğin kalp ve mektuplar.</li>
<li><b>İşlem güvenliği bilgileri:</b> IP adresi, bağlantı tarih ve saatleri, oturum tanımlayıcısı, son görülme zamanı, kayıt ve bağlantı olayları.</li>
<li><b>Kullanım kayıtları:</b> eşleşmeler, arkadaşlık, sohbet sonu tercihleri, engelleme ve şikayet kayıtları.</li>
<li><b>Bildirim aboneliği:</b> bildirimleri açarsan cihazının bildirim adresi.</li></ul>
<p>Hiçbir zaman adını, telefonunu, e-postanı veya fotoğrafını istemeyiz. Sohbetlerde sağlık, din, siyasi görüş gibi özel nitelikli kişisel verilerini paylaşmamanı rica ederiz; bu tür verileri işlemeyi amaçlamıyoruz.</p>
<h4>3. Hangi amaçlarla işliyoruz?</h4><ul>
<li>Seni uygun kişilerle eşleştirmek, sohbet, arkadaşlık, sesli mesaj ve bildirim hizmetlerini sunmak</li>
<li>18 yaş sınırını ve kullanım kurallarını uygulamak</li>
<li>Şikayetleri incelemek; taciz, dolandırıcılık ve sahte hesapları önlemek</li>
<li>5651 sayılı Kanun başta olmak üzere mevzuattan doğan yükümlülükleri yerine getirmek, yetkili makamların talebine cevap vermek</li></ul>
<h4>4. Hukuki sebepler</h4><p>KVKK m.5/2 kapsamında: hizmet sözleşmesinin kurulması ve ifası (c), hukuki yükümlülüğün yerine getirilmesi (ç), bir hakkın tesisi, kullanılması veya korunması (e) ve temel hak ve özgürlüklerine zarar vermemek kaydıyla meşru menfaatimiz (f).</p>
<h4>5. Toplama yöntemi</h4><p>Veriler, siteyi kullanırken senin beyanınla ve sistem tarafından otomatik olarak, elektronik ortamda toplanır.</p>
<h4>6. Kimlere aktarıyoruz?</h4><ul>
<li><b>Altyapı hizmet sağlayıcıları:</b> veritabanı ve dosya depolama için Supabase (sunucular Almanya'da), sitenin yayını için Vercel (ABD), sitenin kaynak dosyalarının saklanması için GitHub (ABD). Bu aktarımlar KVKK m.9 kapsamında yurt dışına aktarım niteliğindedir.</li>
<li><b>Bildirim servisleri:</b> bildirimleri açarsan, bildirimin cihazına ulaşması için telefonunun ya da tarayıcının bildirim servisine (Apple, Google, Mozilla gibi) şifreli bildirim iletilir. Bildirimde mesaj içeriği bulunmaz.</li>
<li><b>Yetkili kamu kurum ve kuruluşları:</b> yalnızca mevzuatın gerektirdiği hallerde ve resmi talep üzerine.</li></ul>
<p>Verilerini reklam amacıyla kullanmayız, satmayız ve üçüncü kişilerle paylaşmayız.</p>
<h4>7. Ne kadar saklıyoruz?</h4><ul>
<li>Arkadaşına gönderdiğin kalp ve mektuplar arkadaşlık bitince silinir; en fazla 1 yıl saklanır.</li>
<li>Yazılı ve sesli mesajlar sohbet bitince silinir. Biten sohbetin kalan kaydı 30 gün içinde tamamen silinir.</li>
<li>Şikayet edilen sohbetler inceleme süresince, inceleme bittikten sonra en fazla 6 ay saklanır.</li>
<li>IP adresi ve bağlantı kayıtları, 5651 sayılı Kanun gereği 2 yıl saklanır; hesabını silsen de bu süre boyunca tutulur.</li>
<li>180 gün boyunca hiç girmediğin hesap otomatik olarak silinir.</li>
<li>Hesabını istediğin an sitenin altındaki <b>Verilerimi sil</b> bağlantısıyla silebilirsin.</li></ul>
<h4>8. Haklarınız (KVKK m.11)</h4><p>Kişisel verilerinin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme; işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme; yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme; eksik veya yanlış işlenmişse düzeltilmesini, şartları oluşmuşsa silinmesini veya yok edilmesini ve bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme; münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etme; kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini talep etme haklarına sahipsin.</p>
<p>Başvurunu ${VS_EPOSTA} adresine, rumuzunu belirterek iletebilirsin. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. Cevabımızı yeterli bulmazsan Kişisel Verileri Koruma Kurulu'na şikayette bulunabilirsin.</p>`,
  terms: `<h3>Kullanım Koşulları</h3><p class="small muted">Son güncelleme: ${DOC_DATE}</p>
<h4>1. Kabul</h4><p>Tek Kalbim'i kullanarak bu koşulları kabul etmiş olursun. Kabul etmiyorsan siteyi kullanma.</p>
<h4>2. Yaş sınırı</h4><p>Site yalnızca 18 yaş ve üzeri kişiler içindir. Yaşını yanlış beyan ettiği anlaşılan veya 18 yaşından küçük olduğundan şüphelenilen hesaplar, inceleme süresince askıya alınır ve gerekirse kalıcı olarak engellenir.</p>
<h4>3. Hesapsız ve anonim kullanım</h4><p>Kayıt için ad, telefon veya e-posta istenmez; sana rastgele bir rumuz verilir. Hesabın yalnızca bu cihazdaki tarayıcına bağlıdır. Tarayıcı verilerini silersen ya da başka cihazdan girersen rumuzun ve arkadaşın kaybolur; bunu önlemek için kulisteki taşıma koduyla hesabını yeni cihaza taşıyabilirsin. Taşıma kodunu kimseyle paylaşma.</p>
<h4>4. Davranış kuralları</h4><ul>
<li>Taciz, tehdit, hakaret, nefret söylemi ve ayrımcılık yasaktır.</li>
<li>Müstehcen, cinsel içerikli veya şiddet içeren mesaj ve ses gönderilemez.</li>
<li>Telefon, adres, sosyal medya hesabı gibi kişisel bilgiler istenemez ve paylaşılamaz; bu bilgiler otomatik olarak gizlenir.</li>
<li>Para veya hediye istemek, reklam, dolandırıcılık ve başka sitelere yönlendirme yasaktır.</li>
<li>Başkasının yerine geçmek, sahte veya çoklu hesap açmak yasaktır. Aynı bağlantıdan günde açılabilecek hesap sayısı sınırlıdır.</li>
<li>Sesli mesajları kaydetmek, ekran görüntüsü alarak paylaşmak veya sohbetleri ifşa etmek yasaktır.</li></ul>
<h4>5. Site kuralları</h4><ul>
<li>Her kullanıcının günde ${DAILY} eşleşme hakkı vardır; haklar gece yarısı yenilenir.</li>
<li>Aynı anda yalnızca 1 arkadaşın olabilir; arkadaşlıktan çıkardıktan sonra yeni arkadaş eklemek için ${COOLDOWN_H} saat beklenir.</li>
<li>Sesli mesaj, açılış soruları hariç ${VOICE_MSGS} mesaj sonra ya da arkadaş olunca, iki tarafın izniyle açılır ve en fazla ${VOICE_MAX} saniyedir.</li></ul>
<h4>6. İçerikten sorumluluk</h4><p>Gönderdiğin mesaj ve seslerden yalnızca sen sorumlusun. Tek Kalbim, 5651 sayılı Kanun kapsamında kullanıcı içeriklerini kontrol etmekle yükümlü değildir; hukuka aykırı içerikten şikayet veya resmi bildirim yoluyla haberdar olduğunda içeriği kaldırır ve gerekli önlemleri alır.</p>
<h4>7. Şikayet ve yaptırımlar</h4><p>Kurallara aykırı davranan kişiyi sohbet ekranındaki <b>Şikayet et</b> düğmesiyle bildirebilirsin; şikayet edilen sohbet incelenmek üzere saklanır. Kısa sürede birden fazla kişiden şikayet alan hesaplar otomatik olarak askıya alınır. Kural ihlalinde uyarı yapılmadan askıya alma veya kalıcı engelleme uygulanabilir. Suç oluşturabilecek durumlar ve yetkili makamların talepleri mevzuat çerçevesinde değerlendirilir.</p>
<h4>8. Hizmetin niteliği</h4><p>Tek Kalbim ücretsiz sunulur. Hizmetin kesintisiz veya hatasız olacağı garanti edilmez; özellikler önceden haber verilmeden değiştirilebilir. Tanıştığın kişilerle site dışında görüşmeye karar verirsen kişisel güvenliğin için kalabalık ve herkese açık yerleri tercih et.</p>
<h4>9. Hesabın silinmesi</h4><p>Sitenin altındaki <b>Verilerimi sil</b> bağlantısıyla hesabını ve verilerini istediğin an silebilirsin. Yasal saklama süresi olan bağlantı kayıtları bu sürenin sonunda silinir.</p>
<h4>10. Değişiklikler ve iletişim</h4><p>Bu koşullar güncellenebilir; önemli değişikliklerde sitede bildirim yapılır. Sorun, şikayet ve hukuka aykırı içerik bildirimleri için: ${VS_EPOSTA}</p>`,
  cookie: `<h3>Çerezler ve cihazda saklanan bilgiler</h3>
<p>Tek Kalbim reklam, analiz veya takip çerezi kullanmaz. Tarayıcında yalnızca sitenin çalışması için zorunlu olan bilgiler saklanır:</p><ul>
<li><b>Oturum bilgisi:</b> hesap açmadan kullandığın için seni tanımamızı sağlar; rumuzun, arkadaşın ve engellediğin kişiler buna bağlıdır.</li>
<li><b>Tercihlerin:</b> arama filtrelerin, gece/gündüz teması ve 18 yaş engeli bilgisi.</li></ul>
<p>Yazı tipleri ve kullanılan tüm dosyalar sitenin kendisinden yüklenir; başka bir firmaya istek gönderilmez.</p>
<p class="muted small">Tarayıcı verilerini silersen bu bilgiler de silinir ve hesabına bir daha ulaşamazsın.</p>`
};

document.addEventListener('click', e => { const b = e.target.closest('[data-doc]'); if (!b) return; e.preventDefault(); sheet(DOCS[b.dataset.doc], [['Kapat', closeSheet, 'btn']]); });

// ---------- Telefon bildirimleri ----------
const PUSH_FN = CFG.SUPABASE_URL ? CFG.SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/push' : '';
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let swReg = null;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => { swReg = r; renderPushBox(); }).catch(() => {});
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function currentSub() { try { return swReg ? await swReg.pushManager.getSubscription() : null; } catch { return null; } }
async function saveSub(sub) { const j = sub.toJSON(); await rpc('save_push', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); }
async function renderPushBox() {
  const box = $('pushBox'); if (!box) return;
  if (!pushSupported) {
    box.hidden = !isIOS;
    box.innerHTML = isIOS ? '<b>Bildirim almak için</b><span class="small muted">iPhone\'da bildirimler, Tek Kalbim ana ekrana yüklenince çalışır. Yukarıdaki "Uygulamayı yükle" adımlarını izle, sonra uygulamayı ana ekrandan açıp buradan bildirimleri aç.</span>' : '';
    return;
  }
  box.hidden = false;
  if (Notification.permission === 'denied') { box.innerHTML = '<b>Bildirimler engelli</b><span class="small muted">Tarayıcı ayarlarından bu siteye bildirim izni verirsen yeni mesajlardan haberin olur.</span>'; return; }
  const sub = Notification.permission === 'granted' ? await currentSub() : null;
  if (sub) {
    box.innerHTML = '<b>Bildirimler açık</b><span class="small muted">Site kapalıyken yeni mesaj ve arkadaşlık isteklerinden haberin olacak.</span><button class="link" id="pushOff" type="button">Kapat</button>';
    $('pushOff').onclick = async () => { try { await rpc('delete_push', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); } catch {} renderPushBox(); };
    if (ME && !window.__subSaved) { window.__subSaved = true; saveSub(sub).catch(() => {}); }
  } else {
    box.innerHTML = '<b>Bildirimleri aç</b><span class="small muted">Site kapalıyken yeni mesaj ve arkadaşlık isteklerinden haberin olsun. Mesajın içeriği bildirimde görünmez.</span><button class="btn" id="pushOn" type="button">Bildirimleri aç</button>';
    $('pushOn').onclick = enablePush;
  }
}
async function enablePush() {
  try {
    if (!swReg) swReg = await navigator.serviceWorker.register('sw.js');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return renderPushBox();
    const { publicKey } = await (await fetch(PUSH_FN)).json();
    const sub = await swReg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(publicKey) });
    await saveSub(sub); window.__subSaved = true;
    info('Bildirimler açıldı', 'Site kapalıyken yeni mesajlardan haberin olacak.');
  } catch (e) { info('Bildirimler açılamadı', 'Bir sorun oluştu, biraz sonra tekrar dene.'); }
  renderPushBox();
}

// ---------- Uygulamayı yükle (ana ekrana ekle) ----------
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; renderInstallBox(); });
window.addEventListener('appinstalled', () => { installEvt = null; renderInstallBox(); info('Uygulama yüklendi', 'Tek Kalbim artık ana ekranında. Oradan açınca tam ekran çalışır.'); });
const SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function renderInstallBox() {
  const box = $('installBox'); if (!box) return;
  if (isStandalone || (!installEvt && !isIOS)) { box.hidden = true; return; }
  box.hidden = false;
  box.innerHTML = '<b>Tek Kalbim\'i telefonuna yükle</b><span class="small muted">Ana ekranından tek dokunuşla aç, tam ekran kullan' + (isIOS ? ' ve bildirim al.' : '.') + '</span><button class="btn" id="installBtn" type="button">Uygulamayı yükle</button>';
  $('installBtn').onclick = async () => {
    if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch {} installEvt = null; renderInstallBox(); return; }
    sheet(`<h3>iPhone'a yükleme</h3><ol class="steps">
      <li><b>Safari</b> ile bu sayfadayken alttaki <b>Paylaş</b> düğmesine dokun ${SHARE_ICON}. Chrome kullanıyorsan Paylaş düğmesi adres çubuğunun sağındadır.</li>
      <li>Açılan listeyi biraz aşağı kaydır ve <b>Ana Ekrana Ekle</b>'yi seç.</li>
      <li>Sağ üstteki <b>Ekle</b>'ye dokun.</li>
      <li>Ana ekranındaki kırmızı kalp simgesinden <b>Tek Kalbim</b>'i aç. Artık tam ekran çalışır ve bildirimleri açabilirsin.</li></ol>`,
      [['Anladım', closeSheet, 'btn']]);
  };
}

// ---------- Gece / gündüz teması ----------
const THEMES = [['auto', 'Otomatik', 'Telefonunun ayarına göre değişir'], ['light', 'Gündüz', 'Hep açık renk'], ['dark', 'Gece', 'Hep koyu renk']];
const T_ICON = { auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/></svg>', light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor"/></svg>' };
function applyTheme(t) {
  if (!T_ICON[t]) t = 'auto';
  if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  store.set('tk_theme', t);
  $('themeBtn').innerHTML = T_ICON[t]; $('themeBtn').title = 'Görünüm: ' + THEMES.find(x => x[0] === t)[1];
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach(m => { if (!m.dataset.orig) m.dataset.orig = m.content; m.content = t === 'auto' ? m.dataset.orig : (t === 'dark' ? '#0f2f3a' : '#fffdf9'); });
}
applyTheme(store.get('tk_theme') || 'auto');
$('themeBtn').onclick = () => {
  const cur = store.get('tk_theme') || 'auto';
  sheet(`<h3>Görünüm</h3><div class="qlist">${THEMES.map(x => `<button class="q themeopt" aria-pressed="${x[0] === cur}" data-t="${x[0]}">${T_ICON[x[0]]}<span><b>${x[1]}</b><br><span class="small muted">${x[2]}</span></span></button>`).join('')}</div>`,
    [['Kapat', closeSheet]],
    () => { $('sheet').querySelectorAll('.themeopt').forEach(b => b.onclick = () => { applyTheme(b.dataset.t); closeSheet(); }); });
};

// ---------- Başlat ----------
if (!configured) show('s-setup'); else route().catch(e => info('Bağlantı sorunu', errMsg(e)));
