/**
 * Libreria di casa — server su Google Apps Script.
 *
 * Questo script vive dentro il Google Sheet della libreria (Estensioni → Apps Script)
 * e fa da server per la web app https://filmauri.github.io/libreria/.
 * Istruzioni passo passo: https://github.com/filmauri/filmauri.github.io/tree/main/libreria
 *
 * Fogli usati (creati da "Libreria → Prepara il foglio"):
 *   Libri     un libro per riga (ogni copia su uno scaffale diverso ha la sua riga)
 *   Prestiti  un prestito per riga; "Restituito" vuoto = prestito in corso
 *   Persone   le persone di casa
 *   Scaffali  gli scaffali / le librerie di casa
 * Le colonne si riconoscono dal nome, quindi si possono riordinare a mano.
 */

const APP_URL = 'https://filmauri.github.io/libreria/';
const VERSION = 3;

const SPEC = {
  books: {name: 'Libri', cols: [
    ['id', 'ID'], ['isbn', 'ISBN'], ['title', 'Titolo'], ['subtitle', 'Sottotitolo'], ['author', 'Autore'],
    ['publisher', 'Editore'], ['year', 'Anno'], ['pages', 'Pagine'], ['lang', 'Lingua'], ['subjects', 'Argomenti'],
    ['series', 'Serie'], ['seriesNo', 'N. serie'], ['shelf', 'Scaffale'], ['copies', 'Copie'], ['heldBy', "Ce l'ha"],
    ['readBy', 'Letto da'], ['notes', 'Note'], ['cover', 'Copertina'], ['added', 'Aggiunto']]},
  loans: {name: 'Prestiti', cols: [
    ['id', 'ID'], ['bookId', 'ID libro'], ['title', 'Titolo'], ['lentBy', 'Prestato da'], ['borrowedBy', 'A chi'],
    ['date', 'Data'], ['due', 'Restituzione prevista'], ['returned', 'Restituito'], ['notes', 'Note']]},
  members: {name: 'Persone', cols: [['name', 'Nome']]},
  shelves: {name: 'Scaffali', cols: [['name', 'Nome']]},
};
const TEXT_COLS = ['ID', 'ISBN', 'ID libro', 'Data', 'Restituzione prevista', 'Restituito', 'Aggiunto', 'N. serie', 'Anno'];

/* ---------------- menu e preparazione ---------------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Libreria')
    .addItem('Prepara il foglio', 'setup')
    .addItem("Link per collegare l'app", 'showAppLink')
    .addToUi();
}

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SPEC).forEach(function (k) { ensureSheet_(ss, SPEC[k]); });
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('WRITE_TOKEN')) props.setProperty('WRITE_TOKEN', Utilities.getUuid().replace(/-/g, ''));
  props.setProperty('SPREADSHEET_ID', ss.getId());
  const first = ss.getSheetByName('Foglio1') || ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  try {
    SpreadsheetApp.getUi().alert('Foglio pronto.\n\nOra pubblica lo script: Distribuisci → Nuova distribuzione → tipo "App web", ' +
      'Esegui come "Me", Accesso "Chiunque", e copia l\'URL dell\'app web. Poi torna qui e usa Libreria → Link per collegare l\'app.');
  } catch (e) { /* eseguito dall'editor */ }
}

