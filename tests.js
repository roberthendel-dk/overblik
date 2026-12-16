/*
 * Automatiske tests af kernemodulet. Køres af test.html i browseren
 * (og kan også køres i Node: node -e "require('./tests.js').koer(require('./kerne.js'))").
 */
(function (root) {
  'use strict';

  function test(PP) {
    const T = [];
    const t = (navn, fn) => T.push({ navn, fn });
    const lig = (a, b, besked) => {
      const A = JSON.stringify(a), B = JSON.stringify(b);
      if (A !== B) throw new Error((besked ? besked + ': ' : '') + 'forventede ' + B + ', fik ' + A);
    };
    const kal = (fn) => { const k = PP.standardKalender(); if (fn) fn(k); return k; };

    // --- Datoer og firedagesoverblik ---
    t('Startdato tor. 31/12 2026 giver 31/12, 1/1, 2/1 og søn. 3/1 2027', () => {
      lig(PP.dageFra('2026-12-31', 4), ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
      lig(PP.ugedag('2026-12-31'), 4, 'torsdag');
      lig(PP.ugedag('2027-01-03'), 0, 'søndag');
    });
    t('Ugeskifte: lør. 12/12 2026 → 12, 13, 14, 15', () => {
      lig(PP.dageFra('2026-12-12', 4), ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15']);
    });
    t('Månedsskifte: 29/11 2026 → 29, 30, 1/12, 2/12', () => {
      lig(PP.dageFra('2026-11-29', 4), ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
    });
    t('Skudår: 28/2 2028 → 28/2, 29/2, 1/3, 2/3', () => {
      lig(PP.dageFra('2028-02-28', 4), ['2028-02-28', '2028-02-29', '2028-03-01', '2028-03-02']);
      lig(PP.dageFra('2027-02-27', 3), ['2027-02-27', '2027-02-28', '2027-03-01'], 'ikke skudår');
    });
    t('Sommertid starter 28/3 2027 – ingen dobbelte eller manglende dage', () => {
      lig(PP.dageFra('2027-03-27', 4), ['2027-03-27', '2027-03-28', '2027-03-29', '2027-03-30']);
    });
    t('Sommertid slutter 31/10 2027 – ingen dobbelte eller manglende dage', () => {
      lig(PP.dageFra('2027-10-30', 4), ['2027-10-30', '2027-10-31', '2027-11-01', '2027-11-02']);
    });
    t('Et helt år frem giver 365 forskellige datoer i rækkefølge', () => {
      let d = '2027-01-01'; const set = new Set();
      for (let i = 0; i < 365; i++) { set.add(d); const n = PP.plusDage(d, 1); if (n <= d) throw new Error('ikke stigende ved ' + d); d = n; }
      lig(set.size, 365); lig(d, '2028-01-01');
    });
    t('Bladring: én dag, fire dage og tilbage', () => {
      lig(PP.plusDage('2026-12-13', 1), '2026-12-14');
      lig(PP.plusDage('2026-12-13', -1), '2026-12-12');
      lig(PP.plusDage('2026-12-30', 4), '2027-01-03');
      lig(PP.plusDage('2027-01-02', -4), '2026-12-29');
    });
    t('"I dag" følger dansk tid omkring midnat', () => {
      // 23:30 UTC den 13/12 er 00:30 dansk tid den 14/12
      lig(PP.iDag(new Date(Date.UTC(2026, 11, 13, 23, 30))), '2026-12-14');
      lig(PP.iDag(new Date(Date.UTC(2026, 11, 13, 22, 30))), '2026-12-13');
      // sommertid: 22:30 UTC den 30/6 er 00:30 den 1/7
      lig(PP.iDag(new Date(Date.UTC(2027, 5, 30, 22, 30))), '2027-07-01');
    });
    t('Dagsnavne og dansk formatering', () => {
      lig(PP.dagsNavn('2026-12-13', '2026-12-13'), 'I dag');
      lig(PP.dagsNavn('2026-12-14', '2026-12-13'), 'I morgen');
      lig(PP.dagsNavn('2026-12-15', '2026-12-13'), 'I overmorgen');
      lig(PP.dagsNavn('2026-12-16', '2026-12-13'), 'Onsdag');
      lig(PP.formatLang('2026-12-14'), 'Mandag 14. december');
      lig(PP.ugenummer('2026-12-14'), 51);
      lig(PP.ugenummer('2027-01-01'), 53, '1/1 2027 ligger i uge 53 af 2026');
      lig(PP.ugenummer('2027-01-04'), 1);
    });

    // --- Avisen i trykken ---
    t('Avisen går i trykken dagen før kl. 19.30', () => {
      lig(PP.printStatus('2026-12-16', '2026-12-15', '19:29'), '');
      lig(PP.printStatus('2026-12-16', '2026-12-15', '19:30'), 'trykken');
      lig(PP.printStatus('2026-12-16', '2026-12-15', '23:59'), 'trykken');
      lig(PP.printStatus('2026-12-16', '2026-12-16', '06:00'), 'udkommet');
      lig(PP.printStatus('2026-12-16', '2026-12-20', '12:00'), 'udkommet');
      lig(PP.printStatus('2026-12-16', '2026-12-14', '22:00'), '');
      lig(PP.printStatus('2026-12-21', '2026-12-20', '19:45'), 'trykken', 'mandagsavis søndag aften');
      lig(PP.printStatus('2026-12-16', '2026-12-15', '19:45', '20:00'), '', 'anden trykdeadline');
    });
    t('Udgivet vises som Klar til udgivelse, indtil tidspunktet er passeret', () => {
      const h = { udgivelsesstatus: 'Udgivet', onlineDato: '2026-12-15', onlineTid: '18:00' };
      lig(PP.visUdgStatus(h, '2026-12-15', '17:59'), 'Klar til udgivelse');
      lig(PP.visUdgStatus(h, '2026-12-15', '18:00'), 'Udgivet');
      lig(PP.visUdgStatus(h, '2026-12-14', '23:00'), 'Klar til udgivelse', 'dagen før');
      lig(PP.visUdgStatus(h, '2026-12-16', '05:00'), 'Udgivet', 'dagen efter');
      lig(PP.visUdgStatus({ udgivelsesstatus: 'Udgivet', onlineDato: '2026-12-15', onlineTid: '' }, '2026-12-15', '08:00'), 'Udgivet', 'uden klokkeslæt');
      lig(PP.visUdgStatus({ udgivelsesstatus: 'Planlagt', onlineDato: '2026-12-15', onlineTid: '06:00' }, '2026-12-15', '20:00'), 'Planlagt', 'ændrer ikke andre statusser');
    });
    t('Klokkeslæt i dansk tid', () => {
      lig(PP.nuTid(new Date(Date.UTC(2026, 11, 15, 18, 30))), '19:30');
      lig(PP.nuTid(new Date(Date.UTC(2027, 5, 15, 17, 30))), '19:30', 'sommertid');
    });

    // --- Udgivelseskalender ---
    t('Standard: mandag–lørdag er printdage, søndag ikke', () => {
      lig(PP.dageFra('2026-12-13', 7).map((d) => PP.erPrintdag(d, kal())), [false, true, true, true, true, true, true]);
    });
    t('Næste printdag fra lør. 2/1 2027 er man. 4/1', () => {
      lig(PP.naestePrintdag('2027-01-02', kal()), '2027-01-04');
    });
    t('Næste printdag fra søndag er mandag', () => {
      lig(PP.naestePrintdag('2026-12-13', kal()), '2026-12-14');
    });
    t('Med 25. og 26/12 uden papiravis: fra tor. 24/12 2026 → man. 28/12', () => {
      const k = kal((k) => { k.udenPapiravis.push({ dato: '2026-12-25', note: 'Juledag' }, { dato: '2026-12-26', note: '2. juledag' }); });
      lig(PP.erPrintdag('2026-12-26', k), false);
      lig(PP.naestePrintdag('2026-12-24', k), '2026-12-28');
      lig(PP.printdagNote('2026-12-26', k), '2. juledag');
    });
    t('Ekstra udgivelse gør en søndag til printdag', () => {
      const k = kal((k) => { k.ekstraUdgivelser.push({ dato: '2026-12-20', note: 'Særudgave' }); });
      lig(PP.erPrintdag('2026-12-20', k), true);
      lig(PP.naestePrintdag('2026-12-19', k), '2026-12-20');
    });
    t('Ekstra udgivelse vinder over dato uden papiravis', () => {
      const k = kal((k) => { k.udenPapiravis.push({ dato: '2026-12-26' }); k.ekstraUdgivelser.push({ dato: '2026-12-26' }); });
      lig(PP.erPrintdag('2026-12-26', k), true);
    });
    t('Fravalgt ugedag (lørdag) springes over', () => {
      const k = kal((k) => { k.ugedage[6] = false; });
      lig(PP.naestePrintdag('2026-12-18', k), '2026-12-21');
    });
    t('Ingen printdage giver en tydelig fejl i stedet for en uendelig løkke', () => {
      const k = kal((k) => { k.ugedage = [false, false, false, false, false, false, false]; });
      let fejl = null;
      try { PP.naestePrintdag('2026-12-13', k); } catch (e) { fejl = e; }
      if (!fejl) throw new Error('forventede en fejl');
    });
    t('Under hver dag står avisen, der udkommer dagen efter', () => {
      const k = kal();
      lig(PP.avisForDag('2026-12-14', k), '2026-12-15', 'mandag → tirsdagsavisen');
      lig(PP.avisForDag('2026-12-18', k), '2026-12-19', 'fredag → lørdagsavisen');
      lig(PP.avisForDag('2026-12-19', k), '', 'lørdag → ingen avis');
      lig(PP.avisForDag('2026-12-20', k), '2026-12-21', 'søndag → mandagsavisen');
      const jul = kal((k) => { k.udenPapiravis.push({ dato: '2026-12-25' }, { dato: '2026-12-26' }); });
      lig(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'].map((d) => PP.avisForDag(d, jul)), ['2026-12-24', '', '', '', '2026-12-28']);
      lig(PP.avisNavn('2026-12-15'), 'tirsdagsavisen 15/12');
      lig(PP.avisNavn('2026-12-21'), 'mandagsavisen 21/12');
    });
    t('Særlig udgivelsesplan: anden produktionsdag og trykdeadline', () => {
      const k = kal((k) => {
        k.udenPapiravis.push({ dato: '2026-12-25' }, { dato: '2026-12-26' });
        k.saerligePlaner.push({ dato: '2026-12-24', produktionsdag: '2026-12-22', trykTid: '14:00' });
      });
      lig(PP.produktionsdag('2026-12-24', k), '2026-12-22');
      lig(PP.produktionsdag('2026-12-23', k), '2026-12-22', 'uden plan: dagen før');
      lig(PP.aviserForDag('2026-12-22', k), ['2026-12-23', '2026-12-24'], 'to aviser samme dag');
      lig(PP.aviserForDag('2026-12-23', k), [], 'den 23. laver ingen avis');
      lig(PP.trykdeadline('2026-12-24', k, '19:30'), '14:00');
      lig(PP.trykdeadline('2026-12-23', k, '19:30'), '19:30');
      lig(PP.printStatus('2026-12-24', '2026-12-22', '13:59', '19:30', k), '');
      lig(PP.printStatus('2026-12-24', '2026-12-22', '14:00', '19:30', k), 'trykken');
      lig(PP.printStatus('2026-12-24', '2026-12-23', '08:00', '19:30', k), 'trykken', 'dagen efter produktionsdagen');
    });
    t('Særlig plan overlever Excel', () => {
      const ind = PP.standardIndstillinger();
      ind.kalender.saerligePlaner.push({ dato: '2026-12-24', produktionsdag: '2026-12-22', trykTid: '14:00' });
      lig(PP.fraArk(PP.tilArk({ historier: [], indstillinger: ind })).indstillinger.kalender.saerligePlaner, ind.kalender.saerligePlaner);
    });
    t('Kommende printdage springer søndag over', () => {
      lig(PP.kommendePrintdage('2026-12-12', 3, kal()), ['2026-12-12', '2026-12-14', '2026-12-15']);
    });
    t('Påskedag og helligdage', () => {
      lig(PP.paaskedag(2027), '2027-03-28');
      lig(PP.paaskedag(2026), '2026-04-05');
      const h = PP.danskeHelligdage(2027);
      const find = (n) => h.find((x) => x.note === n).dato;
      lig(find('Langfredag'), '2027-03-26');
      lig(find('Kristi himmelfartsdag'), '2027-05-06');
      lig(find('2. pinsedag'), '2027-05-17');
    });

    // --- Sideforbrug ---
    t('Sideforbrug og formatering med én decimal', () => {
      lig(PP.fmtSider(PP.sideforbrug(1275, 850)), '1,5');
      lig(PP.fmtSider(PP.sideforbrug(0, 850)), '0,0');
      lig(PP.ordtal({ omfangForventet: 600, omfangFaktisk: '' }), { ord: 600, faktisk: false });
      lig(PP.ordtal({ omfangForventet: 600, omfangFaktisk: 720 }), { ord: 720, faktisk: true });
    });

    t('Fast plads i avisen: opslag tæller 2 sider uanset ordtal', () => {
      lig(PP.siderFor({ omfangForventet: 600, printSider: 2 }, 850), 2);
      lig(PP.siderFor({ omfangForventet: 1700, printSider: '' }, 850), 2, 'beregnet');
      lig(PP.siderFor({ omfangForventet: 1700, printSider: 1 }, 850), 1, 'helside');
      lig([PP.pladsNavn({ printSider: 2 }), PP.pladsNavn({ printSider: 1 }), PP.pladsNavn({ printSider: 3 }), PP.pladsNavn({ printSider: 1.5 }), PP.pladsNavn({})], ['Opslag', 'Helside', '3 sider', '1,5 sider', '']);
      const h = PP.nyHistorie({ id: 'o1', arbejdsrubrik: 'Billedserie', print: true, printDato: '2026-12-17', printSider: 2, opdateret: '2026-12-16T10:00:00Z' });
      lig(PP.fraArk(PP.tilArk({ historier: [h], indstillinger: PP.standardIndstillinger() })).historier[0].printSider, 2, 'Excel');
    });

    // --- Artikel-id ---
    t('Rent id, DrPublish-URL og sn.dk-URL giver samme id', () => {
      lig(PP.udtraekArtikelId('12345678'), '12345678');
      lig(PP.udtraekArtikelId(' 12345678 '), '12345678');
      lig(PP.udtraekArtikelId('https://sndk.drpublish.aptoma.no/#write?id=12345678'), '12345678');
      lig(PP.udtraekArtikelId('https://sn.dk/article/12345678'), '12345678');
      lig(PP.udtraekArtikelId('https://sn.dk/article/12345678?utm=x'), '12345678');
    });
    t('Ugyldigt input giver null', () => {
      lig(PP.udtraekArtikelId(''), null);
      lig(PP.udtraekArtikelId('https://example.com/123'), null);
      lig(PP.udtraekArtikelId('<script>'), null);
      lig(PP.udtraekArtikelId('https://sndk.drpublish.aptoma.no/#write'), null);
    });
    t('Begge links bygges korrekt ud fra id', () => {
      lig(PP.artikelLink(PP.STANDARD_LINKS.rediger, '12345678'), 'https://sndk.drpublish.aptoma.no/#write?id=12345678');
      lig(PP.artikelLink(PP.STANDARD_LINKS.artikel, '12345678'), 'https://sn.dk/article/12345678');
    });

    // --- Artikelbank ---
    t('Artikelbank: online eller print uden dato', () => {
      lig(PP.erIArtikelbank({ online: true, onlineDato: '' }), true);
      lig(PP.erIArtikelbank({ print: true, printDato: '' }), true);
      lig(PP.erIArtikelbank({ online: true, onlineDato: '2026-12-14', print: true, printDato: '' }), true);
      lig(PP.erIArtikelbank({ online: true, onlineDato: '2026-12-14', print: true, printDato: '2026-12-15' }), false);
      lig(PP.erIArtikelbank({ online: false, print: false, leveringDato: '2026-12-14' }), true, 'leveret, men ikke planlagt');
      lig(PP.erIArtikelbank({ online: true, onlineDato: '2026-12-14', print: false }), false, 'planlagt online');
      lig(PP.erIArtikelbank({ fast: 'tidogsted', print: true, printDato: '' }), false, 'Tid & Sted');
      lig(PP.erIArtikelbank({ print: true, printDato: '', slettet: true }), false, 'slettet');
    });
    t('Idéer ligger for sig selv, ikke i artikelbanken', () => {
      const ide = { produktionsstatus: 'Idé', online: false, print: false };
      lig(PP.erIde(ide), true);
      lig(PP.erIArtikelbank(ide), false);
      const planlagt = Object.assign({}, ide, { produktionsstatus: 'Planlagt' });
      lig([PP.erIde(planlagt), PP.erIArtikelbank(planlagt)], [false, true], 'idé bliver til artikel');
      lig(PP.erIde({ produktionsstatus: 'Idé', slettet: true }), false, 'slettet');
      lig(PP.erIde({ produktionsstatus: 'Idé', fast: 'tidogsted' }), false, 'Tid & Sted');
    });
    t('Ukendt udgivelse overlever Excel', () => {
      const h = PP.nyHistorie({ id: 'b1', arbejdsrubrik: 'Bank', online: true, print: true, opdateret: '2026-12-13T10:00:00Z' });
      const ud = PP.fraArk(PP.tilArk({ historier: [h], indstillinger: PP.standardIndstillinger() }));
      lig(PP.erIArtikelbank(ud.historier[0]), true);
      lig([ud.historier[0].online, ud.historier[0].print, ud.historier[0].onlineDato, ud.historier[0].printDato], [true, true, '', '']);
    });

    // --- Overblik til mail ---
    t('Byline på dansk', () => {
      lig(PP.byline(['Anne Holm']), 'Af Anne Holm');
      lig(PP.byline(['Anne Holm', 'Bo Jensen']), 'Af Anne Holm og Bo Jensen');
      lig(PP.byline(['A', 'B', 'C']), 'Af A, B og C');
      lig(PP.byline([]), '');
    });
    t('Overblik: rubrik, byline og DrPublish-link pr. kommune', () => {
      const hs = [
        PP.nyHistorie({ id: '1', rubrik: 'Ny skole i Næstved', journalister: ['Anne Holm'], kommune: 'Næstved', artikelId: '111', print: true, printDato: '2026-12-15' }),
        PP.nyHistorie({ id: '2', arbejdsrubrik: 'Bager fylder 90', journalister: [], kommune: 'Faxe', print: true, printDato: '2026-12-15' }),
        PP.nyHistorie({ id: '3', rubrik: 'Andet døgn', kommune: 'Faxe', print: true, printDato: '2026-12-16' })
      ];
      const o = PP.lavOverblik(hs, { dato: '2026-12-15', print: true, online: false, kommuner: ['Faxe', 'Næstved'] });
      lig(o.antal, 2);
      if (o.tekst.indexOf('https://sndk.drpublish.aptoma.no/#write?id=111') < 0) throw new Error('link mangler');
      if (o.tekst.indexOf('Af Anne Holm') < 0) throw new Error('byline mangler');
      if (o.tekst.indexOf('FAXE') > o.tekst.indexOf('NÆSTVED')) throw new Error('kommunerækkefølge');
      if (o.tekst.indexOf('Andet døgn') >= 0) throw new Error('forkert dag med');
      lig(o.advarsler.map((a) => a.mangler), [['endelig rubrik', 'artikel-id', 'byline']]);
    });
    t('Overblik med én dato til print og en anden til online', () => {
      const hs = [
        PP.nyHistorie({ id: 'p', rubrik: 'Printhistorie', kommune: 'Faxe', print: true, printDato: '2026-12-15' }),
        PP.nyHistorie({ id: 'o', rubrik: 'Onlinehistorie', online: true, onlineDato: '2026-12-14', onlineTid: '09:00' }),
        PP.nyHistorie({ id: 'x', rubrik: 'Forkert dag', online: true, onlineDato: '2026-12-15' })
      ];
      const o = PP.lavOverblik(hs, { printDato: '2026-12-15', onlineDato: '2026-12-14', print: true, online: true, kommuner: ['Faxe'] });
      lig(o.antal, 2);
      lig(o.titel, 'Overblik: online mandag 14. december, papiravis tirsdag 15. december');
      if (o.tekst.indexOf('Forkert dag') >= 0) throw new Error('online fra forkert dag er med');
      if (o.tekst.indexOf('ONLINE MANDAG') > o.tekst.indexOf('PAPIRAVISEN TIRSDAG')) throw new Error('ikke kronologisk');
    });
    t('Overblik i dag: online deles op i udgivet og på vej', () => {
      const hs = [
        PP.nyHistorie({ id: 'a', rubrik: 'Ude allerede', online: true, onlineDato: '2026-12-15', onlineTid: '07:00', udgivelsesstatus: 'Udgivet' }),
        PP.nyHistorie({ id: 'b', rubrik: 'Lagt på tid', online: true, onlineDato: '2026-12-15', onlineTid: '18:00', udgivelsesstatus: 'Udgivet' }),
        PP.nyHistorie({ id: 'c', rubrik: 'Ikke klar', online: true, onlineDato: '2026-12-15', onlineTid: '20:00', udgivelsesstatus: 'Planlagt' })
      ];
      const o = PP.lavOverblik(hs, { onlineDato: '2026-12-15', online: true, print: false, nuDato: '2026-12-15', nuTid: '12:00' });
      const i = (s) => o.tekst.indexOf(s);
      if (!(i('Udgivet (1)') < i('Ude allerede') && i('Ude allerede') < i('På vej (2)') && i('På vej (2)') < i('Lagt på tid'))) throw new Error(o.tekst);
      if (i('Lagt på tid (Klar til udgivelse)') < 0 || i('Ikke klar (Planlagt)') < 0) throw new Error('status mangler');
      const andenDag = PP.lavOverblik(hs, { onlineDato: '2026-12-15', online: true, print: false, nuDato: '2026-12-14', nuTid: '12:00' });
      if (andenDag.tekst.indexOf('På vej') >= 0) throw new Error('kun i dag skal deles op');
    });
    t('Prioritet online: frivillig, med i overblik og Excel', () => {
      const h = PP.nyHistorie({ id: 'p1', rubrik: 'Stor sag', online: true, onlineDato: '2026-12-16', onlinePrioritet: 'Top', opdateret: '2026-12-15T10:00:00Z' });
      lig(PP.nyHistorie({}).onlinePrioritet, '', 'tom som standard');
      const o = PP.lavOverblik([h], { onlineDato: '2026-12-16', online: true, print: false });
      if (o.tekst.indexOf('Stor sag – prioritet: Top') < 0) throw new Error(o.tekst);
      lig(PP.fraArk(PP.tilArk({ historier: [h], indstillinger: PP.standardIndstillinger() })).historier[0].onlinePrioritet, 'Top');
    });
    t('Overblik på søndag: ingen papiravis', () => {
      const o = PP.lavOverblik([], { dato: '2026-12-13', print: true, online: true, kommuner: [] });
      if (o.tekst.indexOf('Ingen papiravis') < 0) throw new Error('mangler besked');
      lig(o.antal, 0);
    });

    // --- Offentligt Dropbox-link ---
    t('Offentligt Dropbox-link bliver til direkte download', () => {
      lig(PP.dropboxDirekteLink('https://www.dropbox.com/scl/fi/abc123/produktionsplan.xlsx?rlkey=xyz&st=q1&dl=0'),
        'https://dl.dropboxusercontent.com/scl/fi/abc123/produktionsplan.xlsx?rlkey=xyz&st=q1&dl=1');
      lig(PP.dropboxDirekteLink('https://www.dropbox.com/s/abc/plan.xlsx?dl=0'), 'https://dl.dropboxusercontent.com/s/abc/plan.xlsx?dl=1');
      lig(PP.dropboxDirekteLink(' https://dl.dropboxusercontent.com/scl/fi/a/b.xlsx?rlkey=k&raw=1 '), 'https://dl.dropboxusercontent.com/scl/fi/a/b.xlsx?rlkey=k&dl=1');
    });
    t('Andre links afvises', () => {
      lig(PP.dropboxDirekteLink('https://www.dropbox.com/scl/fo/mappe?rlkey=x'), null, 'mappelink');
      lig(PP.dropboxDirekteLink('https://evil.example.com/scl/fi/a/b.xlsx'), null);
      lig(PP.dropboxDirekteLink('https://dropbox.com.evil.com/scl/fi/a/b.xlsx'), null);
      lig(PP.dropboxDirekteLink('javascript:alert(1)'), null);
      lig(PP.dropboxDirekteLink(''), null);
    });

    // --- Tid & Sted ---
    t('Tid & Sted: én pr. kommune på dage med papiravis, 100 ord og Planlagt', () => {
      const ind = PP.standardIndstillinger();
      ind.tidOgSted.ids = { 'Næstved': '777' };
      const ts = PP.tidOgStedForDag('2026-12-15', [], ind);
      lig(ts.length, 5);
      const n = ts.find((h) => h.kommune === 'Næstved');
      lig([n.omfangForventet, n.produktionsstatus, n.artikelId, n.print, n.printDato, n.online, n.leveringDato], [100, 'Planlagt', '777', true, '2026-12-15', false, '']);
      lig(PP.tidOgStedForDag('2026-12-13', [], ind).length, 0, 'søndag');
    });
    t('Tid & Sted: ændring gælder kun den dag, næste dag starter forfra', () => {
      const ind = PP.standardIndstillinger();
      const gemt = PP.nyHistorie({ id: PP.tsId('2026-12-15', 'Faxe'), fast: 'tidogsted', kommune: 'Faxe', omfangFaktisk: 140, produktionsstatus: 'Færdig', print: true, printDato: '2026-12-15' });
      lig(PP.tidOgStedForDag('2026-12-15', [gemt], ind).find((h) => h.kommune === 'Faxe').produktionsstatus, 'Færdig');
      lig(PP.tidOgStedForDag('2026-12-16', [gemt], ind).find((h) => h.kommune === 'Faxe').produktionsstatus, 'Planlagt');
      gemt.slettet = true;
      lig(PP.tidOgStedForDag('2026-12-15', [gemt], ind).find((h) => h.kommune === 'Faxe').produktionsstatus, 'Planlagt', 'nulstillet');
    });
    t('Tid & Sted kan slås fra', () => {
      const ind = PP.standardIndstillinger(); ind.tidOgSted.aktiv = false;
      lig(PP.tidOgStedForDag('2026-12-15', [], ind).length, 0);
    });

    t('Kodet visningslink: frem og tilbage, uden Dropbox-adressen i klartekst', () => {
      const link = 'https://www.dropbox.com/scl/fi/q8testid000eksempel01/produktionsplan.xlsx?rlkey=eksempelnoegle0000000test&dl=0';
      const kode = PP.kodVisning(link);
      if (!/^[A-Za-z0-9_-]+$/.test(kode)) throw new Error('ugyldige tegn: ' + kode);
      if (/dropbox|rlkey|produktionsplan|q8testid/i.test(kode)) throw new Error('adressen kan læses i koden');
      lig(PP.afkodVisning(kode), PP.dropboxDirekteLink(link));
      const s = PP.kodVisning('https://www.dropbox.com/s/abc123/plan.xlsx?dl=0');
      lig(PP.afkodVisning(s), 'https://dl.dropboxusercontent.com/s/abc123/plan.xlsx?dl=1');
      const st = 'https://www.dropbox.com/scl/fi/a1/b.xlsx?rlkey=k1&st=z9&dl=0';
      lig(PP.afkodVisning(PP.kodVisning(st)), PP.dropboxDirekteLink(st));
    });
    t('Kodet visningslink: ugyldige koder afvises', () => {
      lig(PP.kodVisning('https://example.com/x'), null);
      lig(PP.afkodVisning(''), null);
      lig(PP.afkodVisning('abc'), null);
      lig(PP.afkodVisning('AAAAAAAAAAAAAAAAAAAA'), null);
      lig(PP.afkodVisning('<script>alert(1)</script>'), null);
    });

    // --- Excel og fletning ---
    t('Excel-rækker: frem og tilbage uden tab', () => {
      const ind = PP.standardIndstillinger();
      ind.kalender.udenPapiravis.push({ dato: '2026-12-25', note: 'Juledag' });
      ind.kalender.ekstraUdgivelser.push({ dato: '2026-12-20', note: 'Særudgave' });
      ind.journalister = ['Anna', 'Bo'];
      const h = PP.nyHistorie({ id: 'x1', arbejdsrubrik: 'Test', journalister: ['Anna', 'Bo'], kommune: 'Faxe',
        artikelId: '123', leveringDato: '2026-12-13', leveringTid: '14:00', omfangForventet: 600,
        print: true, printDato: '2026-12-14', online: true, onlineDato: '2026-12-13', onlineTid: '18:00', opdateret: '2026-12-13T10:00:00Z' });
      const ud = PP.fraArk(PP.tilArk({ historier: [h], indstillinger: ind }));
      lig(ud.historier[0], h);
      lig(ud.indstillinger.kalender, ind.kalender);
      lig(ud.indstillinger.journalister, ['Anna', 'Bo']);
    });
    t('Datoer redigeret i Excel (serienummer og dd-mm-åååå) læses korrekt', () => {
      lig(PP.normaliserDato(46370), '2026-12-14');
      lig(PP.normaliserDato('14-12-2026'), '2026-12-14');
      lig(PP.normaliserDato('14.12.2026'), '2026-12-14');
      lig(PP.normaliserDato('31-02-2026'), '');
      lig(PP.normaliserTid(0.5), '12:00');
      lig(PP.normaliserTid('9:05'), '09:05');
    });
    t('Fletning: nyeste version af hver historie vinder', () => {
      const a = { historier: [{ id: '1', arbejdsrubrik: 'gammel', opdateret: '2026-12-13T08:00:00Z' }, { id: '2', opdateret: '1' }], indstillinger: { opdateret: '2026-12-13T09:00:00Z', ordPrSide: 800 } };
      const b = { historier: [{ id: '1', arbejdsrubrik: 'ny', opdateret: '2026-12-13T09:00:00Z' }, { id: '3', opdateret: '1' }], indstillinger: { opdateret: '2026-12-13T08:00:00Z', ordPrSide: 900 } };
      const f = PP.flet(a, b);
      lig(f.historier.length, 3);
      lig(f.historier.find((h) => h.id === '1').arbejdsrubrik, 'ny');
      lig(f.indstillinger.ordPrSide, 800);
    });

    return T;
  }

  function koer(PP) {
    return test(PP).map(({ navn, fn }) => {
      try { fn(); return { navn, ok: true }; } catch (e) { return { navn, ok: false, fejl: e.message }; }
    });
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { koer };
  else root.PPTest = { koer };
})(typeof globalThis !== 'undefined' ? globalThis : this);
