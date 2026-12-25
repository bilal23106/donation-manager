(function () {
'use strict';
/* ================= text (English + Urdu) ================= */
const EN = {repCol:'Representative',signIn:'Sign in',loginId:'Login ID',password:'Password',signOut:'Sign out',newDon:'New donation',donations:'Donations',dash:'Dashboard',team:'Team',donors:'Donors',msg:'Message',more:'More',
donorName:'Donor name',phone:'Mobile number',city:'City / area',cityHint:'e.g. Aligarh, Delhi',amount:'Amount (₹)',type:'Type',mode:'Payment mode',
saveMake:'Save & make receipt',optIn:'Donor is happy to receive WhatsApp updates',receipt:'Receipt',sendWA:'Send thank-you on WhatsApp',copyText:'Copy receipt text',openReceipt:'Open printable receipt',close:'Close',
today:'Today',month:'This month',year:'This year',all:'All time',total:'Total collected',count:'Donations',byRep:'By representative',byType:'By type',byMode:'By payment mode',
cash:'Cash handover',searchPh:'Search name, phone, receipt…',none:'Nothing here yet.',cancel:'Cancel this entry',reason:'Reason for cancelling',confirm:'Confirm',settings:'Settings',language:'اردو',
newRep:'Add representative',name:'Full name',centre:'Centre / branch',setPass:'Password (min 6 characters)',create:'Create',disable:'Disable',enable:'Enable',reset:'Reset password',handover:'Record cash handed over',
collected:'Cash collected',handed:'Handed to office',pending:'Pending',zakatTotal:'Zakat collected',loading:'Loading…',setupTitle:'Set up your admin account',setupInfo:'You are the first person here, so this account becomes the Admin.',
msgTitle:'Message all donors',msgInfo:'Write once, then tap Send next to each donor. WhatsApp opens with the message ready.',msgText:'Message ({name} is replaced by the donor’s name)',onlyOptIn:'Only donors who agreed',
allCities:'All cities',allTypes:'All types',send:'Send',sent:'Sent',copyNums:'Copy all numbers',orgName:'NGO name',regLine:'Registration / 80G line',address:'Address (on receipt)',cc:'Country code',
tpl:'WhatsApp thank-you text',save:'Save',saved:'Saved',cancelled:'CANCELLED',by:'Collected by',received:'Received from',date:'Date',noReceipt:'Receipt no.',filterAll:'All',pass2:'New password',
mine:'My collection',cashNote:'Cash collected means entries paid in cash. Record each time a representative hands cash to the office.',exportT:'Download to Excel',myPass:'Change my password',oldPass:'Current password',
autoSend:'Send automatically to all',autoNote:'Uses your approved WhatsApp template. Only donors who agreed will receive it.',offline:'Saved on this phone. It will upload when you are online.',pendingUp:'waiting to upload',
waAuto:'Receipt and thank-you sent to the donor on WhatsApp',waDelivered:'Delivered to the donor’s WhatsApp',waRead:'Donor has read it',waTest:'Send a test message',waTestHint:'Mobile number to test with',waWebhook:'Delivery tracking (optional)',waFail:'Automatic WhatsApp failed',resend:'Try again',waQueued:'Sending thank-you…',
offlineStart:'No internet connection. Open the app again when you are online.',loadMore:'Show older donations',offlineMode:'Offline. Donations you record are saved on this phone and sent when you are back online.',
homeTag:'Donation receipts and thank-you messages',homeWhat:'What you can do',feat1:'Record a donation and print a receipt',feat2:'Send the donor a thank-you on WhatsApp',feat3:'See totals and export to Excel',navHome:'Home',profile:'Profile',profileHint:'Sign in as:',adminEntry:'Admin',adminEntryHint:'Team, totals, exports and settings',collectorEntry:'Collector',collectorEntryHint:'Record donations and receipts',
adminSignIn:'Admin sign-in',collectorSignIn:'Collector sign-in',loginIdAdmin:'Login ID',back:'Back',installApp:'Install app',iosInstall:'On iPhone: tap Share, then “Add to Home Screen”.',
email:'Email address',emailNote:'A password is created automatically and emailed to this address. The representative chooses their own password at first sign-in.',loginHint:'Email or login ID',
tempPass:'Temporary password',mustTitle:'Choose your password',mustInfo:'Your admin gave you a temporary password. Choose a new one to continue.',
passEmailed:'Password emailed.',oneTime:'Email is not set up, so give this one-time password to the representative now. It will not be shown again.',resetConfirm:'Create a new password and email it? The current password stops working at once.',
rejected:'need review',rejTitle:'Entries the server did not accept',rejHint:'These could not be saved, usually because a field was invalid. Re-enter them if they are real donations, or discard them.',discard:'Discard',
optOutNote:'This donor asked not to receive WhatsApp messages. Tick the box only if they have agreed again.',recordConsent:'Record consent'};
const UR = {repCol:'نمائندہ',signIn:'لاگ ان',loginId:'لاگ ان آئی ڈی',password:'پاس ورڈ',signOut:'باہر نکلیں',newDon:'نیا عطیہ',donations:'عطیات',dash:'ڈیش بورڈ',team:'ٹیم',donors:'ڈونرز',msg:'پیغام',more:'مزید',
donorName:'ڈونر کا نام',phone:'موبائل نمبر',city:'شہر / علاقہ',cityHint:'مثلاً علی گڑھ، دہلی',amount:'رقم (₹)',type:'قسم',mode:'ادائیگی کا طریقہ',
saveMake:'محفوظ کریں اور رسید بنائیں',optIn:'ڈونر واٹس ایپ پیغامات لینے پر راضی ہے',receipt:'رسید',sendWA:'واٹس ایپ پر شکریہ بھیجیں',copyText:'رسید کا متن کاپی کریں',openReceipt:'پرنٹ والی رسید کھولیں',close:'بند کریں',
today:'آج',month:'اس مہینے',year:'اس سال',all:'کل',total:'کل وصولی',count:'عطیات',byRep:'نمائندے کے لحاظ سے',byType:'قسم کے لحاظ سے',byMode:'ادائیگی کے لحاظ سے',
cash:'نقد حوالگی',searchPh:'نام، فون، رسید تلاش کریں…',none:'ابھی کچھ نہیں۔',cancel:'یہ اندراج منسوخ کریں',reason:'منسوخی کی وجہ',confirm:'تصدیق',settings:'سیٹنگز',language:'English',
newRep:'نمائندہ شامل کریں',name:'پورا نام',centre:'سینٹر / برانچ',setPass:'پاس ورڈ (کم از کم 6 حرف)',create:'بنائیں',disable:'بند کریں',enable:'چالو کریں',reset:'پاس ورڈ ری سیٹ',handover:'نقد حوالگی درج کریں',
collected:'نقد وصول',handed:'دفتر کو دیا',pending:'باقی',zakatTotal:'زکوٰۃ وصول',loading:'لوڈ ہو رہا ہے…',setupTitle:'ایڈمن اکاؤنٹ بنائیں',setupInfo:'آپ پہلے شخص ہیں، اس لیے یہ اکاؤنٹ ایڈمن ہوگا۔',
msgTitle:'تمام ڈونرز کو پیغام',msgInfo:'ایک بار لکھیں، پھر ہر ڈونر کے آگے بھیجیں دبائیں۔',msgText:'پیغام ({name} کی جگہ ڈونر کا نام آئے گا)',onlyOptIn:'صرف رضامند ڈونرز',allCities:'تمام شہر',allTypes:'تمام اقسام',
send:'بھیجیں',sent:'بھیج دیا',copyNums:'سب نمبر کاپی کریں',orgName:'تنظیم کا نام',regLine:'رجسٹریشن / 80G لائن',address:'پتہ (رسید پر)',cc:'کنٹری کوڈ',tpl:'واٹس ایپ شکریہ کا متن',save:'محفوظ کریں',
saved:'محفوظ ہو گیا',cancelled:'منسوخ',by:'وصول کنندہ',received:'وصول از',date:'تاریخ',noReceipt:'رسید نمبر',filterAll:'سب',pass2:'نیا پاس ورڈ',mine:'میری وصولی',
cashNote:'نقد وصول سے مراد نقد میں ملی رقم ہے۔ نمائندہ جب بھی دفتر کو نقد دے، درج کریں۔',exportT:'ایکسل میں ڈاؤن لوڈ',myPass:'میرا پاس ورڈ بدلیں',oldPass:'موجودہ پاس ورڈ',
autoSend:'سب کو خودکار بھیجیں',autoNote:'آپ کا منظور شدہ واٹس ایپ ٹیمپلیٹ استعمال ہوگا۔ صرف رضامند ڈونرز کو جائے گا۔',offline:'اس فون میں محفوظ ہو گیا۔ انٹرنیٹ آتے ہی اپ لوڈ ہوگا۔',pendingUp:'اپ لوڈ کے منتظر',
waAuto:'شکریہ خودکار بھیج دیا گیا',waFail:'خودکار واٹس ایپ ناکام',resend:'دوبارہ کوشش',waQueued:'شکریہ بھیجا جا رہا ہے…',loadMore:'پرانے عطیات دکھائیں'};
const TYPE_UR = {Zakat:'زکوٰۃ',Sadaqah:'صدقہ',Nafl:'نفل',Fitrah:'فطرہ',Fidya:'فدیہ',General:'عام عطیہ'};
let lang = 'en'; try { lang = localStorage.getItem('lang') || 'en'; } catch (e) {}
const t = k => (lang === 'ur' && UR[k]) || EN[k] || k;
const tl = x => (lang === 'ur' && TYPE_UR[x]) || x;

/* ================= helpers ================= */
const $ = s => document.querySelector(s);
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(2)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  return e;
}
const fmt = n => '₹' + new Intl.NumberFormat('en-IN').format(Math.round(n || 0));
const fdate = ts => new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
function words(n) {
  n = Math.floor(n); if (!n) return 'Zero';
  const o = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tn = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? o[x] : tn[Math.floor(x / 10)] + (x % 10 ? ' ' + o[x % 10] : '');
  const three = x => (x > 99 ? o[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  let r = ''; const cr = Math.floor(n / 1e7); n %= 1e7; const la = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) r += three(cr) + ' Crore '; if (la) r += two(la) + ' Lakh '; if (th) r += two(th) + ' Thousand '; if (n) r += three(n);
  return r.trim();
}
function toast(m) { const e = h('div', { class: 'toast' }, m); document.body.append(e); setTimeout(() => e.remove(), 2400); }
async function copy(text) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (e) { toast('Select and copy manually'); } }
const waLink = (phone, text) => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
function debounce(fn, ms) { let x; return (...a) => { clearTimeout(x); x = setTimeout(() => fn(...a), ms); }; }

/* ================= API ================= */
class NetErr extends Error { constructor(m) { super(m); this.network = true; } }
async function api(method, url, body) {
  let r;
  try { r = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app' }, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' }); }
  catch (e) { throw new NetErr('No internet connection'); }
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && S.me) { S.me = null; forgetState(); boot(); throw Object.assign(new Error('Please sign in'), { status: 401 }); }
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong'), { status: r.status });
  return data;
}