function showAppLink() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('WRITE_TOKEN');
  if (!token) { ui.alert('Prima usa Libreria → Prepara il foglio.'); return; }
  // L'URL si chiede a chi distribuisce: ScriptApp.getService().getUrl() a volte restituisce /dev o un indirizzo che non è quello della distribuzione.
  const url = props.getProperty('WEBAPP_URL') || '';
  const data = JSON.stringify({app: APP_URL, token: token, url: url}).replace(/</g, '\\u003c');
  const html = HtmlService.createHtmlOutput(
    '<div style="font:14px -apple-system,system-ui,sans-serif;line-height:1.45">' +
    '<p style="margin-top:0">Incolla l\'<b>URL dell\'app web</b> che hai copiato quando hai distribuito lo script (Distribuisci → Gestisci distribuzioni). Finisce con <code>/exec</code>.</p>' +
    '<input id="u" style="width:100%;box-sizing:border-box;font:13px monospace;padding:6px" placeholder="https://script.google.com/macros/s/…/exec">' +
    '<p id="e" style="color:#c5221f;min-height:1.2em;margin:6px 0"></p>' +
    '<p style="margin:0 0 4px">Apri questo link su ogni telefono o computer di casa:</p>' +
    '<textarea id="l" readonly style="width:100%;box-sizing:border-box;height:84px;font:12px monospace" onclick="this.select()"></textarea>' +
    '<p><a id="a" target="_blank" style="visibility:hidden">Apri la libreria</a></p>' +
    '<p style="color:#777;margin-bottom:0">Il link contiene la chiave che permette di modificare il foglio: mandalo solo a chi vive in casa.</p></div>' +
    '<script>var D=' + data + ',saved=D.url,u=document.getElementById("u"),e=document.getElementById("e"),l=document.getElementById("l"),a=document.getElementById("a");' +
    'function b64(s){return btoa(unescape(encodeURIComponent(s))).replace(/\\+/g,"-").replace(/\\//g,"_").replace(/=+$/,"");}' +
    'function upd(){var v=u.value.trim(),ok=/^https:\\/\\/script\\.google\\.com\\/(a\\/macros\\/[^\\/]+\\/|macros\\/)s\\/[\\w-]+\\/exec$/.test(v);' +
    'e.textContent=v&&!ok?"Deve iniziare con https://script.google.com/ e finire con /exec (non /dev).":"";' +
    'var link=ok?D.app+"#config="+b64(JSON.stringify({u:v,t:D.token})):"";l.value=link;a.href=link||"#";a.style.visibility=ok?"visible":"hidden";' +
    'if(ok&&v!==saved){saved=v;try{google.script.run.saveWebAppUrl(v);}catch(x){}}}' +
    'u.value=D.url;u.oninput=upd;upd();</script>')
    .setWidth(480).setHeight(380);
  ui.showModalDialog(html, "Collega l'app");
}

function saveWebAppUrl(url) {
  if (/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+\/|macros\/)s\/[\w-]+\/exec$/.test(String(url))) {
    PropertiesService.getScriptProperties().setProperty('WEBAPP_URL', String(url));
  }
}

function ensureSheet_(ss, spec) {
  let sh = ss.getSheetByName(spec.name);
  if (!sh) sh = ss.insertSheet(spec.name);
  const lastCol = Math.max(1, sh.getLastColumn());
  const header = sh.getLastRow() ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  const have = header.map(norm_);
  let next = header.filter(function (h) { return h; }).length;
  spec.cols.forEach(function (c) {
    if (have.indexOf(norm_(c[1])) < 0) { next++; sh.getRange(1, next).setValue(c[1]); }
  });
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, sh.getLastColumn()).setFontWeight('bold');
  const map = colMap_(sh, spec);
  TEXT_COLS.forEach(function (label) {
    const c = spec.cols.filter(function (x) { return x[1] === label; })[0];
    if (c && map[c[0]] !== undefined) sh.getRange(2, map[c[0]] + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('@');
  });
  return sh;
}

