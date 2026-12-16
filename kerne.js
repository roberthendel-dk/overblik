/*
 * Produktionsplan – kernemodul
 * Rene funktioner uden DOM: datoer, udgivelseskalender, artikel-id, Excel-rækker og fletning.
 * Bruges af index.html og test.html i browseren og kan også køres i Node (module.exports).
 */
(function (root) {
  'use strict';

  const TZ = 'Europe/Copenhagen';

  // ---------- DATOER ----------
  // En dato er altid en streng 'YYYY-MM-DD'. Al regning sker i UTC på kalenderdatoen,
  // så tidszone og sommertid aldrig kan flytte en dag.
  const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

  function erGyldigDato(s) {
    if (typeof s !== 'string') return false;
    const m = ISO_RE.exec(s);
    if (!m) return false;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
  }

  function tilUTC(s) {
    const m = ISO_RE.exec(s);
    if (!m) throw new Error('Ugyldig dato: ' + s);
    return Date.UTC(+m[1], +m[2] - 1, +m[3]);
  }

  function fraUTC(ms) {
    const d = new Date(ms);
    const p = (n) => String(n).padStart(2, '0');
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
  }

  function lav(aar, maaned, dag) {
    return fraUTC(Date.UTC(aar, maaned - 1, dag));
  }

  function plusDage(s, n) {
    return fraUTC(tilUTC(s) + n * 86400000);
  }

  function forskelDage(a, b) {
    return Math.round((tilUTC(b) - tilUTC(a)) / 86400000);
  }

  /** 0 = søndag, 1 = mandag … 6 = lørdag */
  function ugedag(s) {
    return new Date(tilUTC(s)).getUTCDay();
  }

  /** Dags dato i dansk tid. nu kan angives til test. */
  function iDag(nu) {
    const f = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
    return f.format(nu || new Date());
  }

  /** Klokkeslæt i dansk tid som 'HH:MM'. nu kan angives til test. */
  function nuTid(nu) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    return f.format(nu || new Date());
  }

  /**
   * Avisens status ud fra dato og klokkeslæt. Avisen går i trykken på sin produktionsdag
   * (normalt dagen før) kl. trykTid (standard 19:30). En særlig udgivelsesplan kan ændre begge.
   * '' = kan stadig planlægges, 'trykken' = i trykken, 'udkommet' = udkommet.
   */
  function printStatus(dato, nuDato, tid, trykTid, kalender) {
    if (nuDato >= dato) return 'udkommet';
    const foer = produktionsdag(dato, kalender);
    const tt = trykdeadline(dato, kalender, trykTid);
    if (nuDato > foer || (nuDato === foer && tid >= tt)) return 'trykken';
    return '';
  }

  /**
   * Udgivelsesstatus, som den skal vises: En artikel markeret "Udgivet" er først udgivet,
   * når dens planlagte tidspunkt er passeret. Indtil da vises den som "Klar til udgivelse".
   */
  function visUdgStatus(h, nuDato, tid) {
    if (!h || h.udgivelsesstatus !== 'Udgivet' || !h.onlineDato) return h ? h.udgivelsesstatus : '';
    if (h.onlineDato > nuDato) return 'Klar til udgivelse';
    if (h.onlineDato === nuDato && h.onlineTid && h.onlineTid > tid) return 'Klar til udgivelse';
    return 'Udgivet';
  }

  /** ISO-ugenummer */
  function ugenummer(s) {
    const d = new Date(tilUTC(s));
    const dag = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dag);
    const aarStart = Date.UTC(d.getUTCFullYear(), 0, 1);
    return Math.ceil(((d.getTime() - aarStart) / 86400000 + 1) / 7);
  }

  const UGEDAGE = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const UGEDAGE_KORT = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  const MAANEDER = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august',
    'september', 'oktober', 'november', 'december'];

  const stort = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /** "Mandag 14. december" */
  function formatLang(s, medAar) {
    const d = new Date(tilUTC(s));
    let t = stort(UGEDAGE[d.getUTCDay()]) + ' ' + d.getUTCDate() + '. ' + MAANEDER[d.getUTCMonth()];
    if (medAar) t += ' ' + d.getUTCFullYear();
    return t;
  }

  /** "man. 14/12" */
  function formatKort(s) {
    const d = new Date(tilUTC(s));
    return UGEDAGE_KORT[d.getUTCDay()] + '. ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1);
  }

  /** Relativ betegnelse i forhold til i dag, ellers ugedag og dato */
  function dagsNavn(s, idag) {
    const n = forskelDage(idag, s);
    if (n === 0) return 'I dag';
    if (n === 1) return 'I morgen';
    if (n === 2) return 'I overmorgen';
    if (n === -1) return 'I går';
    return stort(UGEDAGE[ugedag(s)]);
  }

  /** Fire (eller n) sammenhængende kalenderdage fra start */
  function dageFra(start, n) {
    const ud = [];
    for (let i = 0; i < (n || 4); i++) ud.push(plusDage(start, i));
    return ud;
  }

  /** Normaliserer datoer fra Excel: ISO-tekst, Excel-serienummer, Date eller dansk dd-mm-åååå */
  function normaliserDato(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date && !isNaN(v)) return fraUTC(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
    if (typeof v === 'number' && isFinite(v)) return fraUTC(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
    const s = String(v).trim();
    if (erGyldigDato(s)) return s;
    const m = /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/.exec(s);
    if (m) {
      const iso = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
      return erGyldigDato(iso) ? iso : '';
    }
    return '';
  }

  /** Normaliserer klokkeslæt: '9:5' → '09:05', Excel-brøkdel → 'HH:MM' */
  function normaliserTid(v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' && isFinite(v)) {
      const min = Math.round((v % 1) * 1440);
      return String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
    }
    const m = /^(\d{1,2})[:.](\d{2})/.exec(String(v).trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return '';
    return m[1].padStart(2, '0') + ':' + m[2];
  }

  // ---------- UDGIVELSESKALENDER ----------
  /**
   * kalender = {
   *   ugedage: [søn, man, tir, ons, tor, fre, lør] som booleans,
   *   udenPapiravis: [{ dato, note }],
   *   ekstraUdgivelser: [{ dato, note }],
   *   saerligePlaner: [{ dato (avisens dato), produktionsdag, trykTid }]
   * }
   */
  function standardKalender() {
    return { ugedage: [false, true, true, true, true, true, true], udenPapiravis: [], ekstraUdgivelser: [], saerligePlaner: [] };
  }

  /** Særlig udgivelsesplan for avisen med denne dato, eller null */
  function saerligPlan(dato, kalender) {
    return ((kalender && kalender.saerligePlaner) || []).find((p) => p.dato === dato) || null;
  }

  /** Dagen, avisen laves: normalt dagen før, medmindre en særlig plan siger andet */
  function produktionsdag(dato, kalender) {
    const p = saerligPlan(dato, kalender);
    return p && p.produktionsdag && p.produktionsdag < dato ? p.produktionsdag : plusDage(dato, -1);
  }

  /** Klokkeslættet, avisen går i trykken: fra en særlig plan, ellers det almindelige */
  function trykdeadline(dato, kalender, standard) {
    const p = saerligPlan(dato, kalender);
    return (p && p.trykTid) || standard || '19:30';
  }

  function find(liste, dato) {
    return (liste || []).find((x) => x.dato === dato) || null;
  }

  /** Den eneste funktion, der afgør, om der udkommer en papiravis */
  function erPrintdag(dato, kalender) {
    const k = kalender || standardKalender();
    if (find(k.ekstraUdgivelser, dato)) return true;
    if (find(k.udenPapiravis, dato)) return false;
    return !!k.ugedage[ugedag(dato)];
  }

  /** Forklaring på en dag uden papiravis (note eller ugedag) */
  function printdagNote(dato, kalender) {
    const k = kalender || standardKalender();
    const e = find(k.ekstraUdgivelser, dato);
    if (e) return e.note || 'Ekstra udgivelse';
    const u = find(k.udenPapiravis, dato);
    if (u) return u.note || '';
    return '';
  }

  /** Første printdag EFTER fraDato. Kaster fejl efter 60 dage uden printdag. */
  function naestePrintdag(fraDato, kalender) {
    let d = fraDato;
    for (let i = 0; i < 60; i++) {
      d = plusDage(d, 1);
      if (erPrintdag(d, kalender)) return d;
    }
    throw new Error('Ingen papiravis de næste 60 dage – tjek udgivelsesdagene i indstillingerne.');
  }

  /** Første printdag fra og med dato */
  function printdagFraOgMed(dato, kalender) {
    return erPrintdag(dato, kalender) ? dato : naestePrintdag(dato, kalender);
  }

  /** Liste over de næste n printdage fra og med dato */
  function kommendePrintdage(fra, antal, kalender) {
    const ud = [];
    let d = plusDage(fra, -1);
    for (let i = 0; i < antal; i++) {
      try { d = naestePrintdag(d, kalender); } catch (e) { break; }
      ud.push(d);
    }
    return ud;
  }

  /**
   * Aviserne, der er i produktion på dagen: normalt den, der udkommer dagen efter.
   * En særlig udgivelsesplan kan flytte en avis til en anden produktionsdag, så en dag
   * kan have ingen, én eller flere aviser.
   */
  function aviserForDag(dato, kalender) {
    const ud = [];
    for (let i = 1; i <= 21; i++) {
      const e = plusDage(dato, i);
      if (erPrintdag(e, kalender) && produktionsdag(e, kalender) === dato) ud.push(e);
    }
    return ud;
  }

  /** Første avis i produktion på dagen, eller '' */
  function avisForDag(dato, kalender) {
    return aviserForDag(dato, kalender)[0] || '';
  }

  /** "tirsdagsavisen 17/12" */
  function avisNavn(dato) {
    const d = new Date(tilUTC(dato));
    return UGEDAGE[d.getUTCDay()] + 'savisen ' + d.getUTCDate() + '/' + (d.getUTCMonth() + 1);
  }

  /** Påskedag (gregoriansk, anonym algoritme) */
  function paaskedag(aar) {
    const a = aar % 19, b = Math.floor(aar / 100), c = aar % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const maaned = Math.floor((h + l - 7 * m + 114) / 31);
    const dag = ((h + l - 7 * m + 114) % 31) + 1;
    return lav(aar, maaned, dag);
  }

  /** Forslag til danske helligdage og typiske fridage for et år */
  function danskeHelligdage(aar) {
    const p = paaskedag(aar);
    const liste = [
      { dato: lav(aar, 1, 1), note: 'Nytårsdag' },
      { dato: plusDage(p, -3), note: 'Skærtorsdag' },
      { dato: plusDage(p, -2), note: 'Langfredag' },
      { dato: p, note: 'Påskedag' },
      { dato: plusDage(p, 1), note: '2. påskedag' },
      { dato: plusDage(p, 39), note: 'Kristi himmelfartsdag' },
      { dato: plusDage(p, 49), note: 'Pinsedag' },
      { dato: plusDage(p, 50), note: '2. pinsedag' },
      { dato: lav(aar, 6, 5), note: 'Grundlovsdag', uofficiel: true },
      { dato: lav(aar, 12, 24), note: 'Juleaftensdag', uofficiel: true },
      { dato: lav(aar, 12, 25), note: 'Juledag' },
      { dato: lav(aar, 12, 26), note: '2. juledag' },
      { dato: lav(aar, 12, 31), note: 'Nytårsaftensdag', uofficiel: true }
    ];
    return liste.sort((a, b) => (a.dato < b.dato ? -1 : 1));
  }

  // ---------- SIDEFORBRUG ----------
  function sideforbrug(ord, ordPrSide) {
    const o = Number(ord) || 0;
    const s = Number(ordPrSide) || 850;
    return o / s;
  }

  /** Fast plads i avisen (f.eks. 2 = opslag), eller 0 når pladsen beregnes ud fra ordtallet */
  function fastPlads(h) {
    const n = Number(h && h.printSider);
    return isFinite(n) && n > 0 ? n : 0;
  }

  /** Historiens sideforbrug i avisen: fast plads, hvis den er valgt, ellers ud fra ordtallet */
  function siderFor(h, ordPrSide) {
    return fastPlads(h) || sideforbrug(ordtal(h).ord, ordPrSide);
  }

  /** "Opslag", "Helside" eller "3 sider" – tom ved beregnet plads */
  function pladsNavn(h) {
    const n = fastPlads(h);
    if (!n) return '';
    if (n === 2) return 'Opslag';
    if (n === 1) return 'Helside';
    return fmtSider(n).replace(',0', '') + ' sider';
  }

  /** "1,5" – én decimal, dansk komma */
  function fmtSider(n) {
    return (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
  }

  // ---------- ARTIKEL-ID ----------
  const STANDARD_LINKS = {
    rediger: 'https://sndk.drpublish.aptoma.no/#write?id=[ID]',
    artikel: 'https://sn.dk/article/[ID]'
  };

  /**
   * Trækker artikel-id ud af et rent id, en DrPublish-URL eller en sn.dk-URL.
   * Returnerer null, hvis der ikke kan findes et gyldigt id.
   */
  function udtraekArtikelId(input) {
    if (input === null || input === undefined) return null;
    const s = String(input).replace(/\s+/g, '');
    if (!s) return null;
    let m = /drpublish\.aptoma\.no\/?#write\?(?:[^#]*&)?id=([^&#/]+)/i.exec(s);
    if (m) return gyldigtId(decodeURIComponent(m[1]));
    m = /sn\.dk\/article\/([^/?#&]+)/i.exec(s);
    if (m) return gyldigtId(decodeURIComponent(m[1]));
    if (/[/:?#=&]/.test(s)) return null; // en URL, vi ikke kender
    return gyldigtId(s);
  }

  function gyldigtId(id) {
    return /^[A-Za-z0-9_-]{1,64}$/.test(id) ? id : null;
  }

  function artikelLink(skabelon, id) {
    return String(skabelon).split('[ID]').join(encodeURIComponent(id));
  }

  // ---------- DROPBOX: OFFENTLIGT LINK ----------
  /**
   * Gør et offentligt Dropbox-link til en fil om til et direkte downloadlink,
   * der kan hentes uden login. Returnerer null, hvis det ikke er et fillink fra Dropbox.
   */
  function dropboxDirekteLink(input) {
    let u;
    try { u = new URL(String(input || '').trim()); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    if (!/^(www\.|dl\.)?dropbox\.com$|^dl\.dropboxusercontent\.com$/i.test(u.hostname)) return null;
    if (!/^\/(scl\/fi|s)\//.test(u.pathname)) return null; // kun links til en enkelt fil
    const p = new URLSearchParams(u.search);
    p.delete('dl'); p.delete('raw');
    p.set('dl', '1');
    return 'https://dl.dropboxusercontent.com' + u.pathname + '?' + p.toString();
  }

  /*
   * Kodet visningslink: gør Dropbox-adressen ulæselig i visningslinket (?v=…).
   * Det skjuler adressen for øjet, men er ikke kryptering – den kan afkodes.
   */
  const VK = 'produktionsplan';
  function b64url(bytes) {
    let s = ''; bytes.forEach((b) => { s += String.fromCharCode(b); });
    return (typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function fraB64url(t) {
    const s = t.replace(/-/g, '+').replace(/_/g, '/');
    const bin = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary');
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  }
  const bland = (bytes) => bytes.map((b, i) => b ^ VK.charCodeAt(i % VK.length) ^ (i * 7 & 255));

  /** Offentligt Dropbox-link → kort kode til ?v=. null hvis det ikke er et Dropbox-fillink. */
  function kodVisning(link) {
    const d = dropboxDirekteLink(link);
    if (!d) return null;
    const u = new URL(d);
    const p = new URLSearchParams(u.search); p.delete('dl');
    let s = u.pathname.replace(/^\/scl\/fi\//, '1').replace(/^\/s\//, '2');
    const q = p.toString().replace(/^rlkey=/, '!');
    if (q) s += '?' + q;
    return b64url(bland(Array.from(new TextEncoder().encode(s))));
  }

  /** Kode fra ?v= → direkte downloadlink til Dropbox-filen. null hvis koden er ugyldig. */
  function afkodVisning(kode) {
    try {
      if (!/^[A-Za-z0-9_-]{8,600}$/.test(String(kode || ''))) return null;
      const s = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bland(Array.from(fraB64url(kode)))));
      const m = /^([12])([^?]+)(?:\?(.*))?$/.exec(s);
      if (!m) return null;
      const sti = (m[1] === '1' ? '/scl/fi/' : '/s/') + m[2];
      const q = (m[3] || '').replace(/^!/, 'rlkey=');
      return dropboxDirekteLink('https://www.dropbox.com' + sti + (q ? '?' + q : ''));
    } catch (e) { return null; }
  }

  // ---------- DATA ----------
  const KOMMUNER = ['Faxe', 'Næstved', 'Slagelse', 'Sorø', 'Vordingborg'];
  const PRODUKTIONSSTATUS = ['Idé', 'Planlagt', 'I gang', 'Leveret', 'Redigeret', 'Færdig'];
  const UDGIVELSESSTATUS = ['Planlagt', 'Klar til udgivelse', 'Udgivet', 'Udskudt'];
  const PRIORITETER = ['Lav', 'Mellem', 'Høj', 'Meget høj', 'Top']; // online, frivillig

  function nytId() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return 'h-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  function standardIndstillinger() {
    const sidemaal = {};
    KOMMUNER.forEach((k) => { sidemaal[k] = [0, 3, 3, 3, 3, 3, 4]; });
    return {
      kalender: standardKalender(),
      ordPrSide: 850,
      sidemaal, // pr. kommune: [søn, man … lør]
      kommuner: KOMMUNER.slice(),
      journalister: [],
      links: Object.assign({}, STANDARD_LINKS),
      trykTid: '19:30', // avisen går i trykken dagen før kl. trykTid
      tidOgSted: { aktiv: true, ord: 100, ids: {} }, // ids: artikel-id pr. kommune
      opdateret: ''
    };
  }

  function nyHistorie(felter) {
    return Object.assign({
      id: nytId(),
      arbejdsrubrik: '',
      rubrik: '',
      journalister: [],
      kommune: '',
      artikelId: '',
      leveringDato: '',
      leveringTid: '',
      omfangForventet: '',
      omfangFaktisk: '',
      produktionsstatus: 'Planlagt',
      online: false,
      onlineDato: '',
      onlineTid: '',
      udgivelsesstatus: 'Planlagt',
      onlinePrioritet: '',
      print: false,
      printDato: '',
      printSider: '', // fast plads i avisen i sider (f.eks. 2 = opslag); tom = beregnet ud fra ordtal
      noter: '',
      fast: '', // 'tidogsted' for den faste Tid & Sted-rubrik
      opdateret: new Date().toISOString(),
      slettet: false
    }, felter || {});
  }

  /** Ordtal der bruges til print: faktisk hvis kendt, ellers forventet */
  function ordtal(h) {
    const f = Number(h.omfangFaktisk);
    if (h.omfangFaktisk !== '' && h.omfangFaktisk !== null && !isNaN(f) && f > 0) return { ord: f, faktisk: true };
    const e = Number(h.omfangForventet);
    return { ord: isNaN(e) ? 0 : e, faktisk: false };
  }

  // ---------- OVERBLIK TIL MAIL ----------
  /** "Af Anne Holm", "Af Anne Holm og Bo Jensen", "Af A, B og C" */
  function byline(journalister) {
    const j = (journalister || []).filter(Boolean);
    if (!j.length) return '';
    return 'Af ' + (j.length === 1 ? j[0] : j.slice(0, -1).join(', ') + ' og ' + j[j.length - 1]);
  }

  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /**
   * Overblik over én dag til en mail: byline, endelig rubrik og link til DrPublish.
   * opt = { printDato, onlineDato (eller fælles dato), print, online, kommuner (rækkefølge), links, kalender,
   *         nuDato, nuTid (i dag og klokken nu: online i dag deles op i udgivet og på vej) }
   * Returnerer { tekst, html, antal, advarsler: [{ titel, mangler: [...] }] }
   */
  function lavOverblik(historier, opt) {
    const hs = (historier || []).filter((h) => !h.slettet);
    const links = Object.assign({}, STANDARD_LINKS, opt.links || {});
    const advarsler = [];
    const linjer = [];
    const html = [];
    let antal = 0;

    function punkt(h, tid, status, prio) {
      antal++;
      const mangler = [];
      if (!h.rubrik) mangler.push('endelig rubrik');
      if (!h.artikelId) mangler.push('artikel-id');
      if (!(h.journalister || []).length && !h.fast) mangler.push('byline');
      const rubrik = h.rubrik || h.arbejdsrubrik || 'Uden rubrik';
      if (mangler.length && !advarsler.some((a) => a.id === h.id)) advarsler.push({ id: h.id, titel: rubrik, mangler });
      const by = byline(h.journalister);
      const url = h.artikelId ? artikelLink(links.rediger, h.artikelId) : '';
      const foran = tid ? tid.replace(':', '.') + '  ' : '';
      linjer.push(foran + rubrik + (h.rubrik ? '' : ' [arbejdsrubrik]') + (status ? ' (' + status + ')' : '') + (prio ? ' – prioritet: ' + prio : ''));
      if (by) linjer.push(by);
      linjer.push(url || 'Intet link til DrPublish endnu');
      linjer.push('');
      html.push('<p style="margin:0 0 12px">' + (tid ? escHtml(tid.replace(':', '.')) + ' &nbsp;' : '') +
        '<strong>' + escHtml(rubrik) + '</strong>' + (h.rubrik ? '' : ' <em>[arbejdsrubrik]</em>') +
        (status ? ' <span style="color:#8a5300">(' + escHtml(status) + ')</span>' : '') +
        (prio ? ' <span style="color:#a8261e">– prioritet: ' + escHtml(prio) + '</span>' : '') +
        (by ? '<br>' + escHtml(by) : '') + '<br>' +
        (url ? '<a href="' + escHtml(url) + '">' + escHtml(url) + '</a>' : '<em>Intet link til DrPublish endnu</em>') + '</p>');
    }

    const pDato = opt.printDato || opt.dato;
    const oDato = opt.onlineDato || opt.dato;
    const lille = (d, aar) => formatLang(d, aar).replace(/^./, (c) => c.toLowerCase());
    let titel;
    if (opt.print && opt.online && pDato !== oDato) titel = 'Overblik: online ' + lille(oDato) + ', papiravis ' + lille(pDato);
    else if (opt.print && opt.online) titel = 'Overblik for ' + lille(pDato, true);
    else if (opt.print) titel = 'Overblik for papiravisen ' + lille(pDato, true);
    else titel = 'Overblik for online ' + lille(oDato, true);
    linjer.push(titel, '');
    html.push('<h2 style="font-size:18px;margin:0 0 12px">' + escHtml(titel) + '</h2>');
    const medDato = opt.print && opt.online && pDato !== oDato;

    function printDel() {
      const h3 = 'Papiravisen' + (medDato ? ' ' + lille(pDato) : '');
      linjer.push(h3.toUpperCase(), '');
      html.push('<h3 style="font-size:16px;margin:16px 0 8px">' + escHtml(h3) + '</h3>');
      if (!erPrintdag(pDato, opt.kalender)) {
        linjer.push('Ingen papiravis denne dag.', '');
        html.push('<p><em>Ingen papiravis denne dag.</em></p>');
        return;
      }
      const paa = hs.filter((h) => h.print && h.printDato === pDato);
      const orden = (opt.kommuner || []).slice();
      paa.forEach((h) => { if (!orden.includes(h.kommune || '')) orden.push(h.kommune || ''); });
      let nogen = false;
      orden.forEach((k) => {
        const gruppe = paa.filter((h) => (h.kommune || '') === k)
          .sort((a, b) => (a.rubrik || a.arbejdsrubrik).localeCompare(b.rubrik || b.arbejdsrubrik, 'da'));
        if (!gruppe.length) return;
        nogen = true;
        linjer.push((k || 'Uden kommune').toUpperCase(), '');
        html.push('<p style="margin:12px 0 6px;text-transform:uppercase;letter-spacing:.04em;font-size:13px"><strong>' + escHtml(k || 'Uden kommune') + '</strong></p>');
        gruppe.forEach((h) => punkt(h));
      });
      if (!nogen) { linjer.push('Intet planlagt til papiravisen.', ''); html.push('<p><em>Intet planlagt til papiravisen.</em></p>'); }
    }
    function onlineDel() {
      const h3 = 'Online' + (medDato ? ' ' + lille(oDato) : '');
      linjer.push(h3.toUpperCase(), '');
      html.push('<h3 style="font-size:16px;margin:16px 0 8px">' + escHtml(h3) + '</h3>');
      const onl = hs.filter((h) => h.online && h.onlineDato === oDato)
        .sort((a, b) => (a.onlineTid || '99').localeCompare(b.onlineTid || '99'));
      if (!onl.length) { linjer.push('Intet planlagt online.', ''); html.push('<p><em>Intet planlagt online.</em></p>'); return; }
      // I dag: del op i det, der er udgivet, og det, der er på vej
      if (opt.nuDato && oDato === opt.nuDato) {
        const udgivet = onl.filter((h) => visUdgStatus(h, opt.nuDato, opt.nuTid || '00:00') === 'Udgivet');
        const paaVej = onl.filter((h) => !udgivet.includes(h));
        [['Udgivet', udgivet, false], ['På vej', paaVej, true]].forEach(([navn, liste, medStatus]) => {
          linjer.push(navn + ' (' + liste.length + ')', '');
          html.push('<p style="margin:12px 0 6px;font-size:13px"><strong>' + escHtml(navn) + '</strong> (' + liste.length + ')</p>');
          if (!liste.length) { linjer.push(navn === 'Udgivet' ? 'Intet udgivet endnu.' : 'Intet på vej.', ''); html.push('<p style="margin:0 0 12px"><em>' + (navn === 'Udgivet' ? 'Intet udgivet endnu.' : 'Intet på vej.') + '</em></p>'); }
          liste.forEach((h) => punkt(h, h.onlineTid || '', medStatus ? visUdgStatus(h, opt.nuDato, opt.nuTid || '00:00') : '', h.onlinePrioritet));
        });
        return;
      }
      onl.forEach((h) => punkt(h, h.onlineTid || '', '', h.onlinePrioritet));
    }
    // Kronologisk: den tidligste dato først; samme dato giver papiravisen først
    if (opt.print && opt.online && oDato < pDato) { onlineDel(); printDel(); }
    else { if (opt.print) printDel(); if (opt.online) onlineDel(); }
    return {
      tekst: linjer.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n',
      html: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.45">' + html.join('') + '</div>',
      antal, advarsler, titel
    };
  }

  /** Skal udgives online eller i papiravisen, men datoen er ukendt (artikelbank) */
  /** En idé: status Idé. Idéer ligger i deres egen liste, ikke i artikelbanken. */
  function erIde(h) {
    return !!h && !h.slettet && !h.fast && h.produktionsstatus === 'Idé';
  }

  function erIArtikelbank(h) {
    if (!h || h.slettet || h.fast || h.produktionsstatus === 'Idé') return false;
    if (!h.online && !h.print) return true; // slet ikke planlagt til udgivelse
    return (!!h.online && !h.onlineDato) || (!!h.print && !h.printDato);
  }

  // ---------- TID & STED ----------
  const TS_NAVN = 'Tid & Sted';
  const tsId = (dato, kommune) => 'tidogsted|' + dato + '|' + kommune;

  /**
   * Den faste Tid & Sted for hver kommune på en dag med papiravis.
   * Starter forfra hver dag (forventet ord fra indstillingerne, status Planlagt),
   * medmindre der er gemt en ændring for netop den dag og kommune.
   */
  function tidOgStedForDag(dato, historier, ind) {
    const ts = Object.assign({ aktiv: true, ord: 100, ids: {} }, (ind && ind.tidOgSted) || {});
    if (!ts.aktiv || !erPrintdag(dato, ind && ind.kalender)) return [];
    return ((ind && ind.kommuner) || KOMMUNER).map((k) => {
      const id = tsId(dato, k);
      const gemt = (historier || []).find((h) => h.id === id && !h.slettet);
      const fastId = (ts.ids || {})[k] || '';
      if (gemt) return Object.assign({}, gemt, { artikelId: gemt.artikelId || fastId });
      return nyHistorie({
        id, fast: 'tidogsted', virtuel: true, arbejdsrubrik: TS_NAVN, rubrik: TS_NAVN, kommune: k,
        artikelId: fastId, omfangForventet: Number(ts.ord) || 100, produktionsstatus: 'Planlagt',
        print: true, printDato: dato, opdateret: ''
      });
    });
  }

  /** Fletter to datasæt: nyeste version af hver historie vinder; indstillinger som helhed */
  function flet(a, b) {
    const map = new Map();
    [a, b].forEach((d) => (d && d.historier || []).forEach((h) => {
      const x = map.get(h.id);
      if (!x || (h.opdateret || '') > (x.opdateret || '')) map.set(h.id, h);
    }));
    const ia = a && a.indstillinger, ib = b && b.indstillinger;
    let ind = ia || ib;
    if (ia && ib) ind = (ib.opdateret || '') > (ia.opdateret || '') ? ib : ia;
    return { historier: Array.from(map.values()), indstillinger: ind || standardIndstillinger() };
  }

  // ---------- EXCEL-RÆKKER ----------
  const KOLONNER = [
    ['id', 'Id'], ['arbejdsrubrik', 'Arbejdsrubrik'], ['rubrik', 'Rubrik'],
    ['journalister', 'Journalister'], ['kommune', 'Kommune'], ['artikelId', 'Artikel-id'],
    ['leveringDato', 'Leveringsdato'], ['leveringTid', 'Færdigtidspunkt'],
    ['omfangForventet', 'Forventet ordtal'], ['omfangFaktisk', 'Faktisk ordtal'],
    ['produktionsstatus', 'Produktionsstatus'],
    ['online', 'Online'], ['onlineDato', 'Onlinedato'], ['onlineTid', 'Onlinetidspunkt'],
    ['udgivelsesstatus', 'Udgivelsesstatus'], ['onlinePrioritet', 'Prioritet online'],
    ['print', 'Print'], ['printDato', 'Printdato'], ['printSider', 'Fast plads (sider)'],
    ['noter', 'Noter'], ['fast', 'Type'], ['opdateret', 'Opdateret'], ['slettet', 'Slettet']
  ];

  const jaNej = (b) => (b ? 'ja' : 'nej');
  const fraJaNej = (v) => v === true || /^(ja|true|1|x)$/i.test(String(v || '').trim());

  /** Datasæt → { Historier, Printkalender, Indstillinger } som rækker (array af arrays) */
  function tilArk(data) {
    const historier = [KOLONNER.map((k) => k[1])];
    (data.historier || []).forEach((h) => {
      historier.push(KOLONNER.map(([f]) => {
        const v = h[f];
        if (f === 'journalister') return (v || []).join('; ');
        if (f === 'online' || f === 'print' || f === 'slettet') return jaNej(v);
        return v === undefined || v === null ? '' : v;
      }));
    });
    const ind = data.indstillinger || standardIndstillinger();
    const kal = [['Dato', 'Type', 'Note', 'Produktionsdag', 'Trykdeadline']];
    (ind.kalender.udenPapiravis || []).forEach((x) => kal.push([x.dato, 'Ingen papiravis', x.note || '']));
    (ind.kalender.ekstraUdgivelser || []).forEach((x) => kal.push([x.dato, 'Ekstra udgivelse', x.note || '']));
    (ind.kalender.saerligePlaner || []).forEach((x) => kal.push([x.dato, 'Særlig plan', '', x.produktionsdag || '', x.trykTid || '']));
    const rest = Object.assign({}, ind);
    rest.kalender = { ugedage: ind.kalender.ugedage };
    const indst = [['Nøgle', 'Værdi']];
    Object.keys(rest).forEach((k) => indst.push([k, JSON.stringify(rest[k])]));
    return { Historier: historier, Printkalender: kal, Indstillinger: indst };
  }

  /** { Historier, Printkalender, Indstillinger } som rækker → datasæt */
  function fraArk(ark) {
    const ind = standardIndstillinger();
    (ark.Indstillinger || []).slice(1).forEach(([k, v]) => {
      if (!k) return;
      try { ind[k] = JSON.parse(v); } catch (e) { /* spring over */ }
    });
    ind.kalender = Object.assign(standardKalender(), ind.kalender || {});
    ind.kalender.udenPapiravis = [];
    ind.kalender.ekstraUdgivelser = [];
    ind.kalender.saerligePlaner = [];
    (ark.Printkalender || []).slice(1).forEach(([d, type, note, prod, tryk]) => {
      const dato = normaliserDato(d);
      if (!dato) return;
      if (/særlig|saerlig|plan/i.test(type || '')) {
        ind.kalender.saerligePlaner.push({ dato, produktionsdag: normaliserDato(prod), trykTid: normaliserTid(tryk) });
        return;
      }
      const liste = /ekstra/i.test(type || '') ? ind.kalender.ekstraUdgivelser : ind.kalender.udenPapiravis;
      liste.push({ dato, note: note ? String(note) : '' });
    });
    ind.links = Object.assign({}, STANDARD_LINKS, ind.links || {});

    const rows = ark.Historier || [];
    const hoved = (rows[0] || []).map((x) => String(x || '').trim());
    const idx = {};
    KOLONNER.forEach(([f, navn]) => { idx[f] = hoved.indexOf(navn); });
    const historier = [];
    rows.slice(1).forEach((r) => {
      if (!r || r.every((c) => c === '' || c === null || c === undefined)) return;
      const g = (f) => (idx[f] >= 0 ? r[idx[f]] : '');
      const h = nyHistorie({
        id: String(g('id') || '') || nytId(),
        arbejdsrubrik: String(g('arbejdsrubrik') || ''),
        rubrik: String(g('rubrik') || ''),
        journalister: String(g('journalister') || '').split(/[;,]/).map((s) => s.trim()).filter(Boolean),
        kommune: String(g('kommune') || ''),
        artikelId: udtraekArtikelId(g('artikelId')) || '',
        leveringDato: normaliserDato(g('leveringDato')),
        leveringTid: normaliserTid(g('leveringTid')),
        omfangForventet: g('omfangForventet') === '' ? '' : Number(g('omfangForventet')) || '',
        omfangFaktisk: g('omfangFaktisk') === '' ? '' : Number(g('omfangFaktisk')) || '',
        produktionsstatus: String(g('produktionsstatus') || 'Planlagt'),
        online: fraJaNej(g('online')),
        onlineDato: normaliserDato(g('onlineDato')),
        onlineTid: normaliserTid(g('onlineTid')),
        udgivelsesstatus: String(g('udgivelsesstatus') || 'Planlagt'),
        onlinePrioritet: PRIORITETER.includes(String(g('onlinePrioritet') || '')) ? String(g('onlinePrioritet')) : '',
        print: fraJaNej(g('print')),
        printDato: normaliserDato(g('printDato')),
        printSider: Number(String(g('printSider') || '').replace(',', '.')) > 0 ? Number(String(g('printSider')).replace(',', '.')) : '',
        noter: String(g('noter') || ''),
        fast: String(g('fast') || ''),
        opdateret: String(g('opdateret') || ''),
        slettet: fraJaNej(g('slettet'))
      });
      historier.push(h);
    });
    return { historier, indstillinger: ind };
  }

  const PP = {
    TZ, erGyldigDato, plusDage, forskelDage, ugedag, iDag, nuTid, printStatus, visUdgStatus, ugenummer, lav,
    formatLang, formatKort, dagsNavn, dageFra, normaliserDato, normaliserTid,
    UGEDAGE, UGEDAGE_KORT, MAANEDER,
    standardKalender, erPrintdag, printdagNote, naestePrintdag, printdagFraOgMed, kommendePrintdage, avisForDag, aviserForDag, avisNavn,
    saerligPlan, produktionsdag, trykdeadline,
    paaskedag, danskeHelligdage,
    sideforbrug, fmtSider, fastPlads, siderFor, pladsNavn,
    STANDARD_LINKS, udtraekArtikelId, artikelLink, dropboxDirekteLink, kodVisning, afkodVisning,
    KOMMUNER, PRODUKTIONSSTATUS, UDGIVELSESSTATUS, PRIORITETER,
    nytId, standardIndstillinger, nyHistorie, ordtal, flet, erIArtikelbank, erIde, byline, lavOverblik,
    TS_NAVN, tsId, tidOgStedForDag,
    KOLONNER, tilArk, fraArk
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PP;
  else root.PP = PP;
})(typeof globalThis !== 'undefined' ? globalThis : this);
