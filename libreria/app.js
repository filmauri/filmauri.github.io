/* Libreria — web app per i libri di casa. Dati in un Google Sheet tramite Apps Script (apps-script/Code.gs). */
{
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fold = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const isPhone = () => innerWidth < 700;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const LS = {get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} }};
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const parseDay = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const fmtDay = (s, year) => { const d = parseDay(s); return d ? d.toLocaleDateString('it-IT', year ? {day: 'numeric', month: 'long', year: 'numeric'} : {day: 'numeric', month: 'short'}) : ''; };
const daysLate = l => { const d = parseDay(l.due); if (!d || l.returned) return 0; return Math.floor((parseDay(today()) - d) / 864e5); };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const ICON = {
  chev: '<svg class="chev" viewBox="0 0 9 14"><path d="m1.5 1.5 6 5.5-6 5.5"/></svg>',
  down: '<svg viewBox="0 0 12 8" fill="none" stroke="currentColor"><path d="M1 1.5 6 6.5l5-5"/></svg>',
  check: '<svg class="i check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  sort: '<svg class="i" viewBox="0 0 24 24"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/></svg>',
  search: '<svg class="i" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg>',
  cam: '<svg class="i" viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.4-2h4.6l1.4 2h1.8A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/></svg>',
  photo: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5"/></svg>',
  barcode: '<svg class="i" viewBox="0 0 24 24"><path d="M3.5 8V5.5a2 2 0 0 1 2-2H8M16 3.5h2.5a2 2 0 0 1 2 2V8M20.5 16v2.5a2 2 0 0 1-2 2H16M8 20.5H5.5a2 2 0 0 1-2-2V16M7.5 8v8M10 8v8M12 8v8M14.5 8v8M16.5 8v8"/></svg>',
  mic: '<svg class="i" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  clear: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="m8.5 8.5 7 7m0-7-7 7" stroke="var(--bg)" stroke-width="1.8" stroke-linecap="round"/></svg>',
  spin: '<svg class="act" viewBox="0 0 24 24" fill="currentColor">' + [...Array(8)].map((_, i) => `<rect x="11" y="2" width="2" height="6" rx="1" opacity="${(.15 + i * .12).toFixed(2)}" transform="rotate(${i * 45} 12 12)"/>`).join('') + '</svg>',
};
const CLOTH = [['#8e3b36', '#fbf1ea'], ['#2c4a6e', '#eef2f7'], ['#3d5c4a', '#eef4ef'], ['#d9a441', '#2a2112'], ['#2a6f77', '#eef7f7'], ['#ece6da', '#3a332b'], ['#3a3a3c', '#f2f2f7'], ['#c4643c', '#fff5ee'], ['#d8a7a0', '#3a2420'], ['#5e6f82', '#f3f5f8'], ['#6f5a86', '#f5f0fa'], ['#f2d17a', '#3a2f12'], ['#f5f3ee', '#8e3b36'], ['#a2455e', '#fbeef2']];
const AVC = [['#ffb340', '#ff8a00'], ['#6ac4ff', '#0a84ff'], ['#4cd97b', '#25a244'], ['#cf7cff', '#9a3fd1'], ['#ff7a95', '#e0405e'], ['#7d7bff', '#4b49d6'], ['#c3a37d', '#8a6d4d'], ['#5fd4d0', '#1d9d99']];

/* ---------- molla (risposta 0.42 s, smorzamento critico) ---------- */
function springEase(response) {
  const w = 2 * Math.PI / response, x = t => 1 - (1 + w * t) * Math.exp(-w * t);
  let T = .1; while (T < 3 && (1 + w * T) * Math.exp(-w * T) > .001) T += .01;
  const pts = Array.from({length: 41}, (_, i) => +x(T * i / 40).toFixed(4)); pts[40] = 1;
  return {easing: `linear(${pts.join(',')})`, duration: Math.round(T * 1000)};
}
const SPRING = window.CSS?.supports?.('animation-timing-function', 'linear(0, 1)') ? springEase(.42) : {easing: 'cubic-bezier(.2,.9,.25,1)', duration: 560};
document.documentElement.style.setProperty('--spring', SPRING.easing);
document.documentElement.style.setProperty('--spring-d', SPRING.duration + 'ms');
const EXIT = 'cubic-bezier(.32,.72,0,1)';

/* ---------- ISBN, cognomi, ordinamento ---------- */
const digits = s => String(s || '').toUpperCase().replace(/[^0-9X]/g, '');
function normIsbn(s) {
  const d = digits(s);
  if (d.length === 13 && /^97[89]\d{10}$/.test(d)) { let t = 0; for (let i = 0; i < 12; i++) t += +d[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +d[12] ? d : null; }
  if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) {
    let t = 0; for (let i = 0; i < 10; i++) t += (d[i] === 'X' ? 10 : +d[i]) * (10 - i); if (t % 11) return null;
    const c = '978' + d.slice(0, 9); let u = 0; for (let i = 0; i < 12; i++) u += +c[i] * (i % 2 ? 3 : 1); return c + (10 - u % 10) % 10;
  }
  return null;
}
const PART = /^(de|di|da|del|della|dei|degli|delle|dal|dalla|lo|la|le|van|von|der|du)$/i;
function surname(n) {
  n = String(n || '').split(/\s*[,;]\s*(?=[A-ZÀ-Ý])/)[0].trim(); if (!n) return '';
  const w = n.split(/\s+/); if (w.length < 2) return n;
  let i = w.length - 1;
  if (PART.test(w[i - 1])) { i--; if (w[i] === w[i].toLowerCase() && i > 1) i--; }
  return w.slice(i).join(' ');
}
const ART = /^(il|lo|la|i|gli|le|un|uno|una|the|a|an)\s+|^(l|un|dell|nell)['’]\s*/i;
const titleKey = t => fold(String(t || '').replace(ART, ''));
function prep(b) {
  b._a = fold(surname(b.author) || b.title); b._t = titleKey(b.title);
  b._hay = fold([b.title, b.subtitle, b.author, b.publisher, b.isbn, b.series, b.subjects, b.shelf, b.year].join(' '));
  return b;
}

/* ---------- parole dette → cifre ---------- */
const IT = [['quattordici', 14], ['diciassette', 17], ['diciannove', 19], ['cinquanta', 50], ['quaranta', 40], ['sessanta', 60], ['settanta', 70], ['novanta', 90], ['ottanta', 80], ['diciotto', 18], ['quindici', 15], ['tredici', 13], ['trenta', 30], ['dodici', 12], ['undici', 11], ['sedici', 16], ['venti', 20], ['dieci', 10], ['cinquant', 50], ['quarant', 40], ['sessant', 60], ['settant', 70], ['novant', 90], ['ottant', 80], ['trent', 30], ['vent', 20], ['quattro', 4], ['cinque', 5], ['cento', 100], ['mille', 1000], ['sette', 7], ['nove', 9], ['otto', 8], ['zero', 0], ['mila', 1000], ['cent', 100], ['uno', 1], ['una', 1], ['due', 2], ['tre', 3], ['sei', 6], ['un', 1]];
function itWord(w) {
  const parts = [];
  const go = i => { if (i === w.length) return true; for (const [m, v] of IT) if (w.startsWith(m, i)) { parts.push(v); if (go(i + m.length)) return true; parts.pop(); } return false; };
  if (!w || !go(0)) return null;
  let total = 0, cur = 0;
  for (const v of parts) { if (v === 100) cur = (cur || 1) * 100; else if (v === 1000) { total += (cur || 1) * 1000; cur = 0; } else cur += v; }
  return total + cur;
}
const EN = {zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9};
function spokenDigits(text) {
  let out = '';
  for (const t of fold(text).split(/[^a-z0-9]+|(?<=\d)(?=[a-z])|(?<=[a-z])(?=\d)/).filter(Boolean)) {
    if (/^\d+$/.test(t)) out += t;
    else if (t === 'x' || t === 'ics') out += 'X';
    else if (t in EN) out += EN[t];
    else if (t !== 'un' && t !== 'una') { const n = itWord(t); if (n != null) out += n; }
  }
  return out;
}

/* ---------- stato ---------- */
const S = {cfg: LS.get('lib.cfg', null), demo: false, me: LS.get('lib.me', ''), tab: LS.get('lib.tab', 'libreria'),
  books: [], loans: [], members: [], shelves: [], byId: new Map(), loanOf: new Map(),
  q: '', avail: 'all', shelfF: '', langF: '', sort: LS.get('lib.sort', 'author'), view: LS.get('lib.view', 'grid'),
  loanF: '', addShelf: LS.get('lib.addShelf', ''), loaded: false, offline: false, lastLoad: 0};

function setData(d) {
  S.books = (d.books || []).map(b => prep({...b, readBy: Array.isArray(b.readBy) ? b.readBy : String(b.readBy || '').split(/\s*,\s*/).filter(Boolean)}));
  S.loans = d.loans || []; S.members = d.members || []; S.shelves = d.shelves || [];
  derive();
}
function derive() {
  S.byId = new Map(S.books.map(b => [b.id, b]));
  S.loanOf = new Map(); for (const l of S.loans) if (!l.returned) S.loanOf.set(l.bookId, l);
}
function mergeBook(b) { if (!b) return; const nb = prep({...b, readBy: b.readBy || []}); const i = S.books.findIndex(x => x.id === b.id); if (i >= 0) S.books[i] = nb; else S.books.push(nb); derive(); }
function mergeLoan(l) { if (!l) return; const i = S.loans.findIndex(x => x.id === l.id); if (i >= 0) S.loans[i] = l; else S.loans.push(l); derive(); }
function saveCache() { if (!S.demo) LS.set('lib.cache', {books: S.books.map(({_a, _t, _hay, ...b}) => b), loans: S.loans, members: S.members, shelves: S.shelves}); }
function statusOf(b) {
  const l = S.loanOf.get(b.id);
  if (l) { const late = daysLate(l); return {k: 'loan', text: `Prestato a ${l.borrowedBy}`, short: `Prestato a ${l.borrowedBy}`, late, l}; }
  if (b.heldBy) return {k: 'held', text: b.heldBy === S.me ? 'Ce l\'hai tu' : `Ce l'ha ${b.heldBy}`, short: b.heldBy === S.me ? 'Ce l\'hai tu' : `Ce l'ha ${b.heldBy}`};
  return {k: 'shelf', text: b.shelf ? `In libreria · ${b.shelf}` : 'In libreria', short: ''};
}

/* ---------- server ---------- */
async function fetchJSON(url, opt, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, {...opt, signal: ctl.signal}); const j = await r.json(); if (j.error) throw new Error(j.error); return j; }
  catch (e) { if (e.name === 'AbortError') throw new Error('Il foglio non risponde: riprova tra poco'); throw e; }
  finally { clearTimeout(t); }
}
const api = {
  load: () => S.demo ? demo.load() : fetchJSON(`${S.cfg.u}?action=data&token=${encodeURIComponent(S.cfg.t)}`, {cache: 'no-store'}, 45000),
  lookup: isbn => S.demo ? demo.lookup(isbn) : fetchJSON(`${S.cfg.u}?action=lookup&isbn=${isbn}&token=${encodeURIComponent(S.cfg.t)}`, {cache: 'no-store'}, 30000).then(j => j.result),
  call: (action, payload) => S.demo ? demo.call(action, payload) : fetchJSON(S.cfg.u, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({action, token: S.cfg.t, ...payload})}, 60000),
};