/* ================= offline queue ================= */
// Per-representative queue (see public/queue.js). Storage failures are ignored, as before.
const Q = DonationQueue.createQueue({
  getItem: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  setItem: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} },
  removeItem: k => { try { localStorage.removeItem(k); } catch (e) {} }
});
let flushing = false;
async function flushQueue() {
  if (flushing || !S.me || S.me.mustChange) return; flushing = true;
  let res;
  try { res = await Q.flush(S.me.id, p => api('POST', '/api/donations', p)); }
  finally { flushing = false; }
  if (res.uploaded) toast(res.uploaded + ' uploaded ✔');
  if (res.rejected.length) toast(res.rejected.length + ' ' + t('rejected') + ' · ' + res.rejected[0]);
  render();
}
window.addEventListener('online', flushQueue);

/* ================= state ================= */
const S = { me: null, settings: {}, needsSetup: false, whatsappApi: false, types: [], modes: [], view: 'new', range: 'month' };
let draft = {}, q = '', qType = '', bf = { city: '', type: '', optIn: true, msg: '' }, sent = new Set();

// Last known sign-in and settings, so a collector with no signal still gets the app and can record donations.
// Cleared on sign-out and when the session ends.
const SKEY = 'app-state';
const saveState = st => { try { localStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) {} };
const loadState = () => { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } };
const forgetState = () => { try { localStorage.removeItem(SKEY); } catch (e) {} };

