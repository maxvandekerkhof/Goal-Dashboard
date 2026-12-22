/* Terugkomen na een lange blessure: een hele periode in één keer op Blessure
   zetten, de vraag "was je geblesseerd?" na een lange pauze, en herstel dat
   meegroeit met hoe lang je eruit lag. Met verzonnen data, geen eigen data
   nodig. Vandaag is maandag 30 november; de laatste training was 2 oktober. */
const T = require('./lib');

let ok = 0, fout = 0;
function check(naam, waar, extra) {
  if (waar) { ok++; console.log('  ok   ' + naam); }
  else { fout++; console.log('  FOUT ' + naam + (extra !== undefined ? '  → ' + JSON.stringify(extra) : '')); }
}

async function main() {
  const browser = await T.lanceer();
  const ctx = await browser.newContext({ viewport: { width: 393, height: 900 } });
  const page = await ctx.newPage();
  const fouten = [];
  page.on('pageerror', (e) => fouten.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.clock.install({ time: new Date('2026-11-30T10:00:00') });
  await page.goto(T.PAGINA);

  // Trainingen tot en met 2 oktober, daarna acht weken niets.
  const klaarzetten = () => page.evaluate(() => {
    const st = GD.store, L = GD.lifts;
    st.reset();
    const sid = L.addSchema('Push');
    const bank = L.addOefening('Bankdrukken');
    const squat = L.addOefening('Squat');
    [bank, squat].forEach((o) => L.addToSchema(sid, o));
    const set = (d, o, kg, reps) => {
      L.setVeld(d, o, '', 'kg', kg); L.setVeld(d, o, '', 'reps', reps);
      st.setField(d, 'gesport', 'ja');
    };
    set('2026-08-01', bank, 55, 8);   // en daarvóór een zomerpauze van zeven weken
    ['2026-09-22', '2026-09-26', '2026-09-29', '2026-10-02'].forEach((d) => {
      set(d, bank, 60, 8); set(d, squat, 80, 5);
    });
    st.writeNow();
  });
  const naarDag = async (datum) => {
    await page.evaluate((d) => { GD.ui.anchor = d; }, datum);
    await page.click('.tab[data-view="dag"]');
  };
  const blok = () => page.$('.blessure-periode');
  const toastNa = (patroon) => page.waitForFunction(
    (p) => new RegExp(p).test(document.querySelector('#toast').textContent), patroon);
  const regel = (datum, naam) => page.evaluate((a) => {
    const r = GD.lifts.dagResultaat(a[0]).regels.filter((x) => x.naam === a[1])[0];
    return r ? { status: r.status, sessie: r.herstel ? r.herstel.sessie : 0, van: r.herstel ? r.herstel.van : 0 } : null;
  }, [datum, naam]);

  console.log('\nHoeveel herstelsessies');
  {
    const n = await page.evaluate(() => [0, 9, 27, 28, 35, 42, 59, 200].map(GD.lifts.herstelSessies));
    check('minstens 3, ook na een paar dagen', n[0] === 3 && n[1] === 3 && n[2] === 3, n);
    check('één per week dat je niet trainde', n[3] === 4 && n[4] === 5 && n[5] === 6, n);
    check('hoogstens 6', n[6] === 6 && n[7] === 6, n);
  }

  console.log('\nTerug na acht weken, zonder iets in te vullen');
  {
    await klaarzetten();
    await page.reload();
    let b = await blok();
    check('de app vraagt het meteen, ook als je vandaag nog niets invulde', !!b);
    const tekst = b ? await b.textContent() : '';
    check('hoe lang, en sinds wanneer', /8 weken/.test(tekst) && /2 okt/.test(tekst), tekst);
    check('en wat het oplevert: 6 sessies', /eerste 6 sessies/.test(tekst), tekst);
    const datums = await page.evaluate(() => [document.querySelector('#bp-van').value, document.querySelector('#bp-tot').value]);
    check('de periode staat al klaar: de dag na je laatste training tot gisteren',
      datums[0] === '2026-10-03' && datums[1] === '2026-11-29', datums);

    // Je traint: lichter dan in oktober.
    await page.evaluate(() => {
      const L = GD.lifts, id = GD.lifts.oefeningen().find((o) => o.naam === 'Bankdrukken').id;
      L.setVeld('2026-11-30', id, '', 'kg', 45); L.setVeld('2026-11-30', id, '', 'reps', 8);
      GD.store.setField('2026-11-30', 'gesport', 'ja');
    });
    await naarDag('2026-11-30');
    check('na je eerste set blijft de vraag staan', !!(await blok()));
    let r = await regel('2026-11-30', 'Bankdrukken');
    check('zolang de app het niet weet, is lichter gewoon terug', r.status === 'terug', r);

    await page.click('[data-action="blessure-periode"]');
    await toastNa('op Blessure gezet');
    const toast = await page.textContent('#toast');
    check('58 dagen op Blessure gezet', /^58 dagen op Blessure gezet\.$/.test(toast), toast);
    const gezet = await page.evaluate(() => ['2026-10-03', '2026-11-01', '2026-11-29', '2026-11-30']
      .map((d) => (GD.store.entry(d) || {}).gesport));
    check('van de eerste tot de laatste dag, en vandaag blijft een training',
      gezet[0] === 'blessure' && gezet[1] === 'blessure' && gezet[2] === 'blessure' && gezet[3] === 'ja', gezet);
    r = await regel('2026-11-30', 'Bankdrukken');
    check('nu is het herstel: sessie 1 van 6', r.status === 'herstel' && r.sessie === 1 && r.van === 6, r);
    check('de vraag is weg', !(await blok()));
    const lifts = await page.textContent('.lifts');
    check('en de oefening zegt waarom het er 6 zijn',
      /Sessie 1 van 6 na je blessure, want je trainde 8 weken niet/.test(lifts), lifts);
    const kopie = await page.evaluate(() => GD.vangnet.lijst().then((l) => l.some((k) => k.soort === 'voor-blessure')));
    check('eerst een automatische kopie', kopie);
  }

  console.log('\nZes sessies herstel, daarna weer gewoon');
  {
    const r = await page.evaluate(() => {
      const L = GD.lifts, id = GD.lifts.oefeningen().find((o) => o.naam === 'Bankdrukken').id, st = GD.store;
      const set = (d, kg) => { L.setVeld(d, id, '', 'kg', kg); L.setVeld(d, id, '', 'reps', 8); st.setField(d, 'gesport', 'ja'); };
      set('2026-12-02', 45); set('2026-12-04', 42.5); set('2026-12-07', 45);
      set('2026-12-09', 45); set('2026-12-11', 45); set('2026-12-14', 42.5);
      const kijk = (d) => {
        const x = L.dagResultaat(d).regels.filter((y) => y.naam === 'Bankdrukken')[0];
        return { status: x.status, sessie: x.herstel ? x.herstel.sessie : 0 };
      };
      return { vier: kijk('2026-12-04'), zes: kijk('2026-12-11'), zeven: kijk('2026-12-14') };
    });
    check('sessie 3: lichter telt nog niet als terug', r.vier.status === 'herstel' && r.vier.sessie === 3, r.vier);
    check('sessie 6: nog steeds herstel', r.zes.status === 'herstel' && r.zes.sessie === 6, r.zes);
    check('sessie 7: weer zoals altijd', r.zeven.status === 'terug' && r.zeven.sessie === 0, r.zeven);
  }

  console.log('\nNee, gewoon een pauze');
  {
    await klaarzetten();
    await page.reload();
    await page.click('[data-action="geen-blessure"]');
    check('de vraag verdwijnt', !(await blok()));
    await page.evaluate(() => GD.store.writeNow());
    await page.reload();
    check('en komt voor deze pauze niet terug', !(await blok()));
    const lijst = await page.evaluate(() => GD.store.settings().geenBlessure);
    check('onthouden bij je laatste training', lijst.length === 1 && lijst[0] === '2026-10-02', lijst);
  }

  console.log('\nVanaf een blessuredag');
  {
    await klaarzetten();
    await page.evaluate(() => {
      const st = GD.store;
      st.setField('2026-10-10', 'gesport', 'rustdag');
      st.setField('2026-10-10', 'creatine', 'ja');
      st.setField('2026-11-29', 'gesport', 'blessure');
      st.writeNow();
    });
    await page.reload();
    check('één blessuredag in de pauze is genoeg: vandaag geen vraag', !(await blok()));
    const len = await page.evaluate(() => {
      const L = GD.lifts, id = GD.lifts.oefeningen().find((o) => o.naam === 'Bankdrukken').id;
      L.setVeld('2026-11-30', id, '', 'kg', 45); L.setVeld('2026-11-30', id, '', 'reps', 8);
      GD.store.setField('2026-11-30', 'gesport', 'ja');
      return GD.lifts.herstel(id, '', '2026-11-30');
    });
    check('en het herstel rekent toch met de hele pauze', len && len.van === 6 && len.pauze === 59, len);

    await naarDag('2026-11-29');
    const b = await blok();
    const tekst = b ? await b.textContent() : '';
    check('op de blessuredag: langer geblesseerd?', /Langer geblesseerd/.test(tekst) && /2 okt/.test(tekst), tekst);
    const datums = await page.evaluate(() => [document.querySelector('#bp-van').value, document.querySelector('#bp-tot').value]);
    check('vanaf je laatste training tot en met deze dag', datums[0] === '2026-10-03' && datums[1] === '2026-11-29', datums);
    const klasse = await page.getAttribute('.card:has(.blessure-periode)', 'class');
    check('de kaart is niet meer vaag, want er valt iets te doen', !/card-quiet/.test(klasse), klasse);

    // Ongeldig: begin na het eind.
    await page.fill('#bp-van', '2026-11-20');
    await page.fill('#bp-tot', '2026-11-10');
    await page.click('[data-action="blessure-periode"]');
    await toastNa('begindatum');
    const ongemoeid = await page.evaluate(() => (GD.store.entry('2026-11-15') || {}).gesport || null);
    check('begin na eind: niets veranderd', ongemoeid === null, ongemoeid);

    // Zelf de datums aanpassen, met een training ertussen.
    await page.evaluate(() => {
      const L = GD.lifts, id = GD.lifts.oefeningen().find((o) => o.naam === 'Squat').id;
      L.setVeld('2026-10-20', id, '', 'kg', 60); L.setVeld('2026-10-20', id, '', 'reps', 5);
      GD.store.setField('2026-10-20', 'gesport', 'ja');
    });
    await naarDag('2026-11-29');
    await page.fill('#bp-van', '2026-10-03');
    await page.fill('#bp-tot', '2026-11-29');
    await page.click('[data-action="blessure-periode"]');
    await toastNa('op Blessure gezet');
    const toast = await page.textContent('#toast');
    check('wat je trainde blijft staan, en dat staat erbij',
      /^56 dagen op Blessure gezet\. 1 dag waarop je trainde bleef staan\.$/.test(toast), toast);
    const dagen = await page.evaluate(() => ['2026-10-10', '2026-10-20'].map((d) => GD.store.entry(d)));
    check('een rustdag in die periode wordt blessure', dagen[0].gesport === 'blessure', dagen[0]);
    check('en de rest van die dag blijft zoals hij was', dagen[0].creatine === 'ja', dagen[0]);
    check('de training op 20 okt blijft een training', dagen[1].gesport === 'ja' && !!dagen[1].oefeningen, dagen[1]);
    check('alles gedaan: de vraag is weg', !(await blok()));
  }

  console.log('\nGeen vraag waar die niet hoort');
  {
    await naarDag('2026-09-22');
    check('niet bij een oude training na een zomerpauze', !(await blok()));
    await naarDag('2026-09-26');
    check('niet na een gewone week', !(await blok()));
    await page.evaluate(() => GD.store.setField('2026-09-28', 'gesport', 'blessure'));
    await naarDag('2026-09-28');
    check('niet op een blessuredag twee dagen na je laatste training', !(await blok()));
  }

  console.log('\nOp een telefoon');
  {
    await klaarzetten();
    await page.reload();
    const breed = await page.evaluate(() => document.documentElement.scrollWidth);
    check('past op 393 breed', breed <= 393, breed);
    await page.click('.tab[data-view="instellingen"]');
    const uitleg = await page.textContent('main');
    check('de uitleg noemt één per week, 3 tot 6',
      /één per week dat je niet trainde, minstens 3 en hoogstens 6/.test(uitleg));
  }

  check('geen fouten', !fouten.length, fouten);
  await ctx.close();
  await browser.close();
  console.log('\n' + ok + ' ok, ' + fout + ' fout');
  process.exit(fout ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(2); });