/* copertine: le prova il browser, con un tempo massimo, così un sito lento non blocca niente */
function isbn10(i) { if (!/^978\d{10}$/.test(i || '')) return ''; const c = i.slice(3, 12); let s = 0; for (let k = 0; k < 9; k++) s += (10 - k) * +c[k]; const d = (11 - s % 11) % 11; return c + (d === 10 ? 'X' : d); }
function probe(url, ms = 8000) {
  return new Promise(res => {
    const im = new Image(), t = setTimeout(() => { im.src = ''; res(null); }, ms);
    im.referrerPolicy = 'no-referrer';
    im.onload = () => { clearTimeout(t); res({w: im.naturalWidth, h: im.naturalHeight}); };
    im.onerror = () => { clearTimeout(t); res(null); };
    im.src = url;
  });
}
const coverMemo = new Map();
function findCover(isbn) {
  if (!isbn || S.demo) return Promise.resolve('');
  if (coverMemo.has(isbn)) return coverMemo.get(isbn);
  const ten = isbn10(isbn), google = `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=1&fife=w600`;
  const urls = [`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`, ten && `https://images-na.ssl-images-amazon.com/images/P/${ten}.01.LZZZZZZZ.jpg`, google].filter(Boolean);
  const p = Promise.all(urls.map(u => probe(u))).then(rs => {
    for (let i = 0; i < urls.length; i++) {
      const r = rs[i];
      if (!r || r.w < 50 || r.h < 70) continue; // Amazon risponde con un'immagine 1×1 quando non ha la copertina
      if (urls[i] === google && r.h < r.w * 1.33) continue; // segnaposto "immagine non disponibile" di Google
      return urls[i];
    }
    return '';
  });
  coverMemo.set(isbn, p); return p;
}
async function fillCover(b) {
  if (!b || b.cover || !b.isbn || S.demo || S.offline) return;
  const url = await findCover(b.isbn); if (!url) return;
  try { const r = await api.call('updateBook', {id: b.id, patch: {cover: url}}); mergeBook(r.book); saveCache(); renderAll(); refreshDetail(); } catch {}
}
let filling = false;
async function fillMissingCovers() {
  if (filling || S.demo || S.offline) return; filling = true;
  const tried = new Set(LS.get('lib.coverTried', []));
  const todo = S.books.filter(b => b.isbn && !b.cover && !tried.has(b.isbn)).slice(0, 40);
  for (let i = 0; i < todo.length; i += 3) {
    await Promise.all(todo.slice(i, i + 3).map(b => { tried.add(b.isbn); return fillCover(b); }));
    LS.set('lib.coverTried', [...tried].slice(-800));
  }
  filling = false;
}
async function act(action, payload, okMsg) {
  try {
    const r = await api.call(action, payload);
    if (r.book) mergeBook(r.book);
    if (r.loan) mergeLoan(r.loan);
    if (r.members) S.members = r.members;
    if (r.shelves) S.shelves = r.shelves;
    if (action === 'deleteBook') { S.books = S.books.filter(b => b.id !== payload.id); derive(); }
    saveCache(); renderAll(); refreshDetail();
    if (okMsg) toast(okMsg);
    return r;
  } catch (e) {
    console.error(e);
    toast(navigator.onLine === false ? 'Sei offline: riprova quando torna la connessione' : (e.message || 'Operazione non riuscita'), 4200);
    if (/non risponde/.test(e.message || '')) refresh(true); // la modifica può essere arrivata lo stesso: rileggo il foglio
    throw e;
  }
}
async function refresh(quiet) {
  try { setData(await api.load()); S.loaded = true; S.offline = false; S.lastLoad = Date.now(); saveCache(); renderAll(); refreshDetail(); setTimeout(fillMissingCovers, 1500); }
  catch (e) { console.warn(e); S.offline = true; S.loaded = true; renderAll(); if (!quiet) toast(e.message && !/fetch/i.test(e.message) ? e.message : 'Non riesco a raggiungere il foglio', 4200); }
}

/* ---------- copertine ---------- */
function colorsOf(b) { const [c, t] = CLOTH[hash((b.id || '') + b.title) % CLOTH.length]; return {c, t}; }
const coverInner = b => `<span class="gc"><b>${esc(b.title)}</b><i>${esc(b.author)}</i></span>${/^https:\/\//.test(b.cover || '') ? `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}`;
function cvHTML(b) { const k = colorsOf(b); return `<span class="cv" style="--c:${k.c};--t:${k.t}">${coverInner(b)}</span>`; }
function cellHTML(b, cap) {
  const st = statusOf(b), caption = cap !== undefined ? cap : st.short;
  return `<button type="button" class="cell${D.open && D.open.id === b.id ? ' held' : ''}" data-id="${esc(b.id)}" aria-label="${esc(b.title + (b.author ? ', di ' + b.author : '') + (st.short ? ', ' + st.short : ''))}"><span class="cbox">${cvHTML(b)}</span><span class="ct">${esc(b.title)}</span><span class="ca">${esc(b.author || ' ')}</span>${caption ? `<span class="cs ${st.k}">${esc(caption)}</span>` : ''}</button>`;
}
function rowHTML(b, extra) {
  const st = statusOf(b);
  const badges = [b.shelf && !st.k.startsWith('l') ? `<span class="badge">${esc(b.shelf)}</span>` : '', b.series ? `<span class="badge series">${esc(b.series)}${b.seriesNo ? ' · ' + esc(b.seriesNo) : ''}</span>` : '',
    st.k === 'loan' ? `<span class="badge ${st.late > 0 ? 'late' : 'loan'}">${esc(st.short)}${st.late > 0 ? ' · in ritardo' : ''}</span>` : st.k === 'held' ? `<span class="badge held">${esc(st.short)}</span>` : '', b.copies > 1 ? `<span class="badge">${b.copies} copie</span>` : ''].join('');
  return `<button type="button" class="row brow${D.open && D.open.id === b.id ? ' held' : ''}" data-id="${esc(b.id)}"><span class="cbox">${cvHTML(b)}</span><span class="rt"><b>${esc(b.title)}</b><span>${esc(extra || b.author || 'Autore non indicato')}</span>${badges ? `<span class="badges">${badges}</span>` : ''}</span>${ICON.chev}</button>`;
}
const avatar = (name, size) => { const [a1, a2] = AVC[hash(name || '?') % AVC.length]; const ini = String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); return `<span class="av${name ? '' : ' none'}" style="--a1:${a1};--a2:${a2};--s:${size || 32}px" aria-hidden="true">${esc(name ? ini : '?')}</span>`; };

/* ---------- viste ---------- */
const TABS = {io: 'Io', libreria: 'Libreria', persone: 'Persone', prestiti: 'Prestiti'};
let largeObs;
function setTab(t) {
  if (!TABS[t]) t = 'libreria';
  S.tab = t; LS.set('lib.tab', t);
  $$('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  $('#barTitle').textContent = TABS[t];
  renderAll(); scrollTo(0, 0);
}
$$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.tab));
function renderAll() {
  $('#meBtn').innerHTML = avatar(S.me, 30); $('#meBtn').setAttribute('aria-label', S.me ? `Sei ${S.me}: cambia persona` : 'Chi sei?');
  ({io: renderIo, libreria: renderLib, persone: renderPersone, prestiti: renderPrestiti})[S.tab]();
  const v = $('.view.on .large');
  largeObs?.disconnect();
  if (v) { largeObs = new IntersectionObserver(([e]) => $('#bar').classList.toggle('scrolled', !e.isIntersecting), {rootMargin: `-${52 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0)}px 0px 0px 0px`}); largeObs.observe(v); }
  if (S.tab !== 'libreria') { $('#index').hidden = true; document.body.classList.remove('has-index'); }
}
const notice = () => S.demo ? '<p class="warn">Libri d\'esempio: le modifiche non vengono salvate. Collega il tuo foglio dal menu ⋯ → Collegamento.</p>' : S.offline ? '<p class="warn">Sei offline o il foglio non risponde: vedi l\'ultima copia salvata e le modifiche non sono possibili.</p>' : '';

/* libreria */
function libList() {
  let l = S.books;
  if (S.avail === 'home') l = l.filter(b => !S.loanOf.has(b.id)); else if (S.avail === 'lent') l = l.filter(b => S.loanOf.has(b.id));
  if (S.shelfF) l = l.filter(b => (b.shelf || '') === (S.shelfF === '—' ? '' : S.shelfF));
  if (S.langF) l = l.filter(b => (b.lang || '') === S.langF);
  const terms = fold(S.q).trim().split(/\s+/).filter(Boolean).map(t => /^[\d-]+$/.test(t) ? t.replace(/-/g, '') : t);
  const n = /\d/.test(S.q) && (normIsbn(S.q) || normIsbn(spokenDigits(S.q)));
  if (n) l = l.filter(b => b.isbn === n); else if (terms.length) l = l.filter(b => terms.every(t => b._hay.includes(t)));
  const k = S.sort === 'title' ? b => b._t + '\u0001' + b._a : b => b._a + '\u0001' + b._t;
  return S.sort === 'recent' ? l.slice().sort((a, b) => (b.added || '').localeCompare(a.added || '') || a._t.localeCompare(b._t)) : l.slice().sort((a, b) => k(a).localeCompare(k(b)));
}
function letterOf(b) { const c = ((S.sort === 'title' ? b._t : b._a)[0] || '').toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }
function renderLib() {
  const v = $('#v-libreria'), list = S.loaded ? libList() : [];
  if (!v.dataset.built) {
    v.dataset.built = '1';
    v.innerHTML = `<h1 class="large">Libreria</h1><p class="sub" id="libSub"></p>
    <div class="sf">${ICON.search}<input id="q" type="search" placeholder="Titolo, autore, ISBN, scaffale" autocomplete="off" aria-label="Cerca nella libreria"><button type="button" class="sclear" id="qClear" aria-label="Cancella" hidden>${ICON.clear}</button></div>
    <div class="tools"><div class="seg" id="availSeg" role="radiogroup" aria-label="Disponibilità" style="--n:3;--i:0"><i class="thumb"></i><button type="button" role="radio" data-v="all" aria-checked="true">Tutti</button><button type="button" role="radio" data-v="home" aria-checked="false">In casa</button><button type="button" role="radio" data-v="lent" aria-checked="false">Prestati</button></div>
    <button type="button" class="pd" id="shelfPd"></button><button type="button" class="pd" id="langPd"></button><button type="button" class="ibs" id="sortBtn" aria-label="Ordina e visualizza">${ICON.sort}</button></div>
    <div id="libNotice"></div><div id="libBody"></div>`;
    $('#q', v).addEventListener('input', e => { S.q = e.target.value; $('#qClear').hidden = !S.q; renderLib(); });
    $('#qClear').onclick = () => { S.q = ''; $('#q').value = ''; $('#qClear').hidden = true; renderLib(); $('#q').focus(); };
    $('#availSeg').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { S.avail = b.dataset.v; setSeg($('#availSeg'), S.avail); renderLib(); } };
    $('#shelfPd').onclick = e => popMenu(e.currentTarget, [{label: 'Tutti gli scaffali', on: !S.shelfF, fn: () => { S.shelfF = ''; renderLib(); }}, ...shelvesAll().map(s => ({label: `${s || 'Senza scaffale'} (${S.books.filter(b => (b.shelf || '') === s).length})`, on: S.shelfF === (s || '—'), fn: () => { S.shelfF = s || '—'; renderLib(); }}))]);
    $('#langPd').onclick = e => popMenu(e.currentTarget, [{label: 'Tutte le lingue', on: !S.langF, fn: () => { S.langF = ''; renderLib(); }}, ...[...new Set(S.books.map(b => b.lang).filter(Boolean))].sort().map(l => ({label: l, on: S.langF === l, fn: () => { S.langF = l; renderLib(); }}))]);
    $('#sortBtn').onclick = e => popMenu(e.currentTarget, [{head: 'Ordina per'}, ...[['author', 'Autore'], ['title', 'Titolo'], ['recent', 'Aggiunti di recente']].map(([k, l]) => ({label: l, on: S.sort === k, fn: () => { S.sort = k; LS.set('lib.sort', k); renderLib(); }})), {head: 'Mostra'}, ...[['grid', 'Copertine'], ['list', 'Elenco']].map(([k, l]) => ({label: l, on: S.view === k, fn: () => { S.view = k; LS.set('lib.view', k); renderLib(); }}))]);
  }
  const n = S.books.length;
  $('#libSub').textContent = !S.loaded ? 'Apro la libreria…' : `${plural(n, 'libro', 'libri')}${list.length !== n ? ` · ${list.length} mostrati` : ''}`;
  $('#shelfPd').className = 'pd' + (S.shelfF ? ' on' : ''); $('#shelfPd').innerHTML = `<span>${esc(S.shelfF ? (S.shelfF === '—' ? 'Senza scaffale' : S.shelfF) : 'Scaffale')}</span>${ICON.down}`;
  $('#langPd').className = 'pd' + (S.langF ? ' on' : ''); $('#langPd').innerHTML = `<span>${esc(S.langF || 'Lingua')}</span>${ICON.down}`;
  $('#langPd').hidden = new Set(S.books.map(b => b.lang).filter(Boolean)).size < 2 && !S.langF;
  $('#libNotice').innerHTML = notice();
  const body = $('#libBody'), idx = $('#index');
  if (!S.loaded) { body.innerHTML = `<div class="grid">${'<div class="sk"></div>'.repeat(12)}</div>`; idx.hidden = true; return; }
  if (!n) { body.innerHTML = `<div class="empty"><b>La libreria è vuota</b>Tocca + per aggiungere il primo libro: puoi scansionare il codice a barre, scrivere o dettare l'ISBN.</div>`; idx.hidden = true; return; }
  if (!list.length) { body.innerHTML = `<p class="empty">Nessun libro corrisponde.</p>`; idx.hidden = true; document.body.classList.remove('has-index'); return; }
  const show = list.slice(0, 1500);
  body.innerHTML = S.view === 'list' ? `<div class="group">${show.map(b => rowHTML(b)).join('')}</div>` : `<div class="grid">${show.map(b => cellHTML(b)).join('')}</div>`;
  S.firsts = new Map(); if (S.sort !== 'recent') for (const b of show) { const L = letterOf(b); if (!S.firsts.has(L)) S.firsts.set(L, b.id); }
  idx.innerHTML = [...S.firsts.keys()].map(L => `<span data-l="${L}">${L}</span>`).join('');
  idx.hidden = S.firsts.size < 4 || S.tab !== 'libreria'; document.body.classList.toggle('has-index', !idx.hidden);
}
const shelvesAll = () => { const s = [...S.shelves]; for (const b of S.books) if (!s.includes(b.shelf || '')) s.push(b.shelf || ''); return s.filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)); };