/* ---------------- web app ---------------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.action === 'ping') return json_({ok: true, version: VERSION});
    auth_(p.token);
    if (p.action === 'lookup') return json_({result: lookupIsbn_(isbn13_(p.isbn))});
    return json_(readAll_());
  } catch (err) {
    return json_({error: String(err && err.message || err)});
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (x) { return json_({error: 'Richiesta non valida'}); }
  try {
    auth_(body.token);
    const lock = LockService.getScriptLock();
    lock.waitLock(25000);
    try { return json_(dispatch_(body)); } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({error: String(err && err.message || err)});
  }
}

function auth_(token) {
  const want = PropertiesService.getScriptProperties().getProperty('WRITE_TOKEN');
  if (!want || String(token || '') !== want) throw new Error('Chiave non valida: ricollega l\'app con il link dal foglio.');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function dispatch_(b) {
  const ss = book_();
  switch (b.action) {
    case 'addBook': return addBook_(ss, b);
    case 'scanIsbn': return scanIsbn_(ss, b);
    case 'addCopy': return addCopy_(ss, b);
    case 'updateBook': return {book: updateBook_(ss, b.id, b.patch || {})};
    case 'deleteBook': return deleteBook_(ss, b.id);
    case 'setRead': return setRead_(ss, b);
    case 'lend': return lend_(ss, b);
    case 'returnLoan': return returnLoan_(ss, b);
    case 'addMember': return {members: addName_(ss, SPEC.members, b.name)};
    case 'removeMember': return {members: removeName_(ss, SPEC.members, b.name)};
    case 'addShelf': return {shelves: addName_(ss, SPEC.shelves, b.name)};
    case 'removeShelf': return {shelves: removeName_(ss, SPEC.shelves, b.name)};
    default: throw new Error('Azione sconosciuta: ' + b.action);
  }
}

/* ---------------- lettura ---------------- */

function book_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const ss = SpreadsheetApp.getActive();
  if (!ss) throw new Error('Foglio non trovato: usa Libreria → Prepara il foglio.');
  return ss;
}

function readAll_() {
  const ss = book_();
  return {
    books: table_(ss, SPEC.books, true).rows.map(function (r) { return toBook_(r.obj); }),
    loans: table_(ss, SPEC.loans, true).rows.map(function (r) { return toLoan_(r.obj); }),
    members: table_(ss, SPEC.members).rows.map(function (r) { return str_(r.obj.name); }).filter(String),
    shelves: table_(ss, SPEC.shelves).rows.map(function (r) { return str_(r.obj.name); }).filter(String),
    updatedAt: new Date().toISOString(),
    version: VERSION,
  };
}

function table_(ss, spec, withIds) {
  const sh = ss.getSheetByName(spec.name) || ensureSheet_(ss, spec);
  const values = sh.getDataRange().getValues();
  const map = colMap_(sh, spec, values[0]);
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row.some(function (v) { return v !== '' && v !== null; })) continue;
    const obj = {};
    spec.cols.forEach(function (c) { obj[c[0]] = map[c[0]] === undefined ? '' : row[map[c[0]]]; });
    if (withIds && !str_(obj.id) && map.id !== undefined) {
      obj.id = newId_(spec === SPEC.loans ? 'P' : 'L');
      sh.getRange(i + 1, map.id + 1).setValue(obj.id);
    }
    rows.push({n: i + 1, obj: obj, raw: row});
  }
  return {sh: sh, map: map, rows: rows, width: values[0].length};
}

function colMap_(sh, spec, headerRow) {
  const header = headerRow || sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  const norm = header.map(norm_);
  const map = {};
  spec.cols.forEach(function (c) { const i = norm.indexOf(norm_(c[1])); if (i >= 0) map[c[0]] = i; });
  return map;
}

function toBook_(o) {
  return {
    id: str_(o.id), isbn: str_(o.isbn).replace(/[^0-9X]/gi, ''), title: str_(o.title), subtitle: str_(o.subtitle), author: str_(o.author),
    publisher: str_(o.publisher), year: str_(o.year), pages: num_(o.pages), lang: str_(o.lang), subjects: str_(o.subjects),
    series: str_(o.series), seriesNo: str_(o.seriesNo), shelf: str_(o.shelf), copies: num_(o.copies) || 1, heldBy: str_(o.heldBy),
    readBy: str_(o.readBy).split(/\s*[,;]\s*/).filter(String), notes: str_(o.notes), cover: str_(o.cover), added: day_(o.added),
  };
}

function toLoan_(o) {
  return {id: str_(o.id), bookId: str_(o.bookId), title: str_(o.title), lentBy: str_(o.lentBy), borrowedBy: str_(o.borrowedBy),
    date: day_(o.date), due: day_(o.due), returned: day_(o.returned), notes: str_(o.notes)};
}

