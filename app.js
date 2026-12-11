/* AVE Rechnung – alle Daten bleiben lokal auf dem Gerät (localStorage). */
'use strict';

const APP_VERSION = '1.0.2';
const STORE_KEY = 'ave.v1';
const FORM_KEY = 'ave.form';
const PENDING_KEY = 'ave.pendingDraft';
const GRAPH_SCOPES = ['Mail.ReadWrite'];

/* ---------- Standardwerte (aus der Muster-Rechnung) ---------- */
const DEFAULT_SERVICES = [
  ['Fahrzeugaufbereitung / Reinigungsleistung gemäß Vereinbarung', 100],
  ['Komplettaufbereitung innen & außen', 200],
  ['Zusätzliche Leistung: Kratzer größtenteils entfernt, wie vereinbart', 50],
  ['Zusätzliche Leistung: Kratzerentfernung gemäß Vereinbarung.', 50],
  ['Innenraumreinigung', 80],
  ['Außenwäsche (Handwäsche)', 40],
  ['Zusätzliche Leistung: Kratzerentfernung durch Politur, wie vereinbart', 50],
  ['Lackpolitur', 150],
  ['Lackversiegelung', 120],
  ['Polster- / Teppichreinigung (Shampoonieren)', 60],
  ['Lederreinigung und -pflege', 60],
  ['Motorraumreinigung', 40],
  ['Felgenreinigung', 30],
  ['Scheinwerferaufbereitung', 50],
  ['Geruchsneutralisation (Ozonbehandlung)', 50],
  ['Tierhaarentfernung', 30],
];

const COMPANY_FIELDS = [
  ['name', 'Firmenname'],
  ['owner', 'Inhaber'],
  ['street', 'Straße'],
  ['city', 'PLZ Ort'],
  ['email', 'E-Mail'],
  ['phone', 'Telefon'],
  ['bankOwner', 'Kontoinhaber'],
  ['iban', 'IBAN'],
  ['bic', 'BIC'],
  ['taxNo', 'Steuernummer'],
  ['taxOffice', 'Finanzamt'],
];

function defaultState() {
  return {
    services: DEFAULT_SERVICES.map(([name, price]) => ({ id: uid(), name, price })),
    customers: [],
    counters: {},
    invoices: [],
    discountNames: ['Arbeitskollegen Bonus', 'Stammkunden-Rabatt'],
    company: {
      name: 'AVE Detail',
      owner: 'Ahmad Valoura El Zein',
      street: 'Ziethenweg 46',
      city: '27755 Delmenhorst',
      email: 'avedetail@outlook.de',
      phone: '0174 / 46 85 064',
      bankOwner: 'Ahmad Valoura El Zein',
      iban: 'DE61 2004 1155 0584 7934 00',
      bic: 'COBBADEHD055',
      taxNo: '57/145/11669',
      taxOffice: 'Finanzamt Delmenhorst',
    },
    texts: {
      transfer: 'Gemäß § 19 UStG wird keine Umsatzsteuer ausgewiesen. Bitte begleichen Sie den Rechnungsbetrag innerhalb von 14 Tagen nach Rechnungseingang ohne Abzug und geben Sie für eine eindeutige Zuordnung die Rechnungsnummer im Verwendungszweck an.',
      cash: 'Gemäß § 19 UStG wird keine Umsatzsteuer ausgewiesen. Der Rechnungsbetrag wurde dankend in bar erhalten.',
      thanks: 'Vielen Dank für Ihr Vertrauen. Ich wünsche Ihnen weiterhin eine saubere und gute Fahrt.',
    },
    mail: {
      subject: 'Rechnung AVE Detail | {Rechnungsnummer}',
      body: 'Hallo {Anrede},\n\nvielen Dank für Ihren Auftrag und das entgegengebrachte Vertrauen.\n\nIm Anhang finden Sie die Rechnung Nr. {Rechnungsnummer} als PDF-Datei.\nMit freundlichen Grüßen\n\nAhmad Valoura El Zein\nInhaber | AVE Detail\n\n🚗 Fahrzeugaufbereitung & Detailing\n📞 +49 174 / 46 85 064\n📧 avedetail@outlook.de\n📍 Ziethenweg 46, 27755 Delmenhorst\n\nGemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).\nAhmad Valoura El Zein · Steuernummer: 57/145/11669\nIBAN: DE61 2004 1155 0584 7934 00 · Finanzamt Delmenhorst\nBIC: COBBADEHD055',
    },
    logo: null, // null = Standard-Logo (logo.png)
    graph: { clientId: '', auto: true },
  };
}

/* ---------- Hilfsfunktionen ---------- */
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const num2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function fmtEur(n) { return eur.format(round2(n)).replace(/\s/g, ' ').replace(/\u2212/g, '-'); }
function fmtNum(n) { return num2.format(round2(n)).replace(/\s/g, ' '); }
function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function parseDe(v) {
  if (typeof v === 'number') return v;
  let s = String(v || '').trim().replace(/[€\s]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
}
function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function deDate(iso) { const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; }
function monthKey(iso) { const [y, m] = iso.split('-'); return `${m}.${y}`; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), ms);
}
function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