// The session cookie can only be ended by the server. If sign-out happens with no signal, remember it and finish
// before anything else next time, so reopening the app never signs that person back in.
const LKEY = 'logout-pending';
async function finishSignOut() {
  let due = null; try { due = localStorage.getItem(LKEY); } catch (e) {}
  if (!due) return;
  await api('POST', '/api/logout'); try { localStorage.removeItem(LKEY); } catch (e) {}
}
async function signOut() {
  try { localStorage.setItem(LKEY, '1'); } catch (e) {}
  forgetState();
  await api('POST', '/api/logout').then(() => { try { localStorage.removeItem(LKEY); } catch (e) {} }).catch(() => {});
  S.me = null; entry = null; guestTab = 'home';
}

async function boot() {
  try {
    await finishSignOut();
    const st = await api('GET', '/api/state');
    Object.assign(S, { me: st.me, settings: st.settings, needsSetup: st.needsSetup, whatsappApi: st.whatsappApi, types: st.types, modes: st.modes });
    if (S.me) saveState({ me: S.me, settings: S.settings, whatsappApi: S.whatsappApi, types: S.types, modes: S.modes }); else forgetState();
  } catch (e) {
    const cached = e instanceof NetErr ? loadState() : null;
    if (!cached || !cached.me) { $('#app').replaceChildren(h('div', { class: 'login' }, h('div', { class: 'err' }, e.message), h('p', { class: 'center mut' }, t('offlineStart')), h('button', { class: 'btn', onclick: boot }, 'Retry'))); return; }
    Object.assign(S, { ...cached, needsSetup: false });
    toast(t('offlineMode'));
  }
  if (S.me) Q.adoptLegacy(S.me.id);
  render(); if (S.me) flushQueue();
}
const isAdmin = () => S.me && S.me.role === 'admin';
function setLang() { lang = lang === 'ur' ? 'en' : 'ur'; try { localStorage.setItem('lang', lang); } catch (e) {} render(); }

/* ================= shell ================= */
function render() {
  document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'; document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
  const app = $('#app'); app.replaceChildren();
  if (S.needsSetup) return app.append(setupView());
  if (!S.me) return app.append(...guestView());
  if (S.me.mustChange) return app.append(mustChangeView());
  const nav = navItems(); if (!nav.some(n => n[0] === S.view)) S.view = 'new';
  const main = h('main', {});
  const pend = Q.count(S.me.id), rej = Q.rejected(S.me.id).length;
  app.append(
    h('header', { class: 'top' }, h('div', { class: 't' }, h('b', {}, S.settings.orgName), h('small', {}, S.me.name + ' · ' + S.me.centre + (isAdmin() ? ' · Admin' : ''),
      pend ? h('span', { class: 'pill' }, pend + ' ' + t('pendingUp')) : null,
      rej ? h('span', { class: 'pill warn', onclick: showRejected }, rej + ' ' + t('rejected')) : null)),
      h('button', { onclick: setLang }, t('language')), h('button', { onclick: async () => { await signOut(); draft = {}; render(); } }, t('signOut'))),
    main,
    h('nav', { class: 'bar' }, nav.map(([k, ic, lab]) => h('button', { class: S.view === k ? 'on' : '', onclick: () => { S.view = k; q = ''; qType = ''; render(); window.scrollTo(0, 0); } }, h('span', { class: 'i' }, ic), lab))));
  main.append(h('p', { class: 'mut center' }, t('loading')));
  const v = ({ new: newView, list: listView, dash: dashView, team: teamView, donors: donorsView, msg: msgView, set: setView })[S.view];
  Promise.resolve(v()).then(node => { main.replaceChildren(node); }).catch(e => { main.replaceChildren(h('div', { class: 'err' }, e.message)); });
}
function navItems() { return isAdmin() ? [['new', '➕', t('newDon')], ['list', '🧾', t('donations')], ['dash', '📊', t('dash')], ['team', '👥', t('team')], ['donors', '🤝', t('donors')], ['msg', '💬', t('msg')], ['set', '⚙️', t('more')]] : [['new', '➕', t('newDon')], ['list', '🧾', t('donations')], ['dash', '📊', t('mine')]]; }

/* ================= login / setup ================= */
// Home screen (PWA start page): the user picks Admin or Collector, then signs in.
let entry = null;            // 'admin' | 'rep' once a home-screen choice is made; null = home screen
let installPrompt = null;    // the browser's "install app" offer, when it makes one
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (!S.me) render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; if (!S.me) render(); });