/* ---------------- scrittura ---------------- */

function fromBook_(b) {
  const o = {};
  SPEC.books.cols.forEach(function (c) { if (b[c[0]] !== undefined) o[c[0]] = b[c[0]]; });
  if (Array.isArray(o.readBy)) o.readBy = o.readBy.join(', ');
  return o;
}

function append_(t, spec, obj) {
  const row = new Array(Math.max(t.width, 1)).fill('');
  Object.keys(obj).forEach(function (k) { if (t.map[k] !== undefined) row[t.map[k]] = obj[k] === null ? '' : obj[k]; });
  t.sh.appendRow(row);
  const n = t.sh.getLastRow();
  if (t.map.isbn !== undefined && obj.isbn) t.sh.getRange(n, t.map.isbn + 1).setNumberFormat('@').setValue(obj.isbn);
  return n;
}

function write_(t, rowNum, patch) {
  Object.keys(patch).forEach(function (k) {
    if (t.map[k] === undefined) return;
    const cell = t.sh.getRange(rowNum, t.map[k] + 1);
    if (k === 'isbn' || k === 'id') cell.setNumberFormat('@');
    cell.setValue(patch[k] === null || patch[k] === undefined ? '' : patch[k]);
  });
}

function findBook_(t, id) {
  const r = t.rows.filter(function (x) { return str_(x.obj.id) === String(id); })[0];
  if (!r) throw new Error('Libro non trovato (forse è stato modificato da un altro dispositivo): aggiorna la pagina.');
  return r;
}

const EDITABLE = ['isbn', 'title', 'subtitle', 'author', 'publisher', 'year', 'pages', 'lang', 'subjects', 'series', 'seriesNo',
  'shelf', 'copies', 'heldBy', 'readBy', 'notes', 'cover'];

function clean_(fields) {
  const o = {};
  EDITABLE.forEach(function (k) {
    if (fields[k] === undefined) return;
    let v = fields[k];
    if (k === 'readBy') v = (Array.isArray(v) ? v : String(v).split(',')).map(str_).filter(String).join(', ');
    else if (k === 'copies') v = Math.max(1, Math.min(99, parseInt(v, 10) || 1));
    else if (k === 'pages') v = parseInt(v, 10) || '';
    else if (k === 'isbn') v = isbn13_(v) || String(v).replace(/[^0-9X]/gi, '');
    else v = String(v === null ? '' : v).trim().slice(0, 500);
    o[k] = v;
  });
  return o;
}

function addBook_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const f = clean_(b.book || {});
  if (f.isbn && !f.title) { const m = lookupIsbn_(f.isbn); if (m) Object.keys(m).forEach(function (k) { if (!f[k] && EDITABLE.indexOf(k) >= 0) f[k] = m[k]; }); }
  if (!f.title) throw new Error('Serve almeno il titolo.');
  if (f.isbn) {
    const same = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === f.isbn && str_(r.obj.shelf) === (f.shelf || ''); })[0];
    if (same) {
      write_(t, same.n, {copies: (num_(same.obj.copies) || 1) + 1});
      return {book: toBook_(Object.assign({}, same.obj, {copies: (num_(same.obj.copies) || 1) + 1})), bumped: true};
    }
  }
  const obj = Object.assign({copies: 1}, f, {id: newId_('L'), added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {book: toBook_(obj)};
}

function scanIsbn_(ss, b) {
  const isbn = isbn13_(b.isbn);
  if (!isbn) throw new Error('ISBN non valido.');
  const t = table_(ss, SPEC.books, true);
  const existing = t.rows.filter(function (r) { return isbn13_(r.obj.isbn) === isbn; }).map(function (r) { return toBook_(r.obj); });
  if (existing.length && !b.force) return {status: 'duplicate', isbn: isbn, books: existing};
  const m = lookupIsbn_(isbn);
  if (!m) return {status: 'notfound', isbn: isbn};
  const f = clean_(m);
  const obj = Object.assign({copies: 1}, f, {isbn: isbn, shelf: str_(b.shelf), id: newId_('L'), added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {status: 'added', book: toBook_(obj)};
}

function addCopy_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const src = findBook_(t, b.id).obj, shelf = str_(b.shelf);
  const same = t.rows.filter(function (r) {
    if (str_(r.obj.shelf) !== shelf) return false;
    return src.isbn ? isbn13_(r.obj.isbn) === isbn13_(src.isbn) : str_(r.obj.id) === str_(src.id);
  })[0];
  if (same) {
    const copies = (num_(same.obj.copies) || 1) + 1;
    write_(t, same.n, {copies: copies});
    return {book: toBook_(Object.assign({}, same.obj, {copies: copies}))};
  }
  const obj = Object.assign({}, toBook_(src), {id: newId_('L'), shelf: shelf, copies: 1, heldBy: '', readBy: [], added: today_()});
  append_(t, SPEC.books, fromBook_(obj));
  return {book: toBook_(fromBook_(obj))};
}

function updateBook_(ss, id, patch) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, id);
  const f = clean_(patch);
  write_(t, r.n, f);
  return toBook_(Object.assign({}, r.obj, f));
}