/* ---------- Speicher ---------- */
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { S = null; }
  const d = defaultState();
  if (!S) { S = d; save(); return; }
  for (const k of Object.keys(d)) if (S[k] === undefined) S[k] = d[k];
  S.company = { ...d.company, ...S.company };
  S.texts = { ...d.texts, ...S.texts };
  S.mail = { ...d.mail, ...S.mail };
  if (S.mail.subject === 'Ihre Rechnung {Rechnungsnummer} – AVE Detail') S.mail = d.mail; // alte Standard-Vorlage ersetzen
  S.graph = { ...d.graph, ...S.graph };
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { alert('Speichern fehlgeschlagen – Speicher voll? Bitte Datensicherung machen und alte Rechnungen löschen.\n' + e.message); }
}

/* ---------- Logo ---------- */
let logoForPdf = null; // JPEG-DataURL
function currentLogoSrc() { return S.logo || 'logo.png'; }
function prepareLogo() {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 420;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 420, 420);
      const s = Math.min(420 / img.width, 420 / img.height);
      const w = img.width * s, h = img.height * s;
      g.drawImage(img, (420 - w) / 2, (420 - h) / 2, w, h);
      logoForPdf = c.toDataURL('image/jpeg', 0.9); res();
    };
    img.onerror = () => { logoForPdf = null; res(); };
    img.src = currentLogoSrc();
  });
}
function refreshLogoImgs() { $('#topLogo').src = currentLogoSrc(); $('#logoPreview').src = currentLogoSrc(); }

/* ---------- Formular ---------- */
let form; // {date, no, noManual, customer:{}, items:[], pay}
function emptyForm() {
  return {
    date: todayIso(), no: '', noManual: false,
    customer: { name: '', addr: '', plate: '', model: '', mail: '', greet: '' },
    items: [newItem()], pay: 'ueberweisung',
  };
}
function newItem(svc) {
  const s = svc || S.services[0];
  return { id: uid(), type: 'svc', svcId: s ? s.id : 'custom', text: s ? s.name : '', amount: s ? s.price : 0 };
}
function newDiscount() { return { id: uid(), type: 'discount', text: S.discountNames[0] || 'Rabatt', amount: 0 }; }
function saveForm() { try { localStorage.setItem(FORM_KEY, JSON.stringify(form)); } catch {} }
function loadForm() {
  try { form = JSON.parse(localStorage.getItem(FORM_KEY)); } catch { form = null; }
  if (!form || !form.items) form = emptyForm();
  if (!form.noManual) form.no = nextNo(form.date);
}
function nextNo(dateIso) {
  const k = monthKey(dateIso);
  return `${k}.${String((S.counters[k] || 0) + 1).padStart(3, '0')}`;
}
function itemAmount(it) { const a = round2(parseDe(it.amount)); return it.type === 'discount' ? -Math.abs(a) : a; }
function formTotal() { return round2(form.items.reduce((s, it) => s + itemAmount(it), 0)); }

function renderForm() {
  $('#invDate').value = form.date;
  $('#invNo').value = form.no;
  $('#cName').value = form.customer.name;
  $('#cAddr').value = form.customer.addr;
  $('#cPlate').value = form.customer.plate;
  $('#cModel').value = form.customer.model;
  $('#cMail').value = form.customer.mail;
  $('#cGreet').value = form.customer.greet || '';
  $$('#paySeg button').forEach(b => b.classList.toggle('on', b.dataset.pay === form.pay));
  renderItems();
}

function renderItems() {
  const box = $('#items'); box.innerHTML = '';
  form.items.forEach(it => {
    const el = document.createElement('div');
    el.className = 'item' + (it.type === 'discount' ? ' discount' : '');
    el.dataset.id = it.id;
    if (it.type === 'svc') {
      const opts = S.services.map(s =>
        `<option value="${s.id}" ${s.id === it.svcId ? 'selected' : ''}>${esc(s.name)} – ${fmtEur(s.price)}</option>`).join('');
      el.innerHTML = `
        <div class="item-top"><select data-f="svc">${opts}<option value="custom" ${it.svcId === 'custom' ? 'selected' : ''}>✏️ Eigener Text …</option></select></div>
        ${it.svcId === 'custom' ? `<input class="custom-text" type="text" data-f="text" placeholder="Leistung beschreiben" value="${esc(it.text)}">` : ''}
        <div class="item-bottom"><div class="price"><input type="text" inputmode="decimal" data-f="amount" value="${esc(fmtNum(parseDe(it.amount)))}"></div>
        <button class="del" data-f="del" aria-label="Entfernen">🗑</button></div>`;
    } else {
      el.innerHTML = `
        <div class="item-top"><input type="text" data-f="text" list="discountList" placeholder="z. B. Arbeitskollegen Bonus" value="${esc(it.text)}"></div>
        <div class="item-bottom"><div class="price"><input type="text" inputmode="decimal" data-f="amount" placeholder="Betrag" value="${it.amount ? '-' + esc(fmtNum(Math.abs(parseDe(it.amount)))) : ''}"></div>
        <button class="del" data-f="del" aria-label="Entfernen">🗑</button></div>`;
    }
    box.appendChild(el);
  });
  let dl = $('#discountList');
  if (!dl) { dl = document.createElement('datalist'); dl.id = 'discountList'; document.body.appendChild(dl); }
  dl.innerHTML = S.discountNames.map(n => `<option value="${esc(n)}">`).join('');
  updateTotal();
}
function updateTotal() { $('#totalOut').textContent = fmtEur(formTotal()); saveForm(); }