// Signed-out app: a mobile-style shell with a bottom tab bar. Home explains the app; Profile offers Admin and Collector sign-in.
let guestTab = 'home';       // 'home' | 'profile'
function guestView() {
  const install = installPrompt && h('button', { class: 'btn alt', onclick: () => { installPrompt.prompt(); installPrompt = null; render(); } }, '📲 ' + t('installApp'));
  const iosHint = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone && h('p', { class: 'note' }, t('iosInstall'));
  const homeTab = () => h('div', {}, h('div', { class: 'card center' }, h('div', { class: 'logo' }, '🤲'), h('h2', { style: 'margin:4px 0' }, S.settings.orgName || 'Donation Manager'), h('p', { class: 'mut', style: 'margin:0' }, t('homeTag'))),
    h('h3', {}, t('homeWhat')),
    h('div', { class: 'card' }, h('div', { class: 'item', style: 'cursor:default' }, h('span', { class: 'ri' }, '🧾'), h('div', { class: 'm' }, h('b', {}, t('feat1')))),
      h('div', { class: 'item', style: 'cursor:default' }, h('span', { class: 'ri' }, '💬'), h('div', { class: 'm' }, h('b', {}, t('feat2')))),
      h('div', { class: 'item', style: 'cursor:default' }, h('span', { class: 'ri' }, '📊'), h('div', { class: 'm' }, h('b', {}, t('feat3'))))),
    install, iosHint);
  const profileTab = () => entry ? loginView() : h('div', {}, h('h2', {}, t('profile')), h('p', { class: 'mut' }, t('profileHint')),
    h('button', { class: 'role-card', onclick: () => { entry = 'admin'; render(); } }, h('span', { class: 'ri' }, '🛡️'), h('span', {}, h('b', {}, t('adminEntry')), h('small', {}, t('adminEntryHint')))),
    h('button', { class: 'role-card', onclick: () => { entry = 'rep'; render(); } }, h('span', { class: 'ri' }, '🧾'), h('span', {}, h('b', {}, t('collectorEntry')), h('small', {}, t('collectorEntryHint')))));
  const tabs = [['home', '🏠', t('navHome')], ['profile', '👤', t('profile')]];
  return [
    h('header', { class: 'top' }, h('div', { class: 't' }, h('b', {}, S.settings.orgName || 'Donation Manager')), h('button', { onclick: setLang }, t('language'))),
    h('main', {}, guestTab === 'profile' ? profileTab() : homeTab()),
    h('nav', { class: 'bar' }, tabs.map(([k, ic, lab]) => h('button', { class: guestTab === k ? 'on' : '', onclick: () => { guestTab = k; entry = null; render(); window.scrollTo(0, 0); } }, h('span', { class: 'i' }, ic), lab)))
  ];
}
function loginView() {
  const admin = entry === 'admin';
  const id = h('input', { autocomplete: 'username', autocapitalize: 'none', type: admin ? 'text' : 'email', placeholder: admin ? t('loginIdAdmin') : t('email') }), pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: t('password') }), msg = h('div');
  const go = async () => { msg.replaceChildren(); try { await finishSignOut(); await api('POST', '/api/login', { loginId: id.value, password: pw.value, role: entry }); await boot(); } catch (e) { msg.append(h('div', { class: 'err' }, e.message)); } };
  pw.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  return h('div', { class: 'login' }, h('button', { class: 'btn sm ghost', onclick: () => { entry = null; render(); } }, '← ' + t('back')), h('div', { class: 'logo' }, '🤲'),
    h('h2', { class: 'center' }, admin ? t('adminSignIn') : t('collectorSignIn')),
    h('div', { class: 'card' }, h('label', {}, admin ? t('loginIdAdmin') : t('email')), id, h('label', {}, t('password')), pw, msg, h('button', { class: 'btn', onclick: go }, t('signIn'))),
    h('div', { class: 'center' }, h('button', { class: 'btn sm ghost', onclick: setLang }, t('language'))));
}
function setupView() {
  const n = h('input', { placeholder: t('name') }), id = h('input', { autocapitalize: 'none', placeholder: 'admin' }), pw = h('input', { type: 'password', placeholder: 'Password (min 8 characters)' }), msg = h('div');
  return h('div', { class: 'login' }, h('div', { class: 'logo' }, '🤲'), h('h2', { class: 'center' }, t('setupTitle')), h('p', { class: 'center mut' }, t('setupInfo')),
    h('div', { class: 'card' }, h('label', {}, t('name')), n, h('label', {}, t('loginId')), id, h('label', {}, t('password')), pw, msg,
      h('button', { class: 'btn', onclick: async () => { msg.replaceChildren(); try { await api('POST', '/api/setup', { name: n.value, loginId: id.value, password: pw.value }); await boot(); } catch (e) { msg.append(h('div', { class: 'err' }, e.message)); } } }, t('create'))));
}

/* ================= modal ================= */
function modal(content) { $('#modal').replaceChildren(h('div', { class: 'overlay', onclick: e => { if (e.target.classList.contains('overlay')) closeModal(); } }, h('div', { class: 'sheet' }, content))); }
function closeModal() { $('#modal').replaceChildren(); }

// Entries the server refused. Nothing is deleted until the representative discards it.
function showRejected() {
  const rows = Q.rejected(S.me.id).map((r, i) => h('div', { class: 'item', style: 'cursor:default;flex-wrap:wrap' },
    h('div', { class: 'm' }, h('b', {}, r.payload.name), h('small', {}, fmt(r.payload.amount) + ' · ' + r.payload.type + ' · ' + r.error)),
    h('button', { class: 'btn sm red', onclick: () => { Q.discardRejected(S.me.id, i); closeModal(); render(); if (Q.rejected(S.me.id).length) showRejected(); } }, t('discard'))));
  modal([h('h2', {}, t('rejTitle')), h('p', { class: 'mut' }, t('rejHint')), ...rows, h('button', { class: 'btn ghost', onclick: closeModal }, t('close'))]);
}