function deleteBook_(ss, id) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, id);
  const loans = table_(ss, SPEC.loans, true);
  if (loans.rows.some(function (l) { return str_(l.obj.bookId) === String(id) && !day_(l.obj.returned); })) throw new Error('Il libro è in prestito: segna prima la restituzione.');
  t.sh.deleteRow(r.n);
  return {ok: true, id: id};
}

function setRead_(ss, b) {
  const t = table_(ss, SPEC.books, true);
  const r = findBook_(t, b.id);
  const who = str_(b.member);
  let list = str_(r.obj.readBy).split(/\s*[,;]\s*/).filter(String).filter(function (x) { return x !== who; });
  if (b.read) list.push(who);
  const members = table_(ss, SPEC.members).rows.map(function (x) { return str_(x.obj.name); });
  list.sort(function (a, c) { return members.indexOf(a) - members.indexOf(c); });
  write_(t, r.n, {readBy: list.join(', ')});
  return {book: toBook_(Object.assign({}, r.obj, {readBy: list.join(', ')}))};
}

function lend_(ss, b) {
  const books = table_(ss, SPEC.books, true);
  const r = findBook_(books, b.id);
  const loans = table_(ss, SPEC.loans, true);
  if (loans.rows.some(function (l) { return str_(l.obj.bookId) === String(b.id) && !day_(l.obj.returned); })) throw new Error('Questo libro risulta già in prestito.');
  if (!str_(b.borrowedBy)) throw new Error('Scrivi a chi lo presti.');
  const loan = {id: newId_('P'), bookId: str_(b.id), title: str_(r.obj.title), lentBy: str_(b.lentBy), borrowedBy: str_(b.borrowedBy),
    date: today_(), due: day_(b.due), returned: '', notes: str_(b.notes)};
  append_(loans, SPEC.loans, loan);
  write_(books, r.n, {heldBy: ''});
  return {loan: toLoan_(loan), book: toBook_(Object.assign({}, r.obj, {heldBy: ''}))};
}

function returnLoan_(ss, b) {
  const loans = table_(ss, SPEC.loans, true);
  const l = loans.rows.filter(function (x) { return str_(x.obj.id) === String(b.loanId); })[0];
  if (!l) throw new Error('Prestito non trovato: aggiorna la pagina.');
  write_(loans, l.n, {returned: today_()});
  let book = null;
  const books = table_(ss, SPEC.books, true);
  const r = books.rows.filter(function (x) { return str_(x.obj.id) === str_(l.obj.bookId); })[0];
  if (r) {
    const patch = {};
    if (b.shelf !== undefined && str_(b.shelf) !== str_(r.obj.shelf)) patch.shelf = str_(b.shelf);
    write_(books, r.n, patch);
    book = toBook_(Object.assign({}, r.obj, patch));
  } else if (b.shelf !== undefined) {
    const obj = {id: newId_('L'), title: str_(l.obj.title), shelf: str_(b.shelf), copies: 1, added: today_()};
    append_(books, SPEC.books, obj);
    book = toBook_(obj);
    write_(loans, l.n, {bookId: obj.id});
  }
  return {loan: toLoan_(Object.assign({}, l.obj, {returned: today_()}, book ? {bookId: book.id} : {})), book: book};
}