function bindForm() {
  $('#invDate').addEventListener('change', e => {
    form.date = e.target.value || todayIso();
    if (!form.noManual) { form.no = nextNo(form.date); $('#invNo').value = form.no; }
    saveForm();
  });
  $('#invNo').addEventListener('input', e => { form.no = e.target.value.trim(); form.noManual = form.no !== nextNo(form.date); saveForm(); });
  const map = { cName: 'name', cAddr: 'addr', cPlate: 'plate', cModel: 'model', cMail: 'mail', cGreet: 'greet' };
  for (const [id, key] of Object.entries(map)) {
    $('#' + id).addEventListener('input', e => {
      form.customer[key] = key === 'plate' ? e.target.value.toUpperCase() : e.target.value;
      if (key === 'plate' && e.target.value !== form.customer.plate) {
        const p = e.target.selectionStart; e.target.value = form.customer.plate; e.target.setSelectionRange(p, p);
      }
      saveForm();
      if (key === 'name' || key === 'plate') showSuggestions(e.target.value, e.target);
    });
  }
  document.addEventListener('click', e => { if (!e.target.closest('.ac-wrap') && e.target.id !== 'cPlate') $('#acList').hidden = true; });

  $('#items').addEventListener('change', e => {
    const f = e.target.dataset.f; if (!f) return;
    const it = form.items.find(i => i.id === e.target.closest('.item').dataset.id);
    if (f === 'svc') {
      it.svcId = e.target.value;
      const s = S.services.find(x => x.id === it.svcId);
      if (s) { it.text = s.name; it.amount = s.price; } else { it.text = ''; }
      renderItems();
      if (it.svcId === 'custom') $(`.item[data-id="${it.id}"] .custom-text`).focus();
    }
    if (f === 'amount') { e.target.value = (it.type === 'discount' && it.amount ? '-' : '') + fmtNum(Math.abs(parseDe(it.amount))); }
  });
  $('#items').addEventListener('input', e => {
    const f = e.target.dataset.f; if (!f) return;
    const it = form.items.find(i => i.id === e.target.closest('.item').dataset.id);
    if (f === 'amount') { it.amount = Math.abs(parseDe(e.target.value)); updateTotal(); }
    if (f === 'text') { it.text = e.target.value; saveForm(); }
  });
  $('#items').addEventListener('focusin', e => { if (e.target.dataset.f === 'amount') setTimeout(() => e.target.select(), 0); });
  $('#items').addEventListener('click', e => {
    if (e.target.dataset.f !== 'del') return;
    form.items = form.items.filter(i => i.id !== e.target.closest('.item').dataset.id);
    renderItems();
  });
  $('#btnAddItem').addEventListener('click', () => { form.items.push(newItem()); renderItems(); });
  $('#btnAddDiscount').addEventListener('click', () => {
    const d = newDiscount(); form.items.push(d); renderItems();
    $(`.item[data-id="${d.id}"] [data-f="amount"]`).focus();
  });
  $('#paySeg').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    form.pay = b.dataset.pay; $$('#paySeg button').forEach(x => x.classList.toggle('on', x === b)); saveForm();
  });
  $('#btnReset').addEventListener('click', () => {
    if (!confirm('Formular wirklich leeren?')) return;
    form = emptyForm(); form.no = nextNo(form.date); renderForm(); saveForm();
  });
  $('#btnCreate').addEventListener('click', createInvoice);
}

/* ---------- Kunden-Vorschläge ---------- */
function showSuggestions(q, input) {
  const list = $('#acList'); q = q.trim().toLowerCase();
  if (q.length < 1) { list.hidden = true; return; }
  const qn = q.replace(/[\s-]/g, '');
  const hits = S.customers.filter(c =>
    c.name.toLowerCase().includes(q) || (c.plate || '').toLowerCase().replace(/[\s-]/g, '').includes(qn)
  ).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 6);
  if (!hits.length) { list.hidden = true; return; }
  list.innerHTML = hits.map((c, i) => `<div class="ac-item" data-i="${S.customers.indexOf(c)}"><b>${esc(c.name)}</b>
    <small>${esc([c.plate, c.model, c.addr].filter(Boolean).join(' · '))}</small></div>`).join('');
  list.hidden = false;
  list.onclick = e => {
    const el = e.target.closest('.ac-item'); if (!el) return;
    const c = S.customers[+el.dataset.i];
    form.customer = { name: c.name, addr: c.addr || '', plate: c.plate || '', model: c.model || '', mail: c.mail || '', greet: c.greet || '' };
    renderForm(); saveForm(); list.hidden = true;
  };
}
function upsertCustomer(c) {
  const key = x => (x.name.trim().toLowerCase() + '|' + (x.plate || '').replace(/[\s-]/g, '').toLowerCase());
  const k = key(c);
  const i = S.customers.findIndex(x => key(x) === k);
  const rec = { ...c, updated: Date.now() };
  if (i >= 0) S.customers[i] = rec; else S.customers.push(rec);
}

/* ---------- Rechnung erstellen ---------- */
let currentInv = null;