/* ================= new donation ================= */
function chips(label, opts, key, labelFn) {
  const wrap = h('div', { class: 'chips' });
  const draw = () => wrap.replaceChildren(...opts.map(o => h('button', { type: 'button', class: 'chip' + (draft[key] === o ? ' on' : ''), onclick: () => { draft[key] = o; draw(); } }, labelFn ? labelFn(o) : o)));
  draw(); return [h('label', {}, label), wrap];
}
async function newView() {
  draft = { type: 'Zakat', mode: 'Cash', optIn: true, ...draft };
  const cities = await api('GET', '/api/cities').catch(() => []);
  const inp = (k, ph, extra) => h('input', { value: draft[k] || '', placeholder: ph || '', oninput: e => { draft[k] = e.target.value; }, ...extra });
  const nameI = inp('name', '', { autocomplete: 'off' }), cityI = inp('city', t('cityHint'), { list: 'cities' });
  const phoneI = inp('phone', '', { type: 'tel', inputmode: 'tel', autocomplete: 'off', onblur: async e => {
    if (e.target.value.replace(/\D/g, '').length < 10) return;
    const d = await api('GET', '/api/donors/lookup?phone=' + encodeURIComponent(e.target.value)).catch(() => null);
    if (d) { draft.name = d.name; draft.city = d.city; draft.optIn = d.optIn; nameI.value = d.name; cityI.value = d.city; optBox.checked = d.optIn; optNote.textContent = d.optIn ? '' : t('optOutNote'); }
  } });
  const amtI = inp('amount', '', { type: 'number', inputmode: 'numeric', min: '1' });
  const optBox = h('input', { type: 'checkbox', style: 'width:24px;min-height:24px', checked: draft.optIn, onchange: e => { draft.optIn = e.target.checked; } });
  const optNote = h('p', { class: 'note', style: 'margin:6px 0 0' }, draft.optIn === false ? t('optOutNote') : '');
  const msg = h('div'), btn = h('button', { class: 'btn', onclick: submit }, '✔ ' + t('saveMake'));
  async function submit() {
    msg.replaceChildren();
    if (!(draft.name || '').trim() || (draft.phone || '').replace(/\D/g, '').length < 10 || !(+draft.amount > 0) || !(draft.city || '').trim()) { msg.append(h('div', { class: 'err' }, 'Please fill name, a valid 10-digit mobile, city and amount.')); return; }
    btn.disabled = true;
    const payload = { name: draft.name, phone: draft.phone, city: draft.city, amount: +draft.amount, type: draft.type, mode: draft.mode, optIn: draft.optIn, notes: draft.notes || '', clientRef: crypto.randomUUID() };
    try {
      const r = await api('POST', '/api/donations', payload);
      draft = {}; render(); showReceipt(r.donation, true);
    } catch (e) {
      btn.disabled = false;
      if (e instanceof NetErr) { Q.add(S.me.id, payload); draft = {}; render(); toast(t('offline')); }
      else msg.append(h('div', { class: 'err' }, e.message));
    }
  }
  return h('div', {}, h('h2', {}, t('newDon')), h('div', { class: 'card' }, h('datalist', { id: 'cities' }, cities.map(c => h('option', { value: c }))),
    h('label', {}, t('phone')), phoneI, h('label', {}, t('donorName')), nameI, h('label', {}, t('city')), cityI, h('label', {}, t('amount')), amtI,
    chips(t('type'), S.types, 'type', tl), chips(t('mode'), S.modes, 'mode'),
    h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:400;margin-top:16px' }, optBox, t('optIn')), optNote,
    msg, btn));
}

/* ================= receipt ================= */
const kv = (a, b) => h('div', { class: 'kv' }, h('span', {}, a), h('span', {}, b));
const receiptText = d => [S.settings.orgName, 'Receipt No: ' + d.receiptNo, 'Date: ' + fdate(d.createdAt), 'Received from: ' + d.name, 'Amount: ' + fmt(d.amount) + ' (' + words(d.amount) + ' rupees only)', 'Type: ' + d.type, 'Mode: ' + d.mode, 'Collected by: ' + d.repName + ' (' + d.centre + ')', d.link].join('\n');
function showReceipt(d, fresh) {
  const s = S.settings;
  const card = h('div', { class: 'receipt' }, h('h3', {}, s.orgName), s.regLine && h('p', { class: 'center sm mut', style: 'margin:0' }, s.regLine), s.address && h('p', { class: 'center sm mut', style: 'margin:0 0 6px' }, s.address),
    d.status === 'cancelled' && h('div', { class: 'err center' }, t('cancelled') + (d.cancelReason ? ': ' + d.cancelReason : '')),
    kv(t('noReceipt'), d.receiptNo), kv(t('date'), fdate(d.createdAt)), kv(t('received'), d.name), kv(t('phone'), '+' + d.phone), kv(t('city'), d.city), kv(t('type'), tl(d.type)), kv(t('mode'), d.mode), kv(t('by'), d.repName + ' (' + d.centre + ')'),
    h('div', { class: 'big' }, fmt(d.amount)), h('p', { class: 'center sm mut', style: 'margin:2px 0 0' }, 'Rupees ' + words(d.amount) + ' only'));
  const waBox = h('div');
  const drawWa = x => {
    waBox.replaceChildren();
    const resend = h('button', { class: 'btn alt', onclick: async () => { try { await api('POST', '/api/donations/' + x.id + '/resend'); x.waStatus = 'sent'; drawWa(x); } catch (e) { toast(e.message); } } }, t('resend'));
    if (!S.whatsappApi || x.waStatus === 'none') return;
    if (x.waStatus === 'sending') waBox.append(h('div', { class: 'ok' }, '⏳ ' + t('waQueued')));
    else if (x.waStatus === 'sent') waBox.append(h('div', { class: 'ok' }, '✔ ' + t('waAuto')));
    else if (x.waStatus === 'delivered') waBox.append(h('div', { class: 'ok' }, '✔✔ ' + t('waDelivered')));
    else if (x.waStatus === 'read') waBox.append(h('div', { class: 'ok' }, '✔✔ ' + t('waRead')));
    else if (x.waStatus === 'failed') waBox.append(h('div', { class: 'err' }, t('waFail') + (x.waError ? ': ' + x.waError : '')), resend);
  };
  drawWa(d);
  modal([fresh && h('div', { class: 'ok' }, '✔ ' + t('saved') + ' · ' + d.receiptNo), h('h2', { style: 'margin-top:12px' }, t('receipt')), card, waBox,
    d.status !== 'cancelled' && h('a', { class: 'btn', href: waLink(d.phone, d.message), target: '_blank', rel: 'noopener' }, '💬 ' + t('sendWA')),
    h('a', { class: 'btn alt', href: d.link, target: '_blank', rel: 'noopener' }, t('openReceipt')),
    h('button', { class: 'btn alt', onclick: () => copy(receiptText(d)) }, t('copyText')),
    isAdmin() && d.status !== 'cancelled' && h('button', { class: 'btn red', onclick: () => cancelDlg(d) }, t('cancel')),
    h('button', { class: 'btn ghost', onclick: closeModal }, t('close'))]);
}
function cancelDlg(d) {
  const r = h('input', { placeholder: t('reason') });
  modal([h('h2', {}, t('cancel')), h('p', {}, d.receiptNo + ' · ' + d.name + ' · ' + fmt(d.amount)), h('label', {}, t('reason')), r,
    h('button', { class: 'btn red', onclick: async () => { if (!r.value.trim()) { r.focus(); return; } try { await api('POST', '/api/donations/' + d.id + '/cancel', { reason: r.value }); closeModal(); toast(t('saved')); render(); } catch (e) { toast(e.message); } } }, t('confirm')),
    h('button', { class: 'btn ghost', onclick: closeModal }, t('close'))]);
}