function addName_(ss, spec, name) {
  name = str_(name).slice(0, 60);
  const t = table_(ss, spec);
  const names = t.rows.map(function (r) { return str_(r.obj.name); });
  if (name && names.indexOf(name) < 0) { append_(t, spec, {name: name}); names.push(name); }
  return names;
}

function removeName_(ss, spec, name) {
  const t = table_(ss, spec);
  const r = t.rows.filter(function (x) { return str_(x.obj.name) === str_(name); })[0];
  if (r) t.sh.deleteRow(r.n);
  return t.rows.map(function (x) { return str_(x.obj.name); }).filter(function (x) { return x !== str_(name); });
}

/* ---------------- ricerca ISBN: SBN → Open Library → Google Books ---------------- */

function lookupIsbn_(isbn) {
  if (!isbn) return null;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('isbn3:' + isbn);
  if (hit) return JSON.parse(hit) || null;
  let meta = sbn_(isbn);
  const ol = openLibrary_(isbn);
  if (!meta && ol) meta = ol;
  else if (meta && ol) Object.keys(ol).forEach(function (k) { if (!meta[k] && ol[k]) meta[k] = ol[k]; });
  let g = null;
  if (!meta || !meta.pages) g = googleBooks_(isbn);
  if (!meta && g) meta = g;
  else if (meta && g) Object.keys(g).forEach(function (k) { if (!meta[k] && g[k]) meta[k] = g[k]; });
  if (!meta || !meta.title) { cache.put('isbn3:' + isbn, 'null', 3600); return null; }
  if (!meta.lang) meta.lang = langFromIsbn_(isbn);
  meta.cover = coverFor_(isbn, [ol && ol.cover, g && g.cover]);
  meta.isbn = isbn;
  cache.put('isbn3:' + isbn, JSON.stringify(meta), 21600);
  return meta;
}

function fetchJson_(url) {
  try {
    const r = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: {Accept: 'application/json'}});
    if (r.getResponseCode() !== 200) return null;
    return JSON.parse(r.getContentText());
  } catch (e) { return null; }
}

function sbn_(isbn) {
  const d = fetchJson_('https://opac.sbn.it/opacmobilegw/search.json?isbn=' + isbn);
  const recs = d && d.briefRecords;
  if (!recs || !recs.length) return null;
  const best = recs.filter(function (r) { return r.autorePrincipale && r.titolo; })[0] || recs[0];
  // SBN scrive gli articoli elisi con uno spazio ("L' ombra"): lo togliamo
  const full = String(best.titolo || '').replace(/^['"]+/, '').replace(/\s+/g, ' ').replace(/(^|[\s(])([A-Za-zÀ-ÿ]{1,5})['’] (?=[A-Za-zÀ-ÿ])/g, "$1$2'").trim();
  if (!full) return null;
  const parts = full.split(' / ');
  let title = parts[0].trim(), subtitle = '';
  const colon = title.indexOf(' : ');
  if (colon > 0) { subtitle = title.slice(colon + 3).trim(); title = title.slice(0, colon).trim(); }
  const resp = (parts[1] || '').split(';')[0].trim();
  const years = recs.map(function (r) { const m = String(r.pubblicazione || '').match(/\b(1[5-9]\d\d|20\d\d)\b/); return m ? +m[1] : 0; }).filter(Boolean);
  const pub = String(best.pubblicazione || '');
  const k = pub.indexOf(':');
  const publisher = k >= 0 ? pub.slice(k + 1).split(',')[0].replace(/[\[\]]/g, '').trim() : '';
  let lang = '', subjects = [];
  (d.facetRecords || []).forEach(function (f) {
    if (f.facetName === 'lingua' && f.facetValues && f.facetValues[0]) lang = langName_(f.facetValues[0][0]);
    if (f.facetName === 'soggettof' && f.facetValues) subjects = f.facetValues.map(function (v) { return str_(v[0]); }).filter(String).slice(0, 6);
  });
  return {
    title: cap_(title), subtitle: subtitle, author: best.autorePrincipale ? flipNames_(best.autorePrincipale) : resp,
    publisher: publisher, year: years.length ? String(Math.min.apply(null, years)) : '', lang: lang,
    subjects: subjects.map(cap_).join(', '),
  };
}