function createInvoice() {
  const c = { ...form.customer, name: form.customer.name.trim() };
  if (!c.name) { toast('Bitte Kundennamen eingeben'); $('#cName').focus(); return; }
  const items = form.items.map(it => ({ text: (it.text || '').trim(), amount: itemAmount(it), discount: it.type === 'discount' }))
    .filter(it => it.text || it.amount);
  if (!items.length) { toast('Bitte mindestens eine Leistung wählen'); return; }
  if (items.some(it => !it.text)) { toast('Eine Zeile hat keinen Text'); return; }
  const no = (form.no || nextNo(form.date)).trim();
  if (S.invoices.some(i => i.no === no) && !confirm(`Die Rechnungs-Nr. ${no} gibt es schon. Trotzdem erstellen?`)) return;

  const inv = {
    id: uid(), no, date: form.date, customer: c, items, pay: form.pay,
    total: round2(items.reduce((s, i) => s + i.amount, 0)),
    company: { ...S.company }, texts: { ...S.texts }, created: Date.now(), draft: false,
  };
  // Zähler weiterschalten
  const m = no.match(/^(\d{2}\.\d{4})\.(\d+)$/);
  if (m) S.counters[m[1]] = Math.max(S.counters[m[1]] || 0, parseInt(m[2], 10));
  // Rabatt-Bezeichnungen merken
  items.filter(i => i.discount).forEach(i => {
    S.discountNames = [i.text, ...S.discountNames.filter(n => n !== i.text)].slice(0, 12);
  });
  upsertCustomer(c);
  S.invoices.unshift(inv);
  save();
  currentInv = inv;

  openResult(inv);

  // Mail vorbereiten
  if (S.graph.clientId && S.graph.auto) {
    createDraft(inv);
  } else {
    shareInvoice(inv, true); // direkt das Teilen-Menü öffnen (im selben Tipp)
  }
}

function openResult(inv) {
  $('#resTitle').textContent = `Rechnung ${inv.no} erstellt ✅`;
  $('#resInfo').innerHTML = `${esc(inv.customer.name)} · <b>${fmtEur(inv.total)}</b>` +
    (inv.customer.mail ? `<br>An: <a href="#" id="resMailCopy">${esc(inv.customer.mail)}</a> <span class="small">(tippen = kopieren)</span>` : '<br><span class="small">Keine Kunden-Mail angegeben.</span>');
  const mc = $('#resMailCopy'); if (mc) mc.onclick = e => { e.preventDefault(); copyText(inv.customer.mail, 'Mail-Adresse kopiert'); };
  $('#resStatus').hidden = true;
  $('#resDraft').hidden = !S.graph.clientId;
  $('#resultSheet').hidden = false;
}
function setStatus(msg, cls) { const s = $('#resStatus'); s.hidden = false; s.className = 'status ' + (cls || ''); s.innerHTML = msg; }

function fillTpl(tpl, inv) {
  return tpl.replace(/\{Anrede\}/g, (inv.customer.greet || '').trim() || inv.customer.name)
    .replace(/\{Kundenname\}/g, inv.customer.name)
    .replace(/\{Rechnungsnummer\}/g, inv.no)
    .replace(/\{Betrag\}/g, fmtEur(inv.total))
    .replace(/\{Datum\}/g, deDate(inv.date));
}
function pdfName(inv) { return `Rechnung_${inv.no}.pdf`; }
function pdfFile(inv) { return new File([buildPdf(inv).output('blob')], pdfName(inv), { type: 'application/pdf' }); }

async function shareInvoice(inv, auto) {
  const file = pdfFile(inv);
  const subject = fillTpl(S.mail.subject, inv), body = fillTpl(S.mail.body, inv);
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: subject, text: body });
    } catch (e) {
      if (e.name !== 'AbortError' && !auto) toast('Teilen nicht möglich: ' + e.message);
      if (e.name === 'NotAllowedError' && auto) toast('Tippe auf „Per Mail teilen“');
    }
  } else {
    // Fallback (z. B. PC): PDF herunterladen + Mailprogramm öffnen
    downloadFile(file);
    location.href = `mailto:${encodeURIComponent(inv.customer.mail || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + '\n\n(PDF bitte anhängen: ' + file.name + ')')}`;
  }
}
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function viewPdf(inv) {
  const file = pdfFile(inv);
  if (isIOS() && navigator.canShare && navigator.canShare({ files: [file] })) {
    // iPhone: Teilen-Menü nur mit der PDF → „In Dateien sichern“, Drucken, AirDrop …
    navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') toast('Speichern nicht möglich: ' + e.message); });
  } else downloadFile(file);
}
async function copyText(t, msg) {
  try { await navigator.clipboard.writeText(t); toast(msg || 'Kopiert'); }
  catch { prompt('Zum Kopieren:', t); }
}

function bindResult() {
  $('#resShare').addEventListener('click', () => shareInvoice(currentInv, false));
  $('#resSave').addEventListener('click', () => viewPdf(currentInv));
  $('#resDraft').addEventListener('click', () => createDraft(currentInv));
  $('#resCopy').addEventListener('click', () =>
    copyText(fillTpl(S.mail.subject, currentInv) + '\n\n' + fillTpl(S.mail.body, currentInv), 'Betreff und Text kopiert'));
  $('#resClose').addEventListener('click', () => {
    $('#resultSheet').hidden = true;
    form = emptyForm(); form.no = nextNo(form.date); renderForm(); saveForm();
    window.scrollTo(0, 0);
  });
}