/* io */
function renderIo() {
  const v = $('#v-io');
  if (!S.me) {
    v.innerHTML = `<h1 class="large">Io</h1><p class="sub">Dimmi chi sei per vedere i tuoi libri.</p>${notice()}${chooserHTML()}`;
    bindChooser(v, () => renderAll()); return;
  }
  const held = S.books.filter(b => b.heldBy === S.me), lent = S.loans.filter(l => !l.returned && l.lentBy === S.me), read = S.books.filter(b => b.readBy.includes(S.me));
  const h = new Date().getHours(), hi = h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const strip = (title, items, cap) => items.length ? `<div class="shelf-h"><h2>${title}</h2></div><div class="strip">${items.map(x => cellHTML(x.b || x, cap ? cap(x) : undefined)).join('')}</div>` : '';
  v.innerHTML = `<h1 class="large">Io</h1><div class="hello">${avatar(S.me, 56)}<div><b style="font-size:20px">${hi}, ${esc(S.me)}</b><p>Tocca la tua iniziale in alto per cambiare persona.</p></div></div>${notice()}
    <div class="stats"><button type="button" class="stat" data-go="held"><b>${held.length}</b><span>Li hai tu</span></button><button type="button" class="stat" data-go="lent"><b>${lent.length}</b><span>Hai prestato</span></button><button type="button" class="stat" data-go="read"><b>${read.length}</b><span>Letti</span></button></div>
    <div id="s-held">${strip('Li hai tu', held)}</div>
    <div id="s-lent">${strip('Hai prestato', lent.map(l => ({b: S.byId.get(l.bookId) || stubBook(l), l})).filter(x => x.b), x => `a ${x.l.borrowedBy}${daysLate(x.l) > 0 ? ' · in ritardo' : ` · dal ${fmtDay(x.l.date)}`}`)}</div>
    <div id="s-read">${strip('Letti da te', read, () => '')}</div>
    ${!held.length && !lent.length && !read.length ? '<p class="empty">Qui compariranno i libri che hai in mano, quelli che hai prestato e quelli che hai letto. Apri un libro dalla Libreria per segnarlo.</p>' : ''}`;
  v.querySelectorAll('.stat').forEach(s => s.onclick = () => $('#s-' + s.dataset.go)?.scrollIntoView({behavior: RM.matches ? 'auto' : 'smooth', block: 'start'}));
}
const stubBook = l => prep({id: l.bookId || 'stub-' + l.id, title: l.title, author: '', readBy: [], copies: 1, stub: true});