function openLibrary_(isbn) {
  const d = fetchJson_('https://openlibrary.org/api/books?bibkeys=ISBN:' + isbn + '&format=json&jscmd=data');
  const o = d && d['ISBN:' + isbn];
  if (!o || !o.title) return null;
  return {
    title: str_(o.title), subtitle: str_(o.subtitle), author: (o.authors || []).map(function (a) { return str_(a.name); }).filter(String).join(', '),
    publisher: o.publishers && o.publishers[0] ? str_(o.publishers[0].name) : '', year: (String(o.publish_date || '').match(/\d{4}/) || [''])[0],
    pages: o.number_of_pages || '', subjects: (o.subjects || []).slice(0, 5).map(function (s) { return str_(s.name); }).join(', '),
    cover: o.cover && o.cover.large ? String(o.cover.large).replace('http://', 'https://') : '',
  };
}

function googleBooks_(isbn) {
  const key = PropertiesService.getScriptProperties().getProperty('GOOGLE_BOOKS_API_KEY');
  const d = fetchJson_('https://www.googleapis.com/books/v1/volumes?q=isbn:' + isbn + (key ? '&key=' + encodeURIComponent(key) : ''));
  const v = d && d.items && d.items[0] && d.items[0].volumeInfo;
  if (!v || !v.title) return null;
  const ids = (v.industryIdentifiers || []).map(function (x) { return isbn13_(x.identifier); });
  if (ids.length && ids.indexOf(isbn) < 0) return null;
  const th = v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail);
  return {
    title: str_(v.title), subtitle: str_(v.subtitle), author: (v.authors || []).join(', '), publisher: str_(v.publisher),
    year: (String(v.publishedDate || '').match(/\d{4}/) || [''])[0], pages: v.pageCount || '', lang: langName_(v.language),
    cover: th ? String(th).replace('http://', 'https://').replace('&edge=curl', '') : '',
  };
}

function coverFor_(isbn, extra) {
  const urls = ['https://covers.openlibrary.org/b/isbn/' + isbn + '-L.jpg?default=false'].concat(extra.filter(String));
  const ten = isbn10_(isbn);
  if (ten) urls.push('https://images-na.ssl-images-amazon.com/images/P/' + ten + '.01.LZZZZZZZ.jpg');
  const google = 'https://books.google.com/books/content?vid=ISBN' + isbn + '&printsec=frontcover&img=1&zoom=1&fife=w600';
  urls.push(google);
  for (let i = 0; i < urls.length; i++) {
    try {
      const r = UrlFetchApp.fetch(urls[i], {muteHttpExceptions: true, followRedirects: true});
      const type = String(r.getHeaders()['Content-Type'] || r.getHeaders()['content-type'] || '');
      if (r.getResponseCode() !== 200 || type.indexOf('image') !== 0) continue;
      const bytes = r.getContent();
      if (bytes.length < 1500) continue; // Amazon risponde con una gif 1×1 quando non ha la copertina
      if (urls[i] === google) {
        // senza copertina Google manda il disegno "immagine non disponibile", più largo di una copertina vera
        const size = imgSize_(bytes);
        if (!size || size.h < size.w * 1.33) continue;
      }
      return urls[i];
    } catch (e) { /* prova il successivo */ }
  }
  return '';
}