/* ---------- PDF (Layout wie Muster-Rechnung) ---------- */
function buildPdf(inv) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const co = inv.company || S.company, tx = inv.texts || S.texts;
  const L = 25, R = 186, W = R - L;
  const GRAY = [217, 217, 217], LINE = [221, 221, 221];
  doc.setProperties({ title: `Rechnung ${inv.no}`, author: co.name, creator: 'AVE Rechnung' });

  const serif = (style = 'normal', size = 11.5) => { doc.setFont('times', style); doc.setFontSize(size); doc.setTextColor(0); };
  const sans = (style = 'normal', size = 7) => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(0); };
  const cell = (x, y, w, h, fill) => {
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3);
    if (fill) { doc.setFillColor(...fill); doc.rect(x, y, w, h, 'FD'); } else doc.rect(x, y, w, h, 'S');
  };
  const mid = (y, h) => y + h / 2 + 1.4; // Text-Baseline vertikal zentriert

  // Kopf
  serif('normal', 28); doc.text('RECHNUNG', L, 35);
  if (logoForPdf) doc.addImage(logoForPdf, 'JPEG', 153.5, 10.5, 33, 33);
  doc.setDrawColor(0); doc.setLineWidth(0.8); doc.line(L, 44, R, 44);

  // Block „AVE Detail“
  const bx = L, bw = 79.5, by = 52, hh = 8;
  cell(bx, by, bw, hh, GRAY); serif('bold'); doc.text(co.name, bx + 3, mid(by, hh));
  cell(bx, by + hh, bw, 24);
  serif('bold'); doc.text(co.owner, bx + 3, by + hh + 5.6);
  serif('normal');
  [co.street, co.city, `E-Mail: ${co.email}`].forEach((t, i) => doc.text(t, bx + 3, by + hh + 5.6 + 4.6 * (i + 1)));

  // Block „Rechnungsangaben“
  const rx = 107, rw = R - rx, rsplit = 148;
  cell(rx, by, rw, hh, GRAY); serif('bold'); doc.text('Rechnungsangaben', rx + 3, mid(by, hh));
  const rows = [['Rechnungsdatum', deDate(inv.date), 10], ['Rechnungs-Nr.', inv.no, 14]];
  let ry = by + hh;
  rows.forEach(([k, v, h]) => {
    cell(rx, ry, rsplit - rx, h); cell(rsplit, ry, R - rsplit, h);
    serif('bold'); doc.text(k, rx + 3, mid(ry, h));
    serif('normal'); doc.text(v, rsplit + 3, mid(ry, h));
    ry += h;
  });

  // Kundendaten
  const ky = 92, ksplit = 73;
  cell(L, ky, W, hh, GRAY); serif('bold'); doc.text('Kundendaten', L + 3, mid(ky, hh));
  let y = ky + hh;
  const cust = inv.customer;
  [['Kunde', cust.name], ['Adresse', cust.addr], ['Kennzeichen', cust.plate], ['Modell', cust.model]].forEach(([k, v]) => {
    serif('normal');
    const lines = doc.splitTextToSize(v || '', R - ksplit - 6);
    const h = Math.max(8, 3.2 + lines.length * 4.8);
    cell(L, y, ksplit - L, h); cell(ksplit, y, R - ksplit, h);
    serif('bold'); doc.text(k, L + 3, y + 5.4);
    serif('normal'); doc.text(lines, ksplit + 3, y + 5.4);
    y += h;
  });

  // Leistungen
  const ty = y + 7, tsplit = 138, amtX = (tsplit + R) / 2;
  cell(L, ty, W, hh, GRAY);
  serif('bold'); doc.text('Leistung', L + 3, mid(ty, hh)); doc.text('Betrag', tsplit + 3, mid(ty, hh));
  y = ty + hh;
  inv.items.forEach(it => {
    serif('normal', 11);
    const lines = doc.splitTextToSize(it.text, tsplit - L - 6);
    const h = Math.max(8, 3.2 + lines.length * 4.8);
    if (y + h > 255) { doc.addPage(); y = 20; }
    cell(L, y, tsplit - L, h); cell(tsplit, y, R - tsplit, h);
    doc.text(lines, L + 3, y + 5.4);
    doc.text(fmtEur(it.amount), amtX, y + 5.4, { align: 'center' });
    y += h;
  });
  // Endsumme
  const eh = 8;
  cell(L, y, tsplit - L, eh); cell(tsplit, y, R - tsplit, eh);
  doc.setDrawColor(160); doc.setLineWidth(0.4); doc.line(L, y, R, y);
  serif('bold'); doc.text('Endsumme', L + 3, mid(y, eh));
  serif('normal'); doc.text('Zahlungsart:', 51, mid(y, eh));
  const box = (x, checked) => {
    const s = 3.1, by2 = mid(y, eh) - 2.8;
    doc.setDrawColor(0); doc.setLineWidth(0.25); doc.rect(x, by2, s, s, 'S');
    if (checked) { doc.setLineWidth(0.45); doc.lines([[0.8, 0.9], [1.5, -2.0]], x + 0.6, by2 + 1.6, [1, 1], 'S'); }
  };
  box(77.5, inv.pay === 'bar'); doc.text('Bar', 82.3, mid(y, eh));
  box(95, inv.pay === 'ueberweisung'); doc.text('Überweisung', 99.8, mid(y, eh));
  serif('normal'); doc.text(fmtEur(inv.total), amtX, mid(y, eh), { align: 'center' });
  y += eh;

  // Hinweis
  serif('normal', 9);
  const hint = doc.splitTextToSize(inv.pay === 'bar' ? tx.cash : tx.transfer, W);
  doc.text(hint, L, y + 7, { lineHeightFactor: 1.15 });
  const hintEnd = y + 7 + hint.length * 3.7;

  // Dank
  let dy = Math.max(222, hintEnd + 20);
  if (dy > 255) { doc.addPage(); dy = 40; }
  serif('bolditalic', 11);
  const th = doc.splitTextToSize(tx.thanks, W);
  doc.text([...th, co.name], 105.5, dy, { align: 'center', lineHeightFactor: 1.2 });

  // Fußzeile (auf jeder Seite)
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    const fy = 271, lh = 3.1;
    const col = (x, title, lines) => {
      sans('bold'); doc.text(title, x, fy);
      lines.forEach((ln, i) => {
        const yy = fy + lh * (i + 1);
        if (Array.isArray(ln)) { sans('bold'); doc.text(ln[0], x, yy); const w = doc.getTextWidth(ln[0] + ' '); sans('normal'); doc.text(ln[1], x + w, yy); }
        else { sans('normal'); doc.text(ln, x, yy); }
      });
    };
    col(27.5, 'Kontoinhaber', [co.bankOwner, ['IBAN:', co.iban], ['BIC:', co.bic]]);
    col(82, 'Steuerliche Angaben', [`Steuernummer: ${co.taxNo}`, co.taxOffice]);
    col(135, 'Kontakt', [`Tel.: ${co.phone}`, `E-Mail: ${co.email}`]);
  }
  return doc;
}