/* ================= list ================= */
async function listView() {
  const box = h('div', { class: 'card' });
  const PAGE = 100; let run = 0;   // run: ignore answers to an older search
  const page = last => api('GET', '/api/donations?limit=' + PAGE + '&q=' + encodeURIComponent(q) + (qType ? '&type=' + qType : '') + (last ? '&before=' + last.createdAt + '_' + last.id : ''));
  const row = d => h('div', { class: 'item', onclick: () => showReceipt(d) }, h('div', { class: 'm' }, h('b', {}, d.name), h('small', {}, d.receiptNo + ' · ' + fdate(d.createdAt) + ' · ' + d.city)),
      h('div', { class: 'a' }, fmt(d.amount), h('div', {}, h('span', { class: 'tag' + (d.status === 'cancelled' ? ' x' : '') }, d.status === 'cancelled' ? t('cancelled') : tl(d.type)))));
  const more = rows => rows.length === PAGE && h('button', { class: 'btn alt', onclick: async e => {
    const b = e.currentTarget, mine = run; b.disabled = true;
    try { const next = await page(rows[rows.length - 1]); if (mine === run) b.replaceWith(...[...next.map(row), more(next)].filter(Boolean)); }
    catch (err) { b.disabled = false; toast(err.message); }
  } }, t('loadMore'));
  const load = async () => {
    const mine = ++run;
    try { const rows = await page(); if (mine === run) box.replaceChildren(...(rows.length ? [...rows.map(row), more(rows)].filter(Boolean) : [h('p', { class: 'mut center' }, t('none'))])); }
    catch (e) { if (mine === run) box.replaceChildren(h('div', { class: 'err' }, e.message)); }
  };
  const search = h('input', { placeholder: t('searchPh'), value: q, oninput: debounce(e => { q = e.target.value; load(); }, 300) });
  const tc = h('div', { class: 'chips', style: 'margin-top:10px' }); const drawT = () => tc.replaceChildren(...[''].concat(S.types).map(x => h('button', { class: 'chip' + (qType === x ? ' on' : ''), onclick: () => { qType = x; drawT(); load(); } }, x ? tl(x) : t('filterAll')))); drawT();
  load(); return h('div', {}, h('h2', {}, t('donations')), h('div', { class: 'card' }, search, tc), box);
}

/* ================= dashboard ================= */
function bars(entries, total, fn) { return entries.length ? entries.map(([k, v]) => h('div', { class: 'bar-row' }, h('div', { class: 'l' }, h('span', {}, fn ? fn(k) : k), h('b', {}, fmt(v))), h('div', { class: 'tr' }, h('i', { style: 'width:' + (total ? Math.max(2, v / total * 100) : 0) + '%' })))) : h('p', { class: 'mut' }, t('none')); }
async function dashView() {
  const st = await api('GET', '/api/stats?range=' + S.range);
  const stat = (a, b) => h('div', { class: 'stat' }, h('small', {}, a), h('b', {}, b));
  const cashTbl = h('div', { class: 'scroll' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, t('repCol')), h('th', { class: 'n' }, t('collected')), h('th', { class: 'n' }, t('handed')), h('th', { class: 'n' }, t('pending')))),
    h('tbody', {}, st.cashTable.map(r => h('tr', {}, h('td', {}, r.name), h('td', { class: 'n' }, fmt(r.collected)), h('td', { class: 'n' }, fmt(r.handed)), h('td', { class: 'n' }, h('b', { style: r.pending > 0 ? 'color:var(--gold)' : '' }, fmt(r.pending))))))), h('p', { class: 'sm mut' }, t('cashNote')));
  return h('div', {}, h('h2', {}, isAdmin() ? t('dash') : t('mine')), h('div', { class: 'chips', style: 'margin-bottom:12px' }, ['today', 'month', 'year', 'all'].map(r => h('button', { class: 'chip' + (S.range === r ? ' on' : ''), onclick: () => { S.range = r; render(); } }, t(r)))),
    h('div', { class: 'stats' }, stat(t('total'), fmt(st.total)), stat(t('count'), st.count), stat(t('zakatTotal'), fmt(st.zakat)), stat(t('collected'), fmt(st.cash))),
    isAdmin() && h('div', { class: 'card' }, h('h3', {}, t('byRep')), bars(st.byRep, st.total)),
    h('div', { class: 'card' }, h('h3', {}, t('byType')), bars(st.byType, st.total, tl)),
    h('div', { class: 'card' }, h('h3', {}, t('byMode')), bars(st.byMode, st.total)), h('div', { class: 'card' }, h('h3', {}, t('cash')), cashTbl));
}