function imgSize_(b) {
  const u = function (i) { return b[i] & 255; };
  if (b.length > 24 && u(0) === 0x89 && u(1) === 0x50) return {w: u(16) * 16777216 + (u(17) << 16) + (u(18) << 8) + u(19), h: u(20) * 16777216 + (u(21) << 16) + (u(22) << 8) + u(23)};
  if (b.length > 10 && u(0) === 0x47 && u(1) === 0x49) return {w: u(6) + (u(7) << 8), h: u(8) + (u(9) << 8)};
  if (u(0) === 0xFF && u(1) === 0xD8) {
    let i = 2;
    while (i + 8 < b.length) {
      if (u(i) !== 0xFF) { i++; continue; }
      const m = u(i + 1);
      if (m === 0xFF) { i++; continue; }
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return {h: (u(i + 5) << 8) + u(i + 6), w: (u(i + 7) << 8) + u(i + 8)};
      if (m === 0x01 || (m >= 0xD0 && m <= 0xD9)) { i += 2; continue; }
      i += 2 + (u(i + 2) << 8) + u(i + 3);
    }
  }
  return null;
}

function isbn10_(isbn) {
  if (!/^978\d{10}$/.test(isbn)) return '';
  const c = isbn.slice(3, 12);
  let s = 0; for (let i = 0; i < 9; i++) s += (10 - i) * +c[i];
  const d = (11 - s % 11) % 11;
  return c + (d === 10 ? 'X' : String(d));
}

/* ---------------- utilità ---------------- */

function str_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v).trim();
}
function num_(v) { const n = parseInt(v, 10); return isFinite(n) && n > 0 ? n : 0; }
function norm_(s) { return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(); }
function newId_(prefix) { return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 9); }
function today_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function day_(v) {
  if (!v) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return '';
}
function cap_(s) { s = str_(s); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function flipNames_(raw) {
  return String(raw).split(';').map(function (p) {
    p = p.trim(); const i = p.indexOf(',');
    return i > 0 ? (p.slice(i + 1).trim() + ' ' + p.slice(0, i).trim()).trim() : p;
  }).filter(String).join(', ');
}
function langName_(v) {
  const k = String(v || '').toLowerCase().trim();
  const m = {ita: 'Italiano', it: 'Italiano', italiano: 'Italiano', eng: 'Inglese', en: 'Inglese', inglese: 'Inglese', fre: 'Francese', fra: 'Francese', fr: 'Francese', francese: 'Francese',
    ger: 'Tedesco', deu: 'Tedesco', de: 'Tedesco', tedesco: 'Tedesco', spa: 'Spagnolo', es: 'Spagnolo', spagnolo: 'Spagnolo', lat: 'Latino', la: 'Latino', latino: 'Latino'};
  return m[k] || cap_(k);
}
function langFromIsbn_(isbn) {
  if (/^97888|^97912/.test(isbn)) return 'Italiano';
  if (/^978[01]/.test(isbn)) return 'Inglese';
  if (/^9782/.test(isbn)) return 'Francese';
  if (/^9783/.test(isbn)) return 'Tedesco';
  if (/^97884/.test(isbn)) return 'Spagnolo';
  return '';
}
function isbn13_(raw) {
  const d = String(raw || '').toUpperCase().replace(/[^0-9X]/g, '');
  if (d.length === 13 && /^97[89]\d{10}$/.test(d)) {
    let s = 0; for (let i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1);
    return (10 - s % 10) % 10 === +d[12] ? d : '';
  }
  if (d.length === 10 && /^\d{9}[\dX]$/.test(d)) {
    let s = 0; for (let i = 0; i < 10; i++) s += (d[i] === 'X' ? 10 : +d[i]) * (10 - i);
    if (s % 11) return '';
    const c = '978' + d.slice(0, 9); let u = 0; for (let i = 0; i < 12; i++) u += +c[i] * (i % 2 ? 3 : 1);
    return c + (10 - u % 10) % 10;
  }
  return '';
}