/* ---------- Microsoft Graph (Outlook-Entwurf) ---------- */
let pca = null, pcaFor = '';
function redirectUri() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Skript nicht geladen')); document.head.appendChild(s); });
}
async function getPca() {
  const cid = S.graph.clientId.trim();
  if (!cid) throw new Error('Keine Client-ID eingetragen');
  if (pca && pcaFor === cid) return pca;
  if (!window.msal) await loadScript('vendor/msal-browser.min.js');
  pca = new msal.PublicClientApplication({
    auth: { clientId: cid, authority: 'https://login.microsoftonline.com/consumers', redirectUri: redirectUri() },
    cache: { cacheLocation: 'localStorage' },
  });
  await pca.initialize(); pcaFor = cid;
  return pca;
}
async function getToken(pendingInvId) {
  const app = await getPca();
  const acc = app.getAllAccounts()[0];
  if (acc) {
    try { return (await app.acquireTokenSilent({ scopes: GRAPH_SCOPES, account: acc })).accessToken; }
    catch (e) { if (!(e instanceof msal.InteractionRequiredAuthError)) console.warn(e); }
  }
  localStorage.setItem(PENDING_KEY, pendingInvId || '');
  await app.acquireTokenRedirect({ scopes: GRAPH_SCOPES, account: acc, loginHint: acc ? undefined : S.company.email });
  return null; // Seite wird weitergeleitet
}
async function createDraft(inv, token) {
  setStatus('⏳ Lege Entwurf in Outlook an …');
  try {
    token = token || await getToken(inv.id);
    if (!token) return;
    const b64 = buildPdf(inv).output('datauristring').split(',')[1];
    const msg = {
      subject: fillTpl(S.mail.subject, inv),
      body: { contentType: 'Text', content: fillTpl(S.mail.body, inv) },
      toRecipients: inv.customer.mail ? [{ emailAddress: { address: inv.customer.mail, name: inv.customer.name } }] : [],
      attachments: [{ '@odata.type': '#microsoft.graph.fileAttachment', name: pdfName(inv), contentType: 'application/pdf', contentBytes: b64 }],
    };
    const r = await fetch('https://graph.microsoft.com/v1.0/me/messages', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(msg),
    });
    if (r.status === 401) { localStorage.setItem(PENDING_KEY, inv.id); await (await getPca()).acquireTokenRedirect({ scopes: GRAPH_SCOPES }); return; }
    if (!r.ok) throw new Error(`Outlook meldet Fehler ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const data = await r.json();
    const i = S.invoices.find(x => x.id === inv.id); if (i) { i.draft = true; save(); }
    setStatus(`✅ Entwurf liegt in Outlook unter <b>Entwürfe</b>${inv.customer.mail ? '' : ' (ohne Empfänger)'}.` +
      (data.webLink ? ` <a href="${esc(data.webLink)}" target="_blank" rel="noopener">Öffnen</a>` : ''), 'ok');
  } catch (e) {
    console.error(e);
    setStatus('❌ Entwurf fehlgeschlagen: ' + esc(e.message || e) + '<br>Nutze „Per Mail teilen“.', 'err');
  }
}
async function graphStartup() {
  if (!S.graph.clientId) return;
  try {
    const app = await getPca();
    const res = await app.handleRedirectPromise();
    const pending = localStorage.getItem(PENDING_KEY);
    if (res && pending !== null) {
      localStorage.removeItem(PENDING_KEY);
      const inv = S.invoices.find(i => i.id === pending);
      if (inv) { currentInv = inv; openResult(inv); createDraft(inv, res.accessToken); }
      else toast('Bei Outlook angemeldet ✅');
    }
    updateGraphState();
  } catch (e) {
    console.error(e); localStorage.removeItem(PENDING_KEY);
    toast('Outlook-Anmeldung fehlgeschlagen: ' + (e.errorMessage || e.message || e), 6000);
  }
}
function updateGraphState() {
  const el = $('#graphState');
  if (!S.graph.clientId) { el.textContent = 'Nicht eingerichtet – es wird das Teilen-Menü verwendet.'; return; }
  const acc = pca && pca.getAllAccounts()[0];
  el.textContent = acc ? `Angemeldet als ${acc.username}` : 'Noch nicht angemeldet.';
}

/* ---------- Verlauf ---------- */
function renderHistory() {
  const q = $('#histSearch').value.trim().toLowerCase();
  const list = S.invoices.filter(i => !q || [i.no, i.customer.name, i.customer.plate, i.customer.model].join(' ').toLowerCase().includes(q));
  $('#histList').innerHTML = list.length ? list.map(i => `
    <div class="hist" data-id="${i.id}">
      <div class="hist-head"><span>${esc(i.no)}</span><span>${fmtEur(i.total)}</span></div>
      <div class="muted small">${deDate(i.date)} · ${esc(i.customer.name)}${i.customer.plate ? ' · ' + esc(i.customer.plate) : ''} · ${i.pay === 'bar' ? 'Bar' : 'Überweisung'}${i.draft ? ' · 📥 Entwurf' : ''}</div>
      <div class="hist-actions">
        <button class="btn secondary" data-a="share">📤 Teilen</button>
        <button class="btn secondary" data-a="pdf">💾 PDF</button>
        ${S.graph.clientId ? '<button class="btn secondary" data-a="draft">📥 Entwurf</button>' : ''}
        <button class="btn secondary" data-a="copy">📋 Als Vorlage</button>
        <button class="btn ghost" data-a="del">Löschen</button>
      </div>
    </div>`).join('') : '<p class="muted center">Noch keine Rechnungen.</p>';
}
function bindHistory() {
  $('#histSearch').addEventListener('input', renderHistory);
  $('#histList').addEventListener('click', e => {
    const a = e.target.dataset.a; if (!a) return;
    const inv = S.invoices.find(i => i.id === e.target.closest('.hist').dataset.id);
    if (a === 'share') shareInvoice(inv, false);
    if (a === 'pdf') viewPdf(inv);
    if (a === 'draft') { currentInv = inv; openResult(inv); createDraft(inv); }
    if (a === 'copy') {
      form = emptyForm(); form.no = nextNo(form.date);
      form.customer = { ...inv.customer };
      form.items = inv.items.map(it => {
        const s = S.services.find(x => x.name === it.text);
        return it.discount ? { id: uid(), type: 'discount', text: it.text, amount: Math.abs(it.amount) }
          : { id: uid(), type: 'svc', svcId: s ? s.id : 'custom', text: it.text, amount: it.amount };
      });
      form.pay = inv.pay; renderForm(); saveForm(); closePanels(); toast('Als neue Rechnung übernommen');
    }
    if (a === 'del' && confirm(`Rechnung ${inv.no} aus der Liste löschen?\n(Die Nummer wird nicht neu vergeben.)`)) {
      S.invoices = S.invoices.filter(i => i !== inv); save(); renderHistory();
    }
  });
}

/* ---------- Einstellungen ---------- */
function renderSettings() {
  // Leistungen
  $('#svcList').innerHTML = S.services.map(s => `
    <div class="svc" data-id="${s.id}">
      <textarea rows="2" data-f="name">${esc(s.name)}</textarea>
      <input type="text" inputmode="decimal" data-f="price" value="${esc(fmtNum(s.price))}">
      <button class="del" data-f="del" aria-label="Löschen">🗑</button>
    </div>`).join('');
  // Zähler
  const k = monthKey(todayIso());
  $('#cntMonthLbl').textContent = k;
  $('#cntValue').value = S.counters[k] || 0;
  // Firma
  $('#companyFields').innerHTML = COMPANY_FIELDS.map(([key, lbl]) =>
    `<label>${lbl}<input type="text" data-co="${key}" value="${esc(S.company[key])}"></label>`).join('');
  $('#txtTransfer').value = S.texts.transfer;
  $('#txtCash').value = S.texts.cash;
  $('#txtThanks').value = S.texts.thanks;
  $('#mailSubject').value = S.mail.subject;
  $('#mailBody').value = S.mail.body;
  $('#graphClientId').value = S.graph.clientId;
  $('#graphAuto').checked = !!S.graph.auto;
  $('#redirectUri').textContent = redirectUri();
  $('#appVersion').textContent = APP_VERSION;
  $('#iosGraphHint').hidden = !isIOS();
  refreshLogoImgs();
  updateGraphState();
  $$('#settingsPanel textarea').forEach(autoGrow);
}
function autoGrow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
function bindSettings() {
  $('#settingsPanel').addEventListener('input', e => { if (e.target.tagName === 'TEXTAREA') autoGrow(e.target); });
  const svc = $('#svcList');
  svc.addEventListener('input', e => {
    const s = S.services.find(x => x.id === e.target.closest('.svc').dataset.id);
    if (e.target.dataset.f === 'name') s.name = e.target.value.trim();
    if (e.target.dataset.f === 'price') s.price = round2(parseDe(e.target.value));
    save();
  });
  svc.addEventListener('change', e => { if (e.target.dataset.f === 'price') e.target.value = fmtNum(parseDe(e.target.value)); });
  svc.addEventListener('click', e => {
    if (e.target.dataset.f !== 'del') return;
    const s = S.services.find(x => x.id === e.target.closest('.svc').dataset.id);
    if (!confirm(`„${s.name}“ löschen?`)) return;
    S.services = S.services.filter(x => x !== s); save(); renderSettings();
  });
  $('#btnSvcAdd').addEventListener('click', () => {
    const s = { id: uid(), name: '', price: 0 }; S.services.push(s); save(); renderSettings();
    $(`.svc[data-id="${s.id}"] textarea`).focus();
  });
  $('#cntValue').addEventListener('input', e => {
    S.counters[monthKey(todayIso())] = Math.max(0, parseInt(e.target.value, 10) || 0); save();
  });
  $('#companyFields').addEventListener('input', e => { S.company[e.target.dataset.co] = e.target.value; save(); });
  const bindTxt = (id, obj, key) => $(id).addEventListener('input', e => { obj()[key] = e.target.value; save(); });
  bindTxt('#txtTransfer', () => S.texts, 'transfer');
  bindTxt('#txtCash', () => S.texts, 'cash');
  bindTxt('#txtThanks', () => S.texts, 'thanks');
  bindTxt('#mailSubject', () => S.mail, 'subject');
  bindTxt('#mailBody', () => S.mail, 'body');
  $('#graphClientId').addEventListener('change', e => { S.graph.clientId = e.target.value.trim(); pca = null; save(); updateGraphState(); });
  $('#graphAuto').addEventListener('change', e => { S.graph.auto = e.target.checked; save(); });
  $('#graphLogin').addEventListener('click', async () => {
    try {
      S.graph.clientId = $('#graphClientId').value.trim(); save();
      const app = await getPca();
      localStorage.setItem(PENDING_KEY, '');
      await app.loginRedirect({ scopes: GRAPH_SCOPES, loginHint: S.company.email });
    } catch (e) { toast('Anmeldung nicht möglich: ' + (e.message || e), 5000); }
  });
  $('#graphLogout').addEventListener('click', async () => {
    try { const app = await getPca(); const acc = app.getAllAccounts()[0]; if (acc) await app.clearCache({ account: acc }); } catch {}
    Object.keys(localStorage).filter(k => k.includes('login.windows.net') || k.includes('msal')).forEach(k => localStorage.removeItem(k));
    pca = null; updateGraphState(); toast('Abgemeldet');
  });
  $('#logoFile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 500;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 500, 500);
      const s = Math.min(500 / img.width, 500 / img.height);
      g.drawImage(img, (500 - img.width * s) / 2, (500 - img.height * s) / 2, img.width * s, img.height * s);
      S.logo = c.toDataURL('image/jpeg', 0.9); save(); refreshLogoImgs(); prepareLogo(); toast('Logo gespeichert');
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  });
  $('#logoReset').addEventListener('click', () => { S.logo = null; save(); refreshLogoImgs(); prepareLogo(); });
  $('#btnExport').addEventListener('click', async () => {
    const file = new File([JSON.stringify(S, null, 1)], `AVE-Rechnung-Sicherung-${todayIso()}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'AVE Rechnung Datensicherung' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    downloadFile(file);
  });
  $('#importFile').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.services || !data.invoices) throw new Error('Keine gültige Sicherung');
      if (!confirm(`Sicherung mit ${data.invoices.length} Rechnungen und ${data.customers?.length || 0} Kunden laden?\nAktuelle Daten werden ersetzt.`)) return;
      localStorage.setItem(STORE_KEY, JSON.stringify(data)); load(); save(); // load() ergänzt fehlende Felder
      renderSettings(); prepareLogo(); form.noManual = false; form.no = nextNo(form.date); renderForm();
      toast('Sicherung geladen ✅');
    } catch (err) { alert('Fehler: ' + err.message); }
    e.target.value = '';
  });
}

/* ---------- Panels ---------- */
function openPanel(id) { $(id).hidden = false; document.body.style.overflow = 'hidden'; history.pushState({ panel: id }, ''); }
function closePanels() {
  const wasOpen = $$('.panel').some(p => !p.hidden);
  $$('.panel').forEach(p => (p.hidden = true)); document.body.style.overflow = '';
  // Nach Einstellungen: Formular aktualisieren (neue Leistungen, Zähler)
  if (!form.noManual) form.no = nextNo(form.date);
  renderForm();
  return wasOpen;
}
function bindPanels() {
  $('#btnSettings').addEventListener('click', () => { renderSettings(); openPanel('#settingsPanel'); });
  $('#btnHistory').addEventListener('click', () => { $('#histSearch').value = ''; renderHistory(); openPanel('#historyPanel'); });
  $$('[data-close]').forEach(b => b.addEventListener('click', () => history.back()));
  window.addEventListener('popstate', () => closePanels());
}

/* ---------- Start ---------- */
async function init() {
  load();
  loadForm();
  bindForm(); bindResult(); bindHistory(); bindSettings(); bindPanels();
  renderForm(); refreshLogoImgs();
  await prepareLogo();
  graphStartup();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW', e));
  }
}
init();