/* ================= team ================= */
async function teamView() {
  const users = await api('GET', '/api/users'), stats = await api('GET', '/api/stats?range=all'); const cash = Object.fromEntries(stats.cashTable.map(c => [c.id, c]));
  const n = h('input', { placeholder: t('name') }), c = h('input', { placeholder: t('centre') }), id = h('input', { type: 'email', autocapitalize: 'none', autocomplete: 'off', placeholder: t('email') }), msg = h('div');
  const add = async () => { msg.replaceChildren(); try { const r = await api('POST', '/api/users', { name: n.value, centre: c.value, email: id.value }); showCredentials(n.value, r); render(); } catch (e) { msg.append(h('div', { class: 'err' }, e.message)); } };
  return h('div', {}, h('h2', {}, t('team')), h('div', { class: 'card' }, h('h3', {}, t('newRep')), h('label', {}, t('name')), n, h('label', {}, t('centre')), c, h('label', {}, t('email')), id, h('p', { class: 'note' }, t('emailNote')), msg, h('button', { class: 'btn', onclick: add }, t('create'))),
    h('div', { class: 'card' }, users.map(u => h('div', { class: 'item', style: 'cursor:default;flex-wrap:wrap' }, h('div', { class: 'm' }, h('b', {}, u.name + (u.role === 'admin' ? ' (Admin)' : '') + (u.active ? '' : ' — disabled')), h('small', {}, u.loginId + ' · ' + u.centre + ' · ' + u.code + ' · ' + t('pending') + ' ' + fmt((cash[u.id] || {}).pending))),
      h('div', { class: 'chips' }, h('button', { class: 'btn sm alt', title: t('handover'), onclick: () => handDlg(u) }, '💵'), h('button', { class: 'btn sm ghost', title: t('reset'), onclick: () => resetDlg(u) }, '🔑'),
        u.id !== S.me.id && h('button', { class: 'btn sm ' + (u.active ? 'red' : 'alt'), onclick: async () => { await api('PATCH', '/api/users/' + u.id, { active: !u.active }); render(); } }, u.active ? t('disable') : t('enable')))))));
}
function handDlg(u) {
  const a = h('input', { type: 'number', inputmode: 'numeric', placeholder: t('amount') }), nt = h('input', { placeholder: 'Note (optional)' });
  modal([h('h2', {}, t('handover')), h('p', {}, u.name), h('label', {}, t('amount')), a, h('label', {}, 'Note'), nt,
    h('button', { class: 'btn', onclick: async () => { try { await api('POST', '/api/handovers', { userId: u.id, amount: +a.value, note: nt.value }); closeModal(); toast(t('saved')); render(); } catch (e) { toast(e.message); } } }, t('save')), h('button', { class: 'btn ghost', onclick: closeModal }, t('close'))]);
}
async function resetDlg(u) {
  if (!confirm(t('resetConfirm') + ' (' + u.name + ')')) return;
  try { const r = await api('PATCH', '/api/users/' + u.id, { resetPassword: true }); showCredentials(u.name, r); render(); }
  catch (e) { toast(e.message); }
}
// After adding or resetting: say it was emailed, or (no email server) show the one-time password once.
function showCredentials(name, r) {
  if (r.emailed) { toast(name + ': ' + t('passEmailed')); return; }
  modal([h('h2', {}, t('tempPass')), h('p', {}, name), h('div', { class: 'big' }, r.tempPassword), h('p', { class: 'note' }, t('oneTime')),
    h('button', { class: 'btn alt', onclick: () => copy(r.tempPassword) }, t('copyText')), h('button', { class: 'btn ghost', onclick: closeModal }, t('close'))]);
}

// Shown to a representative who signed in with a temporary password.
function mustChangeView() {
  const op = h('input', { type: 'password', autocomplete: 'current-password', placeholder: t('tempPass') }), np = h('input', { type: 'password', autocomplete: 'new-password', placeholder: t('pass2') }), msg = h('div');
  const save = async () => { msg.replaceChildren(); try { await api('POST', '/api/password', { oldPassword: op.value, newPassword: np.value }); S.me = { ...S.me, mustChange: false }; toast(t('saved')); render(); } catch (e) { msg.append(h('div', { class: 'err' }, e.message)); } };
  return h('div', { class: 'login' }, h('div', { class: 'logo' }, '🤲'), h('h2', { class: 'center' }, t('mustTitle')), h('p', { class: 'center mut' }, t('mustInfo')),
    h('div', { class: 'card' }, h('label', {}, t('tempPass')), op, h('label', {}, t('pass2')), np, msg, h('button', { class: 'btn', onclick: save }, t('save')),
      h('button', { class: 'btn ghost', onclick: async () => { await signOut(); render(); } }, t('signOut'))));
}