/* persone */
function memberStats(m) { return {held: S.books.filter(b => b.heldBy === m).length, lent: S.loans.filter(l => !l.returned && l.lentBy === m).length, read: S.books.filter(b => b.readBy.includes(m)).length}; }
function renderPersone() {
  const v = $('#v-persone');
  v.innerHTML = `<h1 class="large">Persone</h1><p class="sub">${S.members.length ? plural(S.members.length, 'persona', 'persone') + ' in casa' : 'Aggiungi chi vive in casa'}</p>${notice()}
    <div class="group">${S.members.map(m => { const s = memberStats(m); return `<button type="button" class="row brow" data-m="${esc(m)}">${avatar(m, 40)}<span class="rt"><b>${esc(m)}${m === S.me ? ' <span class="badge held">Tu</span>' : ''}</b><span>${[s.held && `${s.held} in mano`, s.lent && `${s.lent} prestati`, s.read && `${s.read} letti`].filter(Boolean).join(' · ') || 'Nessun libro'}</span></span>${ICON.chev}</button>`; }).join('')}
    <form class="row" id="addMember"><input name="n" placeholder="Aggiungi persona" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px" aria-label="Nome"><button class="tb strong">Aggiungi</button></form></div>`;
  v.querySelectorAll('[data-m]').forEach(b => b.onclick = () => openMember(b.dataset.m));
  $('#addMember').onsubmit = async e => { e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; await act('addMember', {name: n}, `${n} aggiunto`).catch(() => {}); if (!S.me) { S.me = n; LS.set('lib.me', n); renderAll(); } };
}
function openMember(m) {
  const s = memberStats(m), held = S.books.filter(b => b.heldBy === m), lent = S.loans.filter(l => !l.returned && l.lentBy === m), read = S.books.filter(b => b.readBy.includes(m));
  const sec = (t, rows) => rows.length ? `<p class="gh">${t}</p><div class="group">${rows.join('')}</div>` : '';
  openModal({title: m, left: {label: 'Chiudi', fn: closeModal}, body: `<div class="hello" style="justify-content:center;flex-direction:column;text-align:center">${avatar(m, 72)}<b style="font-size:22px">${esc(m)}</b><p>${s.held} in mano · ${s.lent} prestati · ${s.read} letti</p></div>
    ${sec('Ha in mano', held.map(b => rowHTML(b)))}${sec('Ha prestato', lent.map(l => rowHTML(S.byId.get(l.bookId) || stubBook(l), `a ${l.borrowedBy} · dal ${fmtDay(l.date)}`)))}${sec('Ha letto', read.map(b => rowHTML(b)))}
    <div class="group">${m !== S.me ? `<button type="button" class="row" id="beMe">Sono ${esc(m)}</button>` : ''}<button type="button" class="row red" id="rmMember">Rimuovi ${esc(m)}</button></div>`});
  $('#mBody').querySelectorAll('[data-id]').forEach(b => b.onclick = () => { const bk = S.byId.get(b.dataset.id); if (bk) { closeModal().then(() => openDetail(bk, null)); } });
  $('#beMe')?.addEventListener('click', () => { S.me = m; LS.set('lib.me', m); renderAll(); closeModal(); toast(`Ciao, ${m}`); });
  $('#rmMember').onclick = async e => { const t = e.currentTarget; if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Tocca di nuovo per rimuovere'; t.classList.add('strong'); return; } await act('removeMember', {name: m}, `${m} rimosso`).catch(() => {}); if (S.me === m) { S.me = ''; LS.del('lib.me'); } closeModal(); renderAll(); };
}

/* prestiti */
function renderPrestiti() {
  const v = $('#v-prestiti'), active = S.loans.filter(l => !l.returned), late = active.filter(l => daysLate(l) > 0);
  const lenders = [...new Set(active.map(l => l.lentBy).filter(Boolean))];
  if (S.loanF && !lenders.includes(S.loanF)) S.loanF = '';
  const shown = active.filter(l => !S.loanF || l.lentBy === S.loanF).sort((a, b) => (daysLate(b) > 0) - (daysLate(a) > 0) || daysLate(b) - daysLate(a) || (a.date || '').localeCompare(b.date || ''));
  const back = S.loans.filter(l => l.returned).sort((a, b) => (b.returned || '').localeCompare(a.returned || '')).slice(0, 8);
  const lrow = l => { const b = S.byId.get(l.bookId) || stubBook(l), d = daysLate(l); return `<button type="button" class="row brow" data-id="${esc(b.id)}" data-loan="${esc(l.id)}"><span class="cbox">${cvHTML(b)}</span><span class="rt"><b>${esc(b.title)}</b><span>${esc(l.lentBy || '—')} → ${esc(l.borrowedBy)}</span><span>${l.returned ? `restituito il ${fmtDay(l.returned)}` : `dal ${fmtDay(l.date)}${l.due ? ` · rientro ${fmtDay(l.due)}` : ''}`}</span>${d > 0 ? `<span class="badges"><span class="badge late">In ritardo di ${plural(d, 'giorno', 'giorni')}</span></span>` : ''}${l.notes ? `<span>${esc(l.notes)}</span>` : ''}</span>${ICON.chev}</button>`; };
  v.innerHTML = `<h1 class="large">Prestiti</h1><p class="sub">${active.length ? `${plural(active.length, 'prestito in corso', 'prestiti in corso')}${late.length ? ` · ${late.length} in ritardo` : ''}` : 'Nessun libro in prestito'}</p>${notice()}
    <div class="btns" style="margin-bottom:16px"><button type="button" class="bt gray sm" id="newLoan" style="flex:none">Nuovo prestito</button></div>
    ${lenders.length > 1 ? `<div class="chips"><button type="button" class="pd${!S.loanF ? ' on' : ''}" data-f="">Tutti</button>${lenders.map(n => `<button type="button" class="pd${S.loanF === n ? ' on' : ''}" data-f="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    ${shown.length ? `<div class="group">${shown.map(lrow).join('')}</div>` : ''}
    ${back.length ? `<p class="gh">Restituiti di recente</p><div class="group">${back.map(lrow).join('')}</div>` : ''}`;
  v.querySelectorAll('.chips .pd').forEach(b => b.onclick = () => { S.loanF = b.dataset.f; renderPrestiti(); });
  $('#newLoan').onclick = openLoanPicker;
}
function openLoanPicker() {
  const draw = q => { const t = fold(q).trim(); const l = S.books.filter(b => !S.loanOf.has(b.id) && (!t || b._hay.includes(t))).sort((a, b) => a._t.localeCompare(b._t)).slice(0, 60); $('#pickList').innerHTML = l.length ? `<div class="group">${l.map(b => rowHTML(b)).join('')}</div>` : '<p class="empty">Nessun libro disponibile.</p>'; };
  openModal({title: 'Nuovo prestito', left: {label: 'Annulla', fn: closeModal}, body: `<div class="sf" style="margin-bottom:16px">${ICON.search}<input id="pickQ" type="search" placeholder="Cerca il libro da prestare" autocomplete="off"></div><div id="pickList"></div>`});
  draw(''); $('#pickQ').oninput = e => draw(e.target.value);
  $('#pickList').onclick = e => { const r = e.target.closest('[data-id]'); const b = r && S.byId.get(r.dataset.id); if (b) closeModal().then(() => openDetail(b, null, 'lend')); };
  if (!isPhone()) setTimeout(() => $('#pickQ')?.focus(), 50);
}

/* clic su libri ovunque */
document.addEventListener('click', e => {
  const c = e.target.closest('.view [data-id]'); if (!c) return;
  const b = S.byId.get(c.dataset.id) || (c.dataset.loan && (() => { const l = S.loans.find(x => x.id === c.dataset.loan); return l && stubBook(l); })());
  if (b) openDetail(b, c);
});

/* segmenti e indice */
function setSeg(seg, v) { const bs = [...seg.querySelectorAll('button')], i = bs.findIndex(b => b.dataset.v === v); seg.style.setProperty('--i', Math.max(0, i)); seg.dataset.on = String(i >= 0); bs.forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); }
let lastL = '';
function scrub(e) {
  const ix = $('#index'), r = ix.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom - 2, Math.max(r.top + 2, e.clientY)))?.closest('[data-l]');
  if (!el || el.dataset.l === lastL) return; lastL = el.dataset.l;
  const id = S.firsts?.get(lastL); if (id) $(`#libBody [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block: 'start'});
}
$('#index').addEventListener('pointerdown', e => { e.preventDefault(); $('#index').setPointerCapture(e.pointerId); lastL = ''; scrub(e); $('#index').onpointermove = scrub; });
$('#index').addEventListener('pointerup', () => { $('#index').onpointermove = null; });
$('#index').addEventListener('pointercancel', () => { $('#index').onpointermove = null; });

/* ---------- menu a comparsa ---------- */
const menu = $('#menu');
function popMenu(anchor, items) {
  menu.innerHTML = items.map((it, i) => it.head ? `<div class="mh">${esc(it.head)}</div>` : `<button type="button" role="menuitem" data-i="${i}" class="${it.red ? 'red' : ''}"><span>${esc(it.label)}</span>${it.on ? ICON.check : ''}</button>`).join('');
  const r = anchor.getBoundingClientRect(); menu.hidden = false;
  const w = menu.offsetWidth, left = Math.min(Math.max(8, r.right - w), innerWidth - w - 8), down = r.bottom + 6 + menu.offsetHeight < innerHeight - 8;
  Object.assign(menu.style, {left: left + 'px', top: (down ? r.bottom + 6 : Math.max(8, r.top - 6 - menu.offsetHeight)) + 'px', transformOrigin: `${r.left + r.width / 2 - left}px ${down ? 0 : '100%'}`});
  if (!RM.matches) menu.animate([{transform: 'scale(.9)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 180, easing: 'cubic-bezier(.2,.9,.3,1)'});
  menu.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; menu.hidden = true; items[+b.dataset.i].fn(); };
}
document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('#menu') && !e.target.closest('.pd,.ibs,.ib,.shelfpick')) menu.hidden = true; }, true);
$('#moreBtn').onclick = e => popMenu(e.currentTarget, [
  {label: 'Aggiorna', fn: () => refresh().then(() => toast('Libreria aggiornata'))},
  {label: 'Scaffali', fn: openShelves},
  {label: 'Copia l\'elenco (CSV)', fn: copyCsv},
  {label: 'Collegamento', fn: openConnection},
]);
$('#meBtn').onclick = () => openChooser(() => {});
$('#addBtn').onclick = () => openAdd();

/* ---------- chi sei? ---------- */
const chooserHTML = () => `<div class="group">${S.members.map(m => `<button type="button" class="row brow" data-pick="${esc(m)}">${avatar(m, 40)}<span class="rt"><b>${esc(m)}</b></span>${m === S.me ? ICON.check : ''}</button>`).join('')}<form class="row" data-newm><input name="n" placeholder="${S.members.length ? 'Non ci sei? Scrivi il tuo nome' : 'Scrivi il tuo nome'}" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px" aria-label="Il tuo nome"><button class="tb strong">Sono io</button></form></div>`;
function bindChooser(root, done) {
  root.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { S.me = b.dataset.pick; LS.set('lib.me', S.me); done(S.me); });
  const f = root.querySelector('[data-newm]');
  if (f) f.onsubmit = async e => { e.preventDefault(); const n = f.n.value.trim(); if (!n) return; try { if (!S.members.includes(n)) await act('addMember', {name: n}); S.me = n; LS.set('lib.me', n); done(n); } catch {} };
}
function openChooser(then) {
  openModal({title: 'Chi sei?', left: {label: 'Chiudi', fn: closeModal}, body: `<p class="sub" style="margin:0 4px 14px">Serve per sapere chi prende, presta o legge un libro. Resta ricordato su questo dispositivo.</p>${chooserHTML()}`});
  bindChooser($('#mBody'), n => { closeModal(); renderAll(); refreshDetail(); toast(`Ciao, ${n}`); then && then(n); });
}

/* ---------- scheda del libro ---------- */
let locks = 0;
const lock = () => { if (!locks++) document.documentElement.classList.add('lock'); };
const unlock = () => { if (locks && !--locks) document.documentElement.classList.remove('lock'); };
const inView = r => r && r.bottom > 0 && r.top < innerHeight && r.width > 0;
const D = {open: null, anims: [], closing: false, mode: 'view'};
const det = $('#detail'), dsheet = $('#dsheet'), scrim = $('#scrim'), fly = $('#fly'), dInfo = $('#dInfo'), dSlot = $('#dSlot');
const srcCv = id => $(`.view.on [data-id="${CSS.escape(id)}"] .cv`);
const placeFly = (r, b) => { fly.innerHTML = coverInner(b); const k = colorsOf(b); fly.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${k.c};--c:${k.c};--t:${k.t}`; fly.hidden = false; };
const toward = (a, b) => `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`;
async function openDetail(b, cell, mode) {
  if (!b || D.open) return;
  menu.hidden = true;
  D.open = {id: b.id, b}; D.closing = false; D.mode = mode || 'view'; D.pending = null;
  dSlot.innerHTML = cvHTML(b); dInfo.innerHTML = infoHTML(b); dInfo.scrollTop = 0;
  det.hidden = false; lock();
  const src = cell?.querySelector('.cv'), r0 = src?.getBoundingClientRect(), slot = dSlot.querySelector('.cv'), r1 = slot.getBoundingClientRect();
  const rm = RM.matches, opt = {duration: rm ? 200 : SPRING.duration, easing: rm ? 'ease' : SPRING.easing, fill: 'both'};
  const anims = [dsheet.animate(rm ? [{opacity: 0}, {opacity: 1}] : isPhone() ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{transform: 'translateY(24px) scale(.96)', opacity: 0}, {transform: 'none', opacity: 1}], opt), scrim.animate([{opacity: 0}, {opacity: 1}], {duration: 280, easing: 'ease-out', fill: 'both'})];
  cell?.classList.add('held');
  if (!rm && inView(r0)) { placeFly(r1, b); slot.style.visibility = 'hidden'; anims.push(fly.animate([{transform: toward(r0, r1)}, {transform: 'none'}], opt)); }
  D.anims = anims;
  await Promise.all(anims.map(a => a.finished)).catch(() => {});
  if (D.closing || !D.open) return;
  anims.forEach(a => a.cancel()); D.anims = []; slot.style.visibility = ''; fly.hidden = true;
  bindInfo();
  if (D.mode === 'lend') $('#lendWho')?.focus(); else $('#dClose').focus({preventScroll: true});
}
async function closeDetail(fade) {
  if (!D.open || D.closing) return; D.closing = true;
  if (D.anims.length) { D.anims.forEach(a => a.reverse()); await Promise.all(D.anims.map(a => a.finished)).catch(() => {}); return finishClose(); }
  const b = D.open.b, slot = dSlot.querySelector('.cv'), r1 = slot.getBoundingClientRect(), src = srcCv(D.open.id), r0 = src?.getBoundingClientRect();
  const rm = RM.matches || fade, cur = getComputedStyle(dsheet).transform, op = getComputedStyle(scrim).opacity, opt = {duration: rm ? 200 : 440, easing: EXIT, fill: 'both'};
  const anims = [dsheet.animate(rm ? [{opacity: 1}, {opacity: 0}] : isPhone() ? [{transform: cur === 'none' ? 'none' : cur}, {transform: 'translateY(100%)'}] : [{transform: 'none', opacity: 1}, {transform: 'translateY(24px) scale(.96)', opacity: 0}], opt), scrim.animate([{opacity: op}, {opacity: 0}], {...opt, easing: 'ease-out'})];
  dsheet.style.transform = ''; scrim.style.opacity = '';
  if (!rm && inView(r0)) { placeFly(r1, b); slot.style.visibility = 'hidden'; anims.push(fly.animate([{transform: 'none'}, {transform: toward(r0, r1)}], opt)); }
  await Promise.all(anims.map(a => a.finished)).catch(() => {});
  finishClose();
}
function finishClose() {
  [dsheet, scrim, fly].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  dsheet.style.transform = ''; scrim.style.opacity = ''; fly.hidden = true; det.hidden = true;
  const id = D.open?.id; D.open = null; D.anims = []; D.closing = false; unlock();
  $$('.held').forEach(c => c.classList.remove('held'));
  if (id) $(`.view.on [data-id="${CSS.escape(id)}"]`)?.focus({preventScroll: true});
}
function renderInfo() { const st = dInfo.scrollTop; dInfo.innerHTML = infoHTML(D.open.b); dInfo.scrollTop = st; bindInfo(); }
function refreshDetail() {
  if (!D.open || D.closing) return;
  const b = S.byId.get(D.open.id);
  if (!b) { if (!D.open.b.stub) closeDetail(true); else renderInfo(); return; }
  if (b.cover !== D.open.b.cover && !D.anims.length) dSlot.innerHTML = cvHTML(b);
  D.open.b = b; renderInfo();
}
const setMode = m => { D.mode = m; if (D.open && !D.closing) renderInfo(); };
$('#dClose').onclick = () => closeDetail();
scrim.onclick = () => closeDetail();

/* trascinare giù la scheda per chiuderla (telefono) */
const project = v => v / 1000 * .998 / (1 - .998);
const rubber = (o, dim) => o * dim * .55 / (dim + .55 * Math.abs(o));
let drag = null;
$('#dHead').addEventListener('pointerdown', e => { if (!isPhone() || !D.open || D.closing || D.anims.length) return; drag = {y0: e.clientY, dy: 0, on: false, h: [], H: dsheet.offsetHeight}; $('#dHead').setPointerCapture(e.pointerId); });
$('#dHead').addEventListener('pointermove', e => {
  if (!drag) return; const dy = e.clientY - drag.y0; if (!drag.on && Math.abs(dy) < 8) return;
  drag.on = true; drag.dy = dy; const y = dy >= 0 ? dy : -rubber(-dy, drag.H);
  dsheet.style.transform = `translateY(${y}px)`; scrim.style.opacity = String(1 - Math.max(0, y) / drag.H * .9);
  drag.h.push([performance.now(), e.clientY]); if (drag.h.length > 6) drag.h.shift();
});
function endDrag() {
  const d = drag; drag = null; if (!d || !d.on) return;
  const a = d.h[0], z = d.h[d.h.length - 1], v = a && z && z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) * 1000 : 0;
  if (d.dy + project(v) > d.H * .32) return closeDetail();
  const cur = dsheet.style.transform, op = scrim.style.opacity; dsheet.style.transform = ''; scrim.style.opacity = '';
  dsheet.animate([{transform: cur}, {transform: 'none'}], {duration: SPRING.duration, easing: SPRING.easing}); scrim.animate([{opacity: op}, {opacity: 1}], {duration: 240});
}
$('#dHead').addEventListener('pointerup', endDrag); $('#dHead').addEventListener('pointercancel', endDrag);

const shelfOptions = (cur, none) => `${none ? `<option value="">${none}</option>` : ''}${shelvesAll().filter(Boolean).map(s => `<option${s === cur ? ' selected' : ''}>${esc(s)}</option>`).join('')}<option value="__new">Nuovo scaffale…</option>`;
const inforow = (k, v) => v ? `<div class="row plain"><span>${k}</span><span class="rv">${esc(v)}</span></div>` : '';
function infoHTML(b) {
  const st = statusOf(b), l = st.l, mineRead = S.me && b.readBy.includes(S.me), ro = S.demo ? false : S.offline;
  const head = `${b.stub ? '<span class="badge">Non è nel catalogo</span>' : ''}<h2 id="dTitle">${esc(b.title)}</h2>${b.subtitle ? `<p class="dsub">${esc(b.subtitle)}</p>` : ''}<p class="dau">${esc(b.author || 'Autore non indicato')}</p>
    <div class="dbadges">${b.series ? `<span class="badge series">${esc(b.series)}${b.seriesNo ? ' · ' + esc(b.seriesNo) : ''}</span>` : ''}${b.lang ? `<span class="badge">${esc(b.lang)}</span>` : ''}</div>`;
  const status = `<div class="status ${st.k}"><span class="dotc"></span><span><b>${esc(st.text)}</b>${l ? `<small>${esc(l.lentBy ? `da ${l.lentBy} · ` : '')}dal ${fmtDay(l.date, true)}${l.due ? ` · rientro ${fmtDay(l.due, true)}` : ''}${st.late > 0 ? ` · in ritardo di ${plural(st.late, 'giorno', 'giorni')}` : ''}${l.notes ? ` · ${esc(l.notes)}` : ''}</small>` : st.k === 'held' && b.shelf ? `<small>Il suo posto è ${esc(b.shelf)}</small>` : ''}</span></div>`;
  if (D.mode === 'who') return head + `<p class="gh">Chi sei?</p>${chooserHTML()}<div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
  if (D.mode === 'lend') return head + status + `<p class="gh">Presta a qualcuno</p><form id="lendF"><div class="group form">
      <label class="row"><span>A chi</span><input id="lendWho" name="who" autocomplete="off" placeholder="Nome" required></label>
      <label class="row"><span>Rientro</span><input name="due" type="date" min="${today()}"></label>
      <label class="row"><span>Note</span><input name="notes" autocomplete="off" placeholder="Facoltative"></label></div>
      <p class="foot">Lo presta ${esc(S.me)}.</p><div class="btns"><button type="button" class="bt gray" data-act="back">Annulla</button><button class="bt fill">Presta</button></div></form>`;
  if (D.mode === 'shelf' || D.mode === 'confirm') {
    const p = D.pending || {}, home = b.shelf || (l && '') || '';
    if (D.mode === 'confirm' && home) return head + status + `<div class="group" style="padding:16px"><b>Rimetterlo in ${esc(home)}?</b></div><div class="btns"><button type="button" class="bt gray" data-act="otherShelf">Altro scaffale</button><button type="button" class="bt fill" data-act="confirmShelf">Sì, in ${esc(home)}</button></div><div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
    const title = p.kind === 'copy' ? 'In quale scaffale va la nuova copia?' : p.kind === 'move' ? 'Sposta in' : 'Dove lo rimetti?';
    return head + status + `<p class="gh">${title}</p><div class="group">${shelvesAll().filter(s => s && !(p.kind === 'copy' && s === b.shelf)).map(s => `<button type="button" class="row plain" data-shelf="${esc(s)}"><span>${esc(s)}</span>${s === b.shelf && p.kind !== 'copy' ? ICON.check : ''}</button>`).join('')}
      <form class="row" data-newshelf><input name="n" placeholder="Nuovo scaffale" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Usa</button></form></div><div class="group"><button type="button" class="row" data-act="back">Annulla</button></div>`;
  }
  const acts = [];
  if (!b.stub) {
    if (st.k === 'loan') acts.push(`<button type="button" class="row strong" data-act="return">Segna restituito</button>`);
    else {
      if (st.k === 'held') acts.push(`<button type="button" class="row strong" data-act="putback">Rimetti a posto</button>`);
      if (!S.me || b.heldBy !== S.me) acts.push(`<button type="button" class="row" data-act="take">Lo prendo io</button>`);
      acts.push(`<button type="button" class="row" data-act="lend">Presta a qualcuno</button>`);
    }
    acts.push(`<button type="button" class="row" data-act="read">${mineRead ? 'Letto da te · togli' : 'Segna come letto'}</button>`);
  } else if (l) acts.push(`<button type="button" class="row strong" data-act="return">Segna restituito</button>`);
  const info = b.stub ? '' : `<div class="group">${inforow('Scaffale', b.shelf || 'Nessuno')}<div class="row plain"><span>Copie</span><span class="stepper"><button type="button" data-act="minus" aria-label="Una copia in meno"${b.copies <= 1 ? ' disabled' : ''}>−</button><button type="button" disabled style="font-size:16px;color:var(--label);width:40px">${b.copies}</button><button type="button" data-act="plus" aria-label="Una copia in più">+</button></span></div>
    ${inforow('Letto da', b.readBy.join(', '))}${inforow('Editore', b.publisher)}${inforow('Anno', b.year)}${inforow('Pagine', b.pages)}${inforow('ISBN', b.isbn)}${inforow('Argomenti', b.subjects)}${inforow('Note', b.notes)}${inforow('Aggiunto', fmtDay(b.added, true))}</div>
    <div class="group"><button type="button" class="row" data-act="move">Cambia scaffale</button><button type="button" class="row" data-act="copy">Aggiungi una copia in un altro scaffale</button><button type="button" class="row" data-act="edit">Modifica</button><button type="button" class="row red" data-act="del">Rimuovi dalla libreria</button></div>`;
  return head + status + (ro ? '<p class="warn">Sei offline: le modifiche tornano disponibili quando il foglio risponde.</p>' : `<div class="group">${acts.join('')}</div>`) + info;
}
function needMe(then) { if (S.me) return then(); D.after = then; setMode('who'); }
function bindInfo() {
  if (!D.open) return;
  const b = D.open.b;
  if (D.mode === 'who') bindChooser(dInfo, () => { renderAll(); const t = D.after; D.after = null; D.mode = 'view'; refreshDetail(); t && t(); });
  const lf = $('#lendF', dInfo);
  if (lf) lf.onsubmit = async e => { e.preventDefault(); const f = e.target; const btn = f.querySelector('.fill'); btn.disabled = true; try { await act('lend', {id: b.id, borrowedBy: f.who.value.trim(), due: f.due.value, notes: f.notes.value.trim(), lentBy: S.me}, `Prestato a ${f.who.value.trim()}`); D.mode = 'view'; refreshDetail(); } catch { btn.disabled = false; } };
  const ns = $('[data-newshelf]', dInfo);
  if (ns) ns.onsubmit = async e => { e.preventDefault(); const n = ns.n.value.trim(); if (!n) return; await act('addShelf', {name: n}).catch(() => {}); chooseShelf(n); };
  dInfo.querySelectorAll('[data-shelf]').forEach(x => x.onclick = () => chooseShelf(x.dataset.shelf));
}
async function chooseShelf(shelf) {
  const b = D.open.b, p = D.pending || {}, l = S.loanOf.get(b.id);
  D.mode = 'view'; D.pending = null;
  try {
    if (p.kind === 'return') await act('returnLoan', {loanId: l.id, shelf}, `Restituito · in ${shelf}`);
    else if (p.kind === 'putback') await act('updateBook', {id: b.id, patch: {heldBy: '', shelf}}, `Rimesso in ${shelf}`);
    else if (p.kind === 'copy') await act('addCopy', {id: b.id, shelf}, `Copia aggiunta in ${shelf}`);
    else await act('updateBook', {id: b.id, patch: {shelf}}, `Spostato in ${shelf}`);
  } catch {}
  refreshDetail();
}
dInfo.addEventListener('click', async e => {
  const t = e.target.closest('[data-act]'); if (!t || !D.open) return;
  const b = D.open.b, a = t.dataset.act, l = S.loanOf.get(b.id);
  if (a === 'back') { D.mode = 'view'; D.pending = null; return refreshDetail(); }
  if (a === 'take') return needMe(() => act('updateBook', {id: b.id, patch: {heldBy: S.me}}, 'Ce l\'hai tu').catch(() => {}));
  if (a === 'lend') return needMe(() => { setMode('lend'); setTimeout(() => $('#lendWho')?.focus(), 30); });
  if (a === 'putback') { D.pending = {kind: 'putback'}; return setMode(b.shelf ? 'confirm' : 'shelf'); }
  if (a === 'return') { D.pending = {kind: 'return'}; if (b.stub) return setMode('shelf'); return setMode(b.shelf ? 'confirm' : 'shelf'); }
  if (a === 'confirmShelf') return chooseShelf(b.shelf);
  if (a === 'otherShelf') return setMode('shelf');
  if (a === 'move') { D.pending = {kind: 'move'}; return setMode('shelf'); }
  if (a === 'copy') { D.pending = {kind: 'copy'}; return setMode('shelf'); }
  if (a === 'read') return needMe(() => act('setRead', {id: b.id, member: S.me, read: !b.readBy.includes(S.me)}, b.readBy.includes(S.me) ? 'Tolto dai letti' : 'Segnato come letto').catch(() => {}));
  if (a === 'minus' || a === 'plus') return act('updateBook', {id: b.id, patch: {copies: Math.max(1, b.copies + (a === 'plus' ? 1 : -1))}}).catch(() => {});
  if (a === 'edit') { await closeDetail(); return openEdit(b); }
  if (a === 'del') {
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Tocca di nuovo per rimuovere'; t.classList.add('strong'); return; }
    if (l) return toast('Il libro è in prestito: segna prima la restituzione', 3600);
    await closeDetail(true); act('deleteBook', {id: b.id}, `«${b.title}» rimosso`).catch(() => {});
  }
});

/* ---------- foglio modale ---------- */
const modal = $('#modal'), card = $('.card', modal), mscrim = $('.scrim', modal);
function setBtn(el, o) { el.hidden = !o; if (!o) return; el.textContent = o.label; el.disabled = !!o.disabled; el.className = 'tb' + (o.strong ? ' strong' : '') + (o.red ? ' red' : ''); el.onclick = o.fn; }
function setModal(o) { if (o.title !== undefined) $('#mTitle').textContent = o.title; if ('left' in o) setBtn($('#mLeft'), o.left); if ('right' in o) setBtn($('#mRight'), o.right); if (o.body !== undefined) { $('#mBody').innerHTML = o.body; $('#mBody').scrollTop = 0; } }
function openModal(o) {
  setModal({left: null, right: null, ...o}); M.onClose = o.onClose || null;
  if (!modal.hidden) return;
  modal.hidden = false; lock(); menu.hidden = true;
  const rm = RM.matches;
  card.animate(rm ? [{opacity: 0}, {opacity: 1}] : isPhone() ? [{transform: 'translateY(100%)'}, {transform: 'none'}] : [{transform: 'translateY(24px) scale(.96)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: rm ? 200 : SPRING.duration, easing: rm ? 'ease' : SPRING.easing});
  mscrim.animate([{opacity: 0}, {opacity: 1}], {duration: 260, easing: 'ease-out'});
}
const M = {onClose: null};
async function closeModal() {
  if (modal.hidden || modal.dataset.closing) return;
  modal.dataset.closing = '1'; stopDictation();
  const rm = RM.matches, o = {duration: rm ? 160 : 380, easing: EXIT, fill: 'both'};
  await Promise.all([card.animate(rm ? [{opacity: 1}, {opacity: 0}] : isPhone() ? [{transform: 'none'}, {transform: 'translateY(100%)'}] : [{transform: 'none', opacity: 1}, {transform: 'translateY(24px) scale(.96)', opacity: 0}], o).finished, mscrim.animate([{opacity: 1}, {opacity: 0}], o).finished]).catch(() => {});
  [card, mscrim].forEach(el => el.getAnimations().forEach(a => a.cancel()));
  modal.hidden = true; delete modal.dataset.closing; unlock();
  const f = M.onClose; M.onClose = null; f && f();
}
mscrim.onclick = () => closeModal();

/* ---------- aggiungere libri ---------- */
const BOOK_FIELDS = [['title', 'Titolo', 'Obbligatorio'], ['subtitle', 'Sottotitolo', ''], ['author', 'Autore', 'Nome Cognome, …'], ['publisher', 'Editore', ''], ['year', 'Anno', ''], ['pages', 'Pagine', ''], ['lang', 'Lingua', 'Italiano'], ['subjects', 'Argomenti', ''], ['series', 'Serie', ''], ['seriesNo', 'N. serie', ''], ['isbn', 'ISBN', ''], ['cover', 'Copertina', 'Link https://…'], ['notes', 'Note', '']];
function formHTML(b, withShelf) {
  const f = k => esc(b[k] === 0 ? '' : b[k] ?? '');
  const row = ([k, l, ph]) => `<label class="row"><span>${l}</span><input name="${k}" value="${f(k)}" placeholder="${esc(ph)}" autocomplete="off"${k === 'year' || k === 'pages' || k === 'isbn' ? ' inputmode="numeric"' : ''}></label>`;
  return `<div class="rvcov"><div class="cbox" id="fCov">${cvHTML(b)}</div></div>
    <div class="group form">${BOOK_FIELDS.slice(0, 3).map(row).join('')}</div>
    ${withShelf ? `<div class="group form"><label class="row"><span>Scaffale</span><select name="shelf">${shelfOptions(b.shelf, 'Nessuno')}</select></label></div>` : ''}
    <div class="group form">${BOOK_FIELDS.slice(3, 10).map(row).join('')}</div>
    <div class="group form">${BOOK_FIELDS.slice(10).map(row).join('')}</div>`;
}
function readForm(root) { const o = {}; root.querySelectorAll('input[name],select[name]').forEach(i => { o[i.name] = i.value.trim(); }); return o; }
function bindShelfSelect(root) {
  root.querySelectorAll('select[name=shelf]').forEach(sel => sel.onchange = async () => {
    if (sel.value !== '__new') { if (sel.id === 'addShelfSel') { S.addShelf = sel.value; LS.set('lib.addShelf', sel.value); } return; }
    sel.value = '';
    openShelfInline(sel);
  });
}
function openShelfInline(sel) {
  const wrap = sel.closest('.group');
  if (wrap.querySelector('[data-newshelf]')) return;
  wrap.insertAdjacentHTML('beforeend', `<form class="row" data-newshelf><input name="n" placeholder="Nome del nuovo scaffale" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Aggiungi</button></form>`);
  const f = wrap.querySelector('[data-newshelf]'); f.n.focus();
  f.onsubmit = async e => { e.preventDefault(); const n = f.n.value.trim(); if (!n) return; try { await act('addShelf', {name: n}); } catch { return; } sel.innerHTML = shelfOptions(n, sel.id === 'addShelfSel' ? 'Nessuno' : 'Nessuno'); sel.value = n; sel.dispatchEvent(new Event('change')); f.remove(); };
}
function liveCover(root, base) {
  const upd = () => { const v = readForm(root); $('#fCov', root).innerHTML = cvHTML({...base, ...v, id: base.id || 'nuovo'}); };
  ['title', 'author', 'cover'].forEach(k => root.querySelector(`[name=${k}]`)?.addEventListener('input', upd));
}

function openAdd(prefill) {
  const shelfOk = S.addShelf && shelvesAll().includes(S.addShelf);
  openModal({title: 'Aggiungi libri', left: {label: 'Chiudi', fn: closeModal}, body: `
    <div class="group form"><label class="row"><span>Scaffale</span><select name="shelf" id="addShelfSel">${shelfOptions(shelfOk ? S.addShelf : '', 'Nessuno')}</select></label></div>
    <p class="foot" style="margin-top:-14px">I libri che aggiungi adesso vanno in questo scaffale.</p>
    <div class="hero drop" id="addDrop">${ICON.barcode}<b>Scansiona il codice a barre</b><span>Con la fotocamera puoi passare un libro dopo l'altro: ogni codice letto viene aggiunto subito.</span></div>
    <div class="btns"><button type="button" class="bt fill" id="goScan">${ICON.cam}Scansiona</button><button type="button" class="bt gray" id="goPhoto">${ICON.photo}Da una foto</button></div>
    <p class="gh">Oppure scrivi o detta l'ISBN</p>
    <form class="group isbn" id="isbnF"><input id="isbnIn" autocomplete="off" placeholder="978 88 …" aria-label="ISBN"><button type="button" class="mic" id="micBtn" aria-label="Detta l'ISBN" aria-pressed="false"${SR ? '' : ' hidden'}>${ICON.mic}</button><button class="tb strong">Cerca</button></form>
    <p class="heard" id="heard" hidden></p><p class="ferr" id="isbnErr" hidden></p>
    <div class="group"><button type="button" class="row" id="goManual">Senza ISBN: inserisci a mano</button></div>`});
  bindShelfSelect($('#mBody'));
  if (!shelfOk) S.addShelf = '';
  $('#goScan').onclick = () => { const sh = $('#addShelfSel').value; S.addShelf = sh; LS.set('lib.addShelf', sh); closeModal().then(() => openScanner()); };
  $('#goPhoto').onclick = () => $('#photoIn').click();
  $('#goManual').onclick = () => openReview({isbn: ''}, null);
  $('#isbnF').onsubmit = e => { e.preventDefault(); const raw = $('#isbnIn').value, n = normIsbn(raw) || normIsbn(spokenDigits(raw)); if (!n) return isbnErr('Non sembra un ISBN valido: controlla le 13 (o 10) cifre.'); findIsbn(n); };
  $('#micBtn').onclick = toggleDictation;
  dropZone($('#addDrop'), f => photoToIsbn(f));
  if (prefill?.isbn) { $('#isbnIn').value = prefill.isbn; }
}
const isbnErr = m => { const e = $('#isbnErr'); if (e) { e.textContent = m; e.hidden = !m; } };
function dropZone(el, fn) {
  el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', () => el.classList.remove('over'));
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('over'); const f = [...e.dataTransfer.files].find(x => x.type.startsWith('image/')); if (f) fn(f); });
}
$('#photoIn').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) photoToIsbn(f); });
async function photoToIsbn(file) {
  setModal({body: `<div class="work">${ICON.spin}<p>Leggo il codice a barre…</p></div>`});
  let n = null;
  try { const im = await blobImg(file); n = await decodeImage(im); URL.revokeObjectURL(im.src); } catch (e) { console.warn(e); }
  if (!n) { openAdd(); return isbnErr('In questa foto non trovo un codice ISBN leggibile: prova più da vicino o scrivilo.'); }
  findIsbn(n);
}
async function findIsbn(isbn) {
  const shelf = $('#addShelfSel')?.value ?? S.addShelf; S.addShelf = shelf; LS.set('lib.addShelf', shelf); stopDictation();
  const dup = S.books.filter(b => b.isbn === isbn);
  setModal({title: 'Aggiungi libri', right: null, body: `<div class="work">${ICON.spin}<p>Cerco ${isbn} nei cataloghi…</p></div>`});
  let meta = null, failed = '';
  const cover = findCover(isbn);
  try { meta = await api.lookup(isbn); } catch (e) { console.warn(e); failed = e.message; }
  if (meta && !meta.cover) meta.cover = await cover;
  openReview({...(meta || {}), isbn, shelf}, meta ? 'found' : failed ? 'failed' : 'notfound', dup);
}
function openReview(base, how, dup) {
  base = {title: '', author: '', shelf: S.addShelf, ...base};
  const dupHtml = dup?.length ? `<p class="gh">Già in libreria</p><div class="group">${dup.map(b => `<div class="row plain"><span>${esc(b.shelf || 'Senza scaffale')}</span><span class="rv">${plural(b.copies, 'copia', 'copie')}</span></div>`).join('')}</div><p class="foot">Aggiungendolo di nuovo nello stesso scaffale ne conto una copia in più.</p>` : '';
  const note = how === 'found' ? '<p class="foot" style="margin-top:0">Dati trovati nei cataloghi (SBN, Open Library). Controllali prima di aggiungere.</p>' : how === 'notfound' ? '<p class="foot" style="margin-top:0">Questo ISBN non è nei cataloghi: completa i dati a mano.</p>' : how === 'failed' ? '<p class="foot" style="margin-top:0">I cataloghi non rispondono adesso: puoi completare i dati a mano o tornare indietro e riprovare.</p>' : '';
  openModal({title: how ? 'Nuovo libro' : 'Inserisci a mano', left: {label: 'Indietro', fn: () => openAdd()}, right: {label: 'Aggiungi', strong: true, fn: () => $('#revF').requestSubmit()},
    body: `${dupHtml}${note}<form id="revF">${formHTML(base, true)}<p class="ferr" id="revErr" hidden></p><button class="bt fill wide">Aggiungi alla libreria</button></form>`});
  const f = $('#revF'); bindShelfSelect(f); liveCover(f, base);
  if (!base.title) setTimeout(() => f.title.focus(), 40);
  f.onsubmit = async e => {
    e.preventDefault(); const v = readForm(f); if (!v.title) { const er = $('#revErr'); er.textContent = 'Serve almeno il titolo.'; er.hidden = false; return; }
    if (v.shelf === '__new') v.shelf = '';
    S.addShelf = v.shelf; LS.set('lib.addShelf', v.shelf);
    $$('#mRight, #revF .bt').forEach(x => x.disabled = true);
    try { const r = await act('addBook', {book: {...v, subjects: v.subjects}}, null); toast(r.bumped ? `Una copia in più di «${v.title}»` : `«${v.title}» aggiunto`); openAdd(); fillCover(S.byId.get(r.book.id)); }
    catch { $$('#mRight, #revF .bt').forEach(x => x.disabled = false); }
  };
}
function openEdit(b) {
  openModal({title: 'Modifica', left: {label: 'Annulla', fn: closeModal}, right: {label: 'Salva', strong: true, fn: () => $('#edF').requestSubmit()}, body: `<form id="edF">${formHTML(b, true)}<button class="bt fill wide">Salva le modifiche</button></form>`});
  const f = $('#edF'); bindShelfSelect(f); liveCover(f, b);
  f.onsubmit = async e => { e.preventDefault(); const v = readForm(f); if (!v.title) return f.title.focus(); if (v.shelf === '__new') v.shelf = b.shelf; try { await act('updateBook', {id: b.id, patch: v}, 'Modifiche salvate'); closeModal(); } catch {} };
}

/* dettatura (Web Speech API) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function stopDictation() { if (rec) { try { rec.stop(); } catch {} rec = null; } $('#micBtn')?.setAttribute('aria-pressed', 'false'); }
function toggleDictation() {
  if (rec) return stopDictation();
  rec = new SR(); rec.lang = 'it-IT'; rec.interimResults = true; rec.continuous = true;
  let said = '';
  const mic = $('#micBtn'), inp = $('#isbnIn'), heard = t => { const h = $('#heard'); if (h) { h.textContent = t; h.hidden = !t; } };
  rec.onresult = e => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) said += ' ' + r[0].transcript; else interim += ' ' + r[0].transcript; }
    if (/\b(cancella|ricomincia)\b/.test(fold(said + interim))) { said = ''; inp.value = ''; heard('Ricomincio: dimmi le cifre.'); return; }
    const all = (said + ' ' + interim).trim(), d = spokenDigits(all).slice(0, 14);
    inp.value = d; heard(all ? `Sento: «${all}»` : '');
    const n = (d.length === 13 || d.length === 10) && normIsbn(d);
    if (n) { stopDictation(); heard(''); findIsbn(n); }
    else if (spokenDigits(said).length >= 13) { stopDictation(); isbnErr('Queste cifre non formano un ISBN valido: correggile o ripeti.'); }
  };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { isbnErr('Microfono non consentito: scrivi l\'ISBN.'); $('#micBtn').hidden = true; } };
  rec.onend = () => { if (rec) { rec = null; mic?.setAttribute('aria-pressed', 'false'); } };
  try { rec.start(); mic.setAttribute('aria-pressed', 'true'); isbnErr(''); inp.value = ''; heard('Ti ascolto: dimmi le cifre dell\'ISBN.'); } catch { rec = null; }
}

/* ---------- immagini e codici a barre ---------- */
function blobImg(blob) { return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => res(im); im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('immagine')); }; im.src = u; }); }
let zx;
function loadZX() {
  return zx ||= new Promise((res, rej) => {
    if (window.ZXing) return res(window.ZXing);
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.onload = () => window.ZXing ? res(window.ZXing) : rej(new Error('lettore')); s.onerror = () => { zx = null; rej(new Error('lettore')); };
    document.head.append(s);
  });
}
function drawTo(src, sx, sy, sw, sh, max, rot) {
  const k = Math.min(1, max / Math.max(sw, sh)), W = Math.round(sw * k), H = Math.round(sh * k), c = document.createElement('canvas');
  c.width = rot ? H : W; c.height = rot ? W : H;
  const x = c.getContext('2d', {willReadFrequently: true}); if (rot) { x.translate(H, 0); x.rotate(Math.PI / 2); } x.drawImage(src, sx, sy, sw, sh, 0, 0, W, H);
  return c;
}
async function makeDetector(hard) {
  if ('BarcodeDetector' in window) {
    try { if ((await BarcodeDetector.getSupportedFormats()).includes('ean_13')) { const bd = new BarcodeDetector({formats: ['ean_13']}); return async c => (await bd.detect(c)).map(r => r.rawValue); } } catch {}
  }
  const Z = await loadZX(), rd = new Z.MultiFormatReader();
  const hints = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13]]]); if (hard) hints.set(Z.DecodeHintType.TRY_HARDER, true);
  rd.setHints(hints);
  return async c => { try { return [rd.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText()]; } catch { return []; } };
}
async function decodeImage(img) {
  const det = await makeDetector(true), w = img.naturalWidth, h = img.naturalHeight;
  for (const max of [1200, 800, 1600]) for (const rot of [0, 1]) {
    for (const code of await det(drawTo(img, 0, 0, w, h, max, rot))) { const n = normIsbn(code); if (n) return n; }
    await sleep(0);
  }
  return null;
}

/* ---------- scansione dalla fotocamera ---------- */
const SC = {on: false, stream: null, det: null, last: '', lastAt: 0, paused: false, audio: null, busy: 0};
const scanEl = $('#scan'), video = $('#video');
function beep(ok) {
  try {
    const a = SC.audio; if (!a) return; const o = a.createOscillator(), g = a.createGain();
    o.frequency.value = ok ? 1175 : 330; o.type = 'sine'; g.gain.setValueAtTime(.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(.25, a.currentTime + .01); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .14);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .15);
  } catch {}
  try { navigator.vibrate?.(ok ? 40 : [30, 60, 30]); } catch {}
}
function scanShelfLabel() { $('#scanShelfName').textContent = S.addShelf || 'Nessuno scaffale'; }
async function openScanner() {
  try { SC.audio ||= new (window.AudioContext || window.webkitAudioContext)(); SC.audio.resume?.(); } catch {}
  scanEl.hidden = false; lock(); scanShelfLabel(); $('#scanLog').innerHTML = ''; $('#scanErr').hidden = true; $('#dupCard').hidden = true; SC.paused = false; SC.on = true;
  if (!navigator.mediaDevices?.getUserMedia) return scanError('Questo browser non può usare la fotocamera: usa «Foto» o scrivi l\'ISBN.');
  try {
    SC.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}, height: {ideal: 720}}, audio: false});
    if (!SC.on) return stopStream();
    // la fotocamera frontale (quella del computer) si mostra a specchio, come FaceTime; quella posteriore del telefono no
    const facing = SC.stream.getVideoTracks()[0]?.getSettings?.().facingMode;
    video.classList.toggle('mirror', facing !== 'environment');
    video.srcObject = SC.stream; await video.play();
  } catch (e) { console.warn(e); return scanError(e?.name === 'NotAllowedError' ? 'Permesso fotocamera negato: abilitalo nelle impostazioni del browser, oppure usa «Foto».' : 'Fotocamera non disponibile: usa «Foto» o scrivi l\'ISBN.'); }
  try { SC.det = await makeDetector(false); } catch { return scanError('Non riesco a caricare il lettore di codici a barre: controlla la connessione.'); }
  loop();
}
function scanError(m) { const e = $('#scanErr'); e.textContent = m; e.hidden = false; $('#scanHint').hidden = true; }
function stopStream() { SC.stream?.getTracks().forEach(t => t.stop()); SC.stream = null; video.srcObject = null; }
function closeScanner() { SC.on = false; stopStream(); scanEl.hidden = true; $('#scanHint').hidden = false; unlock(); renderAll(); }
$('#scanClose').onclick = closeScanner;
$('#scanShelf').onclick = e => popMenu(e.currentTarget, [...shelvesAll().filter(Boolean).map(s => ({label: s, on: S.addShelf === s, fn: () => { S.addShelf = s; LS.set('lib.addShelf', s); scanShelfLabel(); }})), {label: 'Nessuno scaffale', on: !S.addShelf, fn: () => { S.addShelf = ''; LS.set('lib.addShelf', ''); scanShelfLabel(); }}]);
$('#scanPhoto').onclick = () => $('#scanFile').click();
$('#scanFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const im = await blobImg(f); const n = await decodeImage(im); URL.revokeObjectURL(im.src); if (n) onScan(n); else logScan({k: 'nf', title: 'Nessun codice in questa foto', sub: 'Prova più da vicino'}); } catch {} });
function cropRect() {
  const vw = video.videoWidth, vh = video.videoHeight, vr = video.getBoundingClientRect(), fr = $('#frame').getBoundingClientRect();
  const k = Math.max(vr.width / vw, vr.height / vh), ox = (vr.width - vw * k) / 2, oy = (vr.height - vh * k) / 2;
  let x = (fr.left - vr.left - ox) / k, y = (fr.top - vr.top - oy) / k, w = fr.width / k, h = fr.height / k;
  x -= w * .1; y -= h * .25; w *= 1.2; h *= 1.5;
  x = Math.max(0, x); y = Math.max(0, y); w = Math.min(vw - x, w); h = Math.min(vh - y, h);
  return [x, y, w, h];
}
async function loop() {
  while (SC.on) {
    if (!SC.paused && video.readyState >= 2 && video.videoWidth) {
      try {
        const [x, y, w, h] = cropRect();
        for (const code of await SC.det(drawTo(video, x, y, w, h, 960, 0))) {
          const n = normIsbn(code);
          if (n) { onScan(n); break; }
          if (/^\d{13}$/.test(code) && code !== SC.last) { SC.last = code; SC.lastAt = Date.now(); logScan({k: 'nf', title: 'Questo codice non è un ISBN', sub: code}); beep(false); }
        }
      } catch (e) { console.warn(e); }
    }
    await sleep(140);
  }
}
function logScan(o) {
  const el = document.createElement('div'); el.className = 'slog ' + o.k;
  el.innerHTML = `${o.b ? `<span class="cbox">${cvHTML(o.b)}</span>` : ''}<span class="tx"><b>${esc(o.title)}</b><span>${esc(o.sub || '')}</span></span>${o.btn ? `<button type="button" class="tb">${esc(o.btn)}</button>` : ''}`;
  if (o.fn) el.querySelector('.tb').onclick = o.fn;
  $('#scanLog').prepend(el); return el;
}
async function onScan(isbn) {
  if (isbn === SC.last && Date.now() - SC.lastAt < 5000) return;
  SC.last = isbn; SC.lastAt = Date.now();
  $('#frame').classList.add('hit'); setTimeout(() => $('#frame').classList.remove('hit'), 350);
  const local = S.books.filter(b => b.isbn === isbn);
  if (local.length) { beep(true); return showDup(isbn, local); }
  beep(true);
  const row = logScan({k: '', title: `Cerco ${isbn}…`, sub: S.addShelf ? `in ${S.addShelf}` : ''});
  try {
    const r = await api.call('scanIsbn', {isbn, shelf: S.addShelf});
    if (r.status === 'added') { mergeBook(r.book); saveCache(); row.replaceWith(logScan({k: 'ok', b: S.byId.get(r.book.id), title: r.book.title, sub: `Aggiunto${S.addShelf ? ' in ' + S.addShelf : ''}`})); fillCover(S.byId.get(r.book.id)); }
    else if (r.status === 'duplicate') { row.remove(); r.books.forEach(mergeBook); showDup(isbn, S.books.filter(b => b.isbn === isbn)); }
    else { row.replaceWith(logScan({k: 'nf', title: `ISBN ${isbn} non trovato`, sub: 'Non è nei cataloghi', btn: 'Completa', fn: () => { closeScanner(); openAdd(); openReview({isbn, shelf: S.addShelf}, 'notfound'); }})); beep(false); }
  } catch (e) { row.replaceWith(logScan({k: 'nf', title: `Errore con ${isbn}`, sub: e.message || 'Riprova', btn: 'Riprova', fn: () => { SC.last = ''; onScan(isbn); }})); }
}
function showDup(isbn, books) {
  SC.paused = true;
  const c = $('#dupCard'), b0 = books[0], here = books.find(b => (b.shelf || '') === (S.addShelf || ''));
  const draw = () => {
    const list = S.books.filter(b => b.isbn === isbn);
    c.innerHTML = `<h3>Già in libreria</h3><p>${esc(b0.title)}${b0.author ? ' · ' + esc(b0.author) : ''}</p>
      <div class="group">${list.map(b => `<div class="row plain"><span>${esc(b.shelf || 'Senza scaffale')}</span><span class="stepper"><button type="button" data-d="-1" data-id="${esc(b.id)}"${b.copies <= 1 ? ' disabled' : ''} aria-label="Una copia in meno">−</button><button type="button" disabled style="font-size:16px;color:var(--label);width:40px">${b.copies}</button><button type="button" data-d="1" data-id="${esc(b.id)}" aria-label="Una copia in più">+</button></span></div>`).join('')}</div>
      <div class="btns" style="margin:0">${here ? '' : `<button type="button" class="bt gray" id="dupAdd">Aggiungi una copia${S.addShelf ? ' in ' + esc(S.addShelf) : ''}</button>`}<button type="button" class="bt fill" id="dupOk">Chiudi e continua</button></div>`;
    c.querySelectorAll('[data-d]').forEach(x => x.onclick = async () => { const b = S.byId.get(x.dataset.id); await act('updateBook', {id: b.id, patch: {copies: Math.max(1, b.copies + +x.dataset.d)}}).catch(() => {}); draw(); });
    $('#dupAdd', c)?.addEventListener('click', async () => { await act('addCopy', {id: b0.id, shelf: S.addShelf}, 'Copia aggiunta').catch(() => {}); close(); });
    $('#dupOk', c).onclick = close;
  };
  const close = () => { c.hidden = true; SC.paused = false; SC.lastAt = Date.now(); };
  draw(); c.hidden = false;
  logScan({k: 'dup', b: b0, title: b0.title, sub: 'Già in libreria'});
}

/* ---------- scaffali, collegamento, CSV ---------- */
function openShelves() {
  const draw = () => setModal({body: `<p class="sub" style="margin:0 4px 14px">Gli scaffali di casa: ogni libro ne ha uno.</p><div class="group">${shelvesAll().filter(Boolean).map(s => { const n = S.books.filter(b => b.shelf === s).length; return `<div class="row plain"><span>${esc(s)}</span><span class="rv">${plural(n, 'libro', 'libri')}</span>${!n && S.shelves.includes(s) ? `<button type="button" class="tb red" data-rm="${esc(s)}">Rimuovi</button>` : ''}</div>`; }).join('')}
    <form class="row" id="shF"><input name="n" placeholder="Nuovo scaffale (es. Libreria bianca - studio)" autocomplete="off" style="flex:1;border:0;background:none;outline:none;min-height:46px;font-size:17px"><button class="tb strong">Aggiungi</button></form></div>`});
  openModal({title: 'Scaffali', left: {label: 'Fine', fn: closeModal, strong: true}});
  draw();
  $('#mBody').onsubmit = async e => { if (e.target.id !== 'shF') return; e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return; await act('addShelf', {name: n}, `${n} aggiunto`).catch(() => {}); draw(); };
  $('#mBody').onclick = async e => { const r = e.target.closest('[data-rm]'); if (!r) return; await act('removeShelf', {name: r.dataset.rm}).catch(() => {}); draw(); };
}
function cfgLink() { const s = btoa(JSON.stringify({u: S.cfg.u, t: S.cfg.t})).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return location.origin + location.pathname + '#config=' + s; }
function openConnection() {
  openModal({title: 'Collegamento', left: {label: 'Fine', fn: closeModal, strong: true}, body: S.demo ? `<p class="sub" style="margin:0 4px 14px">Stai guardando libri d'esempio: niente viene salvato.</p><div class="group"><button type="button" class="row" id="cDisc">Collega il mio Google Sheet</button></div>` :
    `<div class="group"><div class="row plain"><span>Foglio</span><span class="rv ok">${S.offline ? 'Non raggiungibile' : 'Collegato'}</span></div><div class="row plain"><span>Persona</span><span class="rv">${esc(S.me || '—')}</span></div></div>
    <div class="group"><button type="button" class="row" id="cCopy">Copia il link per un altro dispositivo</button></div><p class="foot">Il link contiene la chiave per modificare il foglio: mandalo solo a chi vive in casa.</p>
    <div class="group"><button type="button" class="row red" id="cDisc">Scollega questo dispositivo</button></div>`});
  $('#cCopy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(cfgLink()); toast('Link copiato'); } catch { toast('Copia non riuscita'); } });
  $('#cDisc').onclick = () => { LS.del('lib.cfg'); LS.del('lib.cache'); S.cfg = null; S.demo = false; location.hash = ''; location.reload(); };
}
async function copyCsv() {
  const rows = [['Titolo', 'Sottotitolo', 'Autore', 'Editore', 'Anno', 'Lingua', 'ISBN', 'Scaffale', 'Copie', "Ce l'ha", 'Prestato a', 'Letto da']].concat(S.books.slice().sort((a, b) => (a._a + a._t).localeCompare(b._a + b._t)).map(b => [b.title, b.subtitle, b.author, b.publisher, b.year, b.lang, b.isbn, b.shelf, b.copies, b.heldBy, S.loanOf.get(b.id)?.borrowedBy || '', b.readBy.join(', ')]));
  const csv = rows.map(r => r.map(v => /[",\n;]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? '')).join(',')).join('\n');
  try { await navigator.clipboard.writeText(csv); toast('Elenco copiato: incollalo in un foglio di calcolo'); } catch { toast('Copia non riuscita'); }
}

/* ---------- toast ---------- */
let tt;
function toast(m, ms = 2600) {
  const t = $('#toast'); t.textContent = m; clearTimeout(tt);
  if (t.hidden) { t.hidden = false; if (!RM.matches) t.animate([{transform: 'translateY(-16px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: SPRING.duration, easing: SPRING.easing}); }
  tt = setTimeout(async () => { if (!RM.matches) await t.animate([{transform: 'none', opacity: 1}, {transform: 'translateY(-16px)', opacity: 0}], {duration: 260, easing: EXIT}).finished.catch(() => {}); t.hidden = true; }, ms);
}

/* ---------- tastiera ---------- */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!menu.hidden) { menu.hidden = true; return; } if (!scanEl.hidden) return closeScanner(); if (!modal.hidden) return closeModal(); if (D.open) return closeDetail(); }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  if (e.key === '/' && !typing && modal.hidden && !D.open && S.tab === 'libreria') { e.preventDefault(); $('#q')?.focus(); }
});

/* ---------- libri d'esempio ---------- */
const demo = (() => {
  const shelves = ['Soggiorno', 'Studio', 'Camera'], members = ['Anna', 'Marco', 'Giulia'];
  const raw = [['Il nome della rosa', 'Umberto Eco', 'Bompiani', '1980', 'Soggiorno', '', 'Anna, Marco'], ['Le città invisibili', 'Italo Calvino', 'Einaudi', '1972', 'Studio', '', 'Giulia'], ['Lessico famigliare', 'Natalia Ginzburg', 'Einaudi', '1963', 'Soggiorno', 'Anna', ''],
    ['Il sistema periodico', 'Primo Levi', 'Einaudi', '1975', 'Studio', '', 'Marco'], ['La Storia', 'Elsa Morante', 'Einaudi', '1974', 'Soggiorno', '', ''], ['Il Gattopardo', 'Giuseppe Tomasi di Lampedusa', 'Feltrinelli', '1958', 'Camera', '', 'Anna, Giulia'],
    ['Seta', 'Alessandro Baricco', 'Rizzoli', '1996', 'Camera', 'Giulia', 'Giulia'], ['Il deserto dei Tartari', 'Dino Buzzati', 'Mondadori', '1940', 'Studio', '', ''], ['Sostiene Pereira', 'Antonio Tabucchi', 'Feltrinelli', '1994', 'Soggiorno', '', 'Marco'],
    ['La luna e i falò', 'Cesare Pavese', 'Einaudi', '1950', 'Studio', '', ''], ['Le otto montagne', 'Paolo Cognetti', 'Einaudi', '2016', 'Camera', 'Marco', ''], ['Il giorno della civetta', 'Leonardo Sciascia', 'Einaudi', '1961', 'Studio', '', 'Anna'],
    ['Montedidio', 'Erri De Luca', 'Feltrinelli', '2001', 'Soggiorno', '', ''], ['Sette brevi lezioni di fisica', 'Carlo Rovelli', 'Adelphi', '2014', 'Studio', '', 'Marco, Giulia'], ['La forma dell\'acqua', 'Andrea Camilleri', 'Sellerio', '1994', 'Camera', '', '', 'Commissario Montalbano', '1'],
    ['Il cane di terracotta', 'Andrea Camilleri', 'Sellerio', '1996', 'Camera', '', '', 'Commissario Montalbano', '2'], ['L\'amica geniale', 'Elena Ferrante', 'e/o', '2011', 'Soggiorno', '', 'Anna', 'L\'amica geniale', '1'], ['Una questione privata', 'Beppe Fenoglio', 'Garzanti', '1963', 'Studio', '', '']];
  const db = {shelves: [...shelves], members: [...members], books: raw.map(([title, author, publisher, year, shelf, heldBy, readBy, series, seriesNo], i) => ({id: 'd' + i, isbn: '', title, subtitle: '', author, publisher, year, pages: '', lang: 'Italiano', subjects: '', series: series || '', seriesNo: seriesNo || '', shelf, copies: 1, heldBy, readBy: readBy ? readBy.split(', ') : [], notes: '', cover: '', added: `2026-0${1 + i % 9}-1${i % 9}`})),
    loans: [{id: 'p1', bookId: 'd4', title: 'La Storia', lentBy: 'Marco', borrowedBy: 'Luca', date: '2026-10-02', due: '2026-11-15', returned: '', notes: ''}, {id: 'p2', bookId: 'd9', title: 'La luna e i falò', lentBy: 'Anna', borrowedBy: 'Sara', date: '2026-11-28', due: '', returned: '', notes: 'Le piace Pavese'}]};
  const LOOK = {'9788854500570': {title: 'Shantaram', author: 'Gregory David Roberts', publisher: 'Neri Pozza', year: '2005', lang: 'Italiano', cover: ''}, '9791255022077': {title: 'L\'ombra della montagna', author: 'Gregory David Roberts', publisher: 'Neri Pozza', year: '2024', pages: 432, lang: 'Italiano', cover: ''},
    '9788806219352': {title: 'Se questo è un uomo', author: 'Primo Levi', publisher: 'Einaudi', year: '2014', pages: 219, lang: 'Italiano', cover: 'https://covers.openlibrary.org/b/id/12311586-L.jpg'}};
  const clone = o => JSON.parse(JSON.stringify(o)), id = p => p + Math.random().toString(36).slice(2, 8), find = i => { const b = db.books.find(x => x.id === i); if (!b) throw new Error('Libro non trovato'); return b; };
  return {
    load: async () => { await sleep(250); return clone(db); },
    lookup: async isbn => { await sleep(500); return LOOK[isbn] ? {...LOOK[isbn], isbn} : null; },
    call: async (a, p) => {
      await sleep(250);
      if (a === 'addBook') { const f = p.book; const same = f.isbn && db.books.find(b => b.isbn === f.isbn && b.shelf === (f.shelf || '')); if (same) { same.copies++; return {book: clone(same), bumped: true}; } const b = {copies: 1, readBy: [], heldBy: '', ...f, id: id('d'), added: today()}; db.books.push(b); return {book: clone(b)}; }
      if (a === 'scanIsbn') { const ex = db.books.filter(b => b.isbn === p.isbn); if (ex.length) return {status: 'duplicate', books: clone(ex)}; const m = LOOK[p.isbn]; if (!m) return {status: 'notfound', isbn: p.isbn}; const b = {copies: 1, readBy: [], heldBy: '', subtitle: '', subjects: '', series: '', seriesNo: '', notes: '', ...m, isbn: p.isbn, shelf: p.shelf, id: id('d'), added: today()}; db.books.push(b); return {status: 'added', book: clone(b)}; }
      if (a === 'addCopy') { const s = find(p.id), same = db.books.find(b => b.shelf === p.shelf && (s.isbn ? b.isbn === s.isbn : b.id === s.id)); if (same) { same.copies++; return {book: clone(same)}; } const b = {...clone(s), id: id('d'), shelf: p.shelf, copies: 1, heldBy: '', readBy: [], added: today()}; db.books.push(b); return {book: clone(b)}; }
      if (a === 'updateBook') { const b = find(p.id); Object.assign(b, p.patch); if (p.patch.copies) b.copies = Math.max(1, +p.patch.copies); return {book: clone(b)}; }
      if (a === 'deleteBook') { db.books = db.books.filter(b => b.id !== p.id); return {ok: true}; }
      if (a === 'setRead') { const b = find(p.id); b.readBy = b.readBy.filter(x => x !== p.member); if (p.read) b.readBy.push(p.member); return {book: clone(b)}; }
      if (a === 'lend') { const b = find(p.id); if (!p.borrowedBy) throw new Error('Scrivi a chi lo presti.'); b.heldBy = ''; const l = {id: id('p'), bookId: b.id, title: b.title, lentBy: p.lentBy, borrowedBy: p.borrowedBy, date: today(), due: p.due || '', returned: '', notes: p.notes || ''}; db.loans.push(l); return {loan: clone(l), book: clone(b)}; }
      if (a === 'returnLoan') { const l = db.loans.find(x => x.id === p.loanId); l.returned = today(); const b = db.books.find(x => x.id === l.bookId); if (b && p.shelf !== undefined) b.shelf = p.shelf; return {loan: clone(l), book: b ? clone(b) : null}; }
      if (a === 'addMember') { if (!db.members.includes(p.name)) db.members.push(p.name); return {members: [...db.members]}; }
      if (a === 'removeMember') { db.members = db.members.filter(x => x !== p.name); return {members: [...db.members]}; }
      if (a === 'addShelf') { if (!db.shelves.includes(p.name)) db.shelves.push(p.name); return {shelves: [...db.shelves]}; }
      if (a === 'removeShelf') { db.shelves = db.shelves.filter(x => x !== p.name); return {shelves: [...db.shelves]}; }
      throw new Error('Azione sconosciuta');
    },
  };
})();

/* ---------- avvio ---------- */
function readHashConfig() {
  const m = location.hash.match(/#config=([\w-]+)/); if (!m) return null;
  try { const j = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (/^https:\/\/script\.google(usercontent)?\.com\//.test(j.u) && j.t) return {u: j.u, t: j.t}; } catch {}
  return null;
}
function parseCfgInput(v) {
  v = v.trim(); const m = v.match(/#config=([\w-]+)/);
  if (m) { try { const j = JSON.parse(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))); if (/^https:\/\/script\.google\.com\//.test(j.u) && j.t) return {u: j.u, t: j.t}; } catch {} }
  const p = v.split(/\s+/); if (p.length === 2 && /^https:\/\/script\.google\.com\//.test(p[0])) return {u: p[0], t: p[1]};
  return null;
}
function startApp() {
  $('#onb').hidden = true; $('#app').hidden = false;
  const cache = !S.demo && LS.get('lib.cache', null);
  if (cache) { setData(cache); S.loaded = true; }
  setTab(S.tab);
  refresh(!!cache);
}
function boot() {
  const fromHash = readHashConfig();
  if (fromHash) { S.cfg = fromHash; LS.set('lib.cfg', fromHash); history.replaceState(null, '', location.pathname + location.search); setTimeout(() => toast('Libreria collegata'), 400); }
  if (new URLSearchParams(location.search).has('demo')) S.demo = true;
  if (S.cfg || S.demo) return startApp();
  $('#onb').hidden = false;
  $('#cfgForm').onsubmit = e => { e.preventDefault(); const c = parseCfgInput($('#cfgIn').value); if (!c) { const er = $('#cfgErr'); er.textContent = 'Non riconosco il link: copialo dal foglio, menu Libreria → Link per collegare l\'app.'; er.hidden = false; return; } S.cfg = c; LS.set('lib.cfg', c); startApp(); };
  $('#demoBtn').onclick = () => { S.demo = true; S.me = S.me || ''; startApp(); };
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (S.cfg || S.demo) && Date.now() - S.lastLoad > 60000 && !$('#app').hidden) refresh(true); });
addEventListener('online', () => { if (S.cfg) refresh(true); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
}