/* ================= donors & message ================= */
async function donorsView() {
  const all = await api('GET', '/api/donors'); const box = h('div', { class: 'card' });
  const draw = () => { const s = q.toLowerCase(); const rows = all.filter(d => !s || (d.name + ' ' + d.phone + ' ' + d.city).toLowerCase().includes(s)).slice(0, 300);
    box.replaceChildren(...(rows.length ? rows.map(d => h('div', { class: 'item', style: 'cursor:default' }, h('div', { class: 'm' }, h('b', {}, d.name), h('small', {}, '+' + d.phone + ' · ' + d.city + (d.optIn ? '' : ' · no messages'))), h('div', { class: 'a' }, fmt(d.total), isAdmin() && !d.optIn && h('button', { class: 'btn sm alt', onclick: async () => { try { await api('POST', '/api/donors/' + d.phone + '/opt-in'); toast(t('saved')); render(); } catch (e) { toast(e.message); } } }, t('recordConsent'))))) : [h('p', { class: 'mut center' }, t('none'))])); };
  draw(); return h('div', {}, h('h2', {}, t('donors') + ' (' + all.length + ')'), h('div', { class: 'card' }, h('input', { placeholder: t('searchPh'), value: q, oninput: debounce(e => { q = e.target.value; draw(); }, 200) })), box);
}
async function msgView() {
  const [all, st] = await Promise.all([api('GET', '/api/donors'), api('GET', '/api/settings')]);
  if (!bf.msg) bf.msg = 'Assalamu alaikum {name}, ';
  const cities = [...new Set(all.map(d => d.city))].sort();
  const listBox = h('div', { class: 'card' });
  const filtered = () => all.filter(d => (!bf.city || d.city === bf.city) && (!bf.optIn || d.optIn));
  const draw = () => { const list = filtered(); listBox.replaceChildren(h('h3', {}, list.length + ' donors'), h('button', { class: 'btn sm alt', onclick: () => copy(list.map(d => '+' + d.phone).join('\n')) }, t('copyNums')),
    ...list.slice(0, 300).map(d => h('div', { class: 'item', style: 'cursor:default' }, h('div', { class: 'm' }, h('b', {}, d.name), h('small', {}, '+' + d.phone + ' · ' + d.city)),
      h('a', { class: 'btn sm' + (sent.has(d.phone) ? ' alt' : ''), href: waLink(d.phone, bf.msg.replace(/\{name\}/g, d.name)), target: '_blank', rel: 'noopener', onclick: () => { sent.add(d.phone); setTimeout(draw, 300); } }, sent.has(d.phone) ? '✔ ' + t('sent') : t('send'))))); };
  draw();
  const ta = h('textarea', { rows: 5, value: bf.msg, oninput: e => { bf.msg = e.target.value; } });
  const sel = (opts, key, all0) => h('select', { onchange: e => { bf[key] = e.target.value; draw(); } }, h('option', { value: '' }, all0), opts.map(o => h('option', { value: o, selected: bf[key] === o }, o)));
  const auto = st.broadcastApi && h('div', { class: 'card' }, h('button', { class: 'btn', style: 'margin-top:0', onclick: async () => {
      if (!confirm('Send this message on WhatsApp to ' + filtered().length + ' donors now?')) return;
      try { const r = await api('POST', '/api/broadcast', { message: bf.msg.replace(/\{name\}/g, ''), city: bf.city, type: bf.type }); toast(r.queued + ' messages queued'); } catch (e) { toast(e.message); } } }, '🚀 ' + t('autoSend')), h('p', { class: 'note' }, t('autoNote')));
  return h('div', {}, h('h2', {}, t('msgTitle')), h('p', { class: 'mut' }, t('msgInfo')), h('div', { class: 'card' }, h('label', {}, t('msgText')), ta,
    h('div', { class: 'row2' }, h('div', {}, h('label', {}, t('city')), sel(cities, 'city', t('allCities'))), h('div', {}, h('label', {}, t('type')), sel(S.types, 'type', t('allTypes')))),
    h('label', { style: 'display:flex;gap:10px;align-items:center;font-weight:400' }, h('input', { type: 'checkbox', style: 'width:24px;min-height:24px', checked: bf.optIn, onchange: e => { bf.optIn = e.target.checked; draw(); } }), t('onlyOptIn'))), auto, listBox);
}

/* ================= settings ================= */
function waCard(st) {
  const ph = h('input', { type: 'tel', inputmode: 'tel', placeholder: t('waTestHint') }), msg = h('div');
  return h('div', { class: 'card' }, h('h3', {}, 'WhatsApp'),
    st.whatsappApi ? h('div', { class: 'ok', style: 'margin-top:0' }, '✔ Connected. Every new donation sends the receipt to the donor automatically.')
      : h('div', { class: 'err', style: 'margin-top:0' }, 'Not connected yet. The app uses tap-to-send. See README section 3 to turn on automatic sending.'),
    st.whatsappApi && [h('label', {}, t('waTest')), ph, msg, h('button', { class: 'btn alt', onclick: async () => { msg.replaceChildren(); try { await api('POST', '/api/whatsapp/test', { phone: ph.value }); msg.append(h('div', { class: 'ok' }, '✔ Sent. Check that phone.')); } catch (e) { msg.append(h('div', { class: 'err' }, e.message)); } } }, t('waTest'))],
    h('p', { class: 'note' }, t('waWebhook') + ': ' + (st.webhookReady ? 'ready. In Meta set the callback URL to ' + st.webhookUrl : 'set WHATSAPP_VERIFY_TOKEN and WHATSAPP_APP_SECRET to see Delivered / Read ticks here.')));
}
async function setView() {
  const st = await api('GET', '/api/settings'); const f = {};
  const fld = (k, lab, tag) => [h('label', {}, lab), f[k] = h(tag || 'input', { value: st[k] || '', rows: tag === 'textarea' ? 4 : null })];
  const op = h('input', { type: 'password', placeholder: t('oldPass') }), np = h('input', { type: 'password', placeholder: t('pass2') });
  const dl = (href, label) => h('a', { class: 'btn alt', href, download: '' }, '📄 ' + label);
  return h('div', {}, h('h2', {}, t('exportT')), h('div', { class: 'card' }, dl('/api/export/donations', 'Donations.xlsx'), dl('/api/export/donors', 'Donors.xlsx'), dl('/api/export/team', 'Representatives.xlsx')),
    h('h2', {}, t('settings')), h('div', { class: 'card' }, fld('orgName', t('orgName')), fld('regLine', t('regLine')), fld('address', t('address')), fld('cc', t('cc')), fld('tpl', t('tpl') + ' ({name} {amount} {type} {mode} {receipt} {org})', 'textarea'),
      h('button', { class: 'btn', onclick: async () => { try { await api('PUT', '/api/settings', { orgName: f.orgName.value, regLine: f.regLine.value, address: f.address.value, cc: f.cc.value, tpl: f.tpl.value }); S.settings = { ...S.settings, orgName: f.orgName.value || S.settings.orgName }; toast(t('saved')); } catch (e) { toast(e.message); } } }, t('save'))),
    waCard(st),
    h('div', { class: 'card' }, h('h3', {}, t('myPass')), op, h('div', { style: 'height:8px' }), np, h('button', { class: 'btn alt', onclick: async () => { try { await api('POST', '/api/password', { oldPassword: op.value, newPassword: np.value }); op.value = np.value = ''; toast(t('saved')); } catch (e) { toast(e.message); } } }, t('save'))));
}

/* ================= start ================= */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
boot();
})();
