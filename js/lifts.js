/* Goal Dashboard - oefeningen, trainingsschema's en progressive overload
 *
 * Per training leg je van elke oefening één regel vast: je beste set. De app
 * zoekt daar de vorige keer bij die je diezelfde oefening deed - niet gisteren,
 * maar de laatste sessie waarin hij voorkomt - en bepaalt of je vooruit bent
 * gegaan. Daaruit volgt automatisch het doel "Progressive overload".
 *
 * Oefeningen kennen twee bijzonderheden:
 * - type 'reps': geen gewicht, alleen herhalingen (pull-ups, leg raises).
 * - perArm: rechts en links tellen apart, elk met een eigen vergelijking.
 */
(function (global) {
  'use strict';

  var GD = global.GD;
  var store = GD.store;
  var D = GD.date;

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
    return isFinite(n) ? n : null;
  }

  function nieuwId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  /* ------------------------------ oefeningen ------------------------------ */

  function oefeningen() {
    var l = store.settings().oefeningen;
    return Array.isArray(l) ? l : [];
  }

  function schemas() {
    var l = store.settings().schemas;
    return Array.isArray(l) ? l : [];
  }

  function bewaarOefeningen(lijst) { store.setSetting('oefeningen', lijst); }
  function bewaarSchemas(lijst) { store.setSetting('schemas', lijst); }

  function byId(oid) {
    var l = oefeningen();
    for (var i = 0; i < l.length; i++) if (l[i].id === oid) return l[i];
    return null;
  }

  function schemaById(sid) {
    var l = schemas();
    for (var i = 0; i < l.length; i++) if (l[i].id === sid) return l[i];
    return null;
  }

  function naam(oid) {
    var o = byId(oid);
    return o ? o.naam : 'Verwijderde oefening';
  }

  function zoekOpNaam(tekst) {
    var n = String(tekst || '').trim().toLowerCase();
    if (!n) return null;
    var l = oefeningen();
    for (var i = 0; i < l.length; i++) {
      if (String(l[i].naam).trim().toLowerCase() === n) return l[i];
    }
    return null;
  }

  /** Maakt een oefening aan, of geeft de bestaande met dezelfde naam terug. */
  function addOefening(tekst, opties) {
    var n = String(tekst || '').trim();
    if (!n) return null;
    var bestaand = zoekOpNaam(n);
    if (bestaand) return bestaand.id;
    var o = {
      id: nieuwId('o'),
      naam: n,
      type: (opties && opties.type) === 'reps' ? 'reps' : 'gewicht',
      perArm: !!(opties && opties.perArm),
      startDatum: null
    };
    var lijst = oefeningen().slice();
    lijst.push(o);
    bewaarOefeningen(lijst);
    return o.id;
  }

  function updateOefening(oid, velden) {
    var lijst = oefeningen().map(function (o) {
      if (o.id !== oid) return o;
      var kopie = JSON.parse(JSON.stringify(o));
      Object.keys(velden).forEach(function (k) { kopie[k] = velden[k]; });
      return kopie;
    });
    bewaarOefeningen(lijst);
  }

  function deleteOefening(oid) {
    bewaarOefeningen(oefeningen().filter(function (o) { return o.id !== oid; }));
    bewaarSchemas(schemas().map(function (s) {
      var kopie = JSON.parse(JSON.stringify(s));
      kopie.oefeningen = (kopie.oefeningen || []).filter(function (id) { return id !== oid; });
      return kopie;
    }));
  }

  /** Vanaf vandaag opnieuw beginnen, bijvoorbeeld na een blessure of deload. */
  function resetStart(oid, datum) {
    updateOefening(oid, { startDatum: datum || GD.date.today() });
  }

  /* -------------------------------- schema's ------------------------------ */

  function addSchema(tekst) {
    var n = String(tekst || '').trim();
    if (!n) return null;
    var s = { id: nieuwId('s'), naam: n, oefeningen: [] };
    var lijst = schemas().slice();
    lijst.push(s);
    bewaarSchemas(lijst);
    return s.id;
  }

  function updateSchema(sid, velden) {
    bewaarSchemas(schemas().map(function (s) {
      if (s.id !== sid) return s;
      var kopie = JSON.parse(JSON.stringify(s));
      Object.keys(velden).forEach(function (k) { kopie[k] = velden[k]; });
      return kopie;
    }));
  }

  function deleteSchema(sid) {
    bewaarSchemas(schemas().filter(function (s) { return s.id !== sid; }));
  }

  function addToSchema(sid, oid) {
    var s = schemaById(sid);
    if (!s || !oid) return;
    var lijst = (s.oefeningen || []).slice();
    if (lijst.indexOf(oid) < 0) lijst.push(oid);
    updateSchema(sid, { oefeningen: lijst });
  }

  function removeFromSchema(sid, oid) {
    var s = schemaById(sid);
    if (!s) return;
    updateSchema(sid, {
      oefeningen: (s.oefeningen || []).filter(function (id) { return id !== oid; })
    });
  }

  function moveInSchema(sid, oid, richting) {
    var s = schemaById(sid);
    if (!s) return;
    var lijst = (s.oefeningen || []).slice();
    var i = lijst.indexOf(oid);
    var j = i + richting;
    if (i < 0 || j < 0 || j >= lijst.length) return;
    lijst[i] = lijst[j];
    lijst[j] = oid;
    updateSchema(sid, { oefeningen: lijst });
  }

  /* De schema's waar we mee beginnen; alles is daarna vrij aan te passen. */
  var STARTSCHEMAS = [
    {
      naam: 'Push',
      oefeningen: [
        { naam: 'Incline bench press' },
        { naam: 'Chestpress machine' },
        { naam: 'Lateral raise', perArm: true },
        { naam: 'Tricep overhead', perArm: true },
        { naam: 'Cable crunch' },
        { naam: 'Leg raises', type: 'reps' }
      ]
    },
    {
      naam: 'Pull',
      oefeningen: [
        { naam: 'Pullups', type: 'reps' },
        { naam: 'Seated barbel row' },
        { naam: 'Small lat pulldown' },
        { naam: 'Rows' },
        { naam: 'Bicep curls' },
        { naam: 'Hammer curls' }
      ]
    }
  ];

  function startschemasToevoegen() {
    var toegevoegd = 0;
    STARTSCHEMAS.forEach(function (sjabloon) {
      var sid = addSchema(sjabloon.naam);
      if (!sid) return;
      toegevoegd++;
      sjabloon.oefeningen.forEach(function (o) {
        addToSchema(sid, addOefening(o.naam, o));
      });
    });
    return toegevoegd;
  }

  /* ------------------------------ dagelijkse invoer ----------------------- */

  /** Rechts en links tellen apart; gewone oefeningen hebben één naamloze kant. */
  function zijden(oef) {
    if (oef && oef.perArm) {
      return [
        { key: 'r', label: 'Rechterarm', kort: 'R' },
        { key: 'l', label: 'Linkerarm', kort: 'L' }
      ];
    }
    return [{ key: '', label: '', kort: '' }];
  }

  function dagOefeningen(datum) {
    var e = store.entry(datum);
    var o = e && e.oefeningen;
    return o && typeof o === 'object' ? o : {};
  }

  function dagSchema(datum) {
    var e = store.entry(datum);
    return e && e.schema ? e.schema : null;
  }

  function setDagSchema(datum, sid) {
    store.setField(datum, 'schema', sid || null);
  }

  /**
   * Leest één kant uit. Zonder herhalingen is er niets te vergelijken; een leeg
   * gewicht telt als 0 kg, zodat pull-ups en leg raises gewoon werken.
   */
  function leesZijde(waarde, zijdeKey) {
    if (!waarde || typeof waarde !== 'object') return null;
    var v = zijdeKey ? waarde[zijdeKey] : waarde;
    if (!v || typeof v !== 'object') return null;
    var reps = num(v.reps);
    if (reps === null || reps <= 0) return null;
    var kg = num(v.kg);
    return { kg: kg === null ? 0 : kg, reps: reps };
  }

  /** Ruwe waarde van één invulveld, ook als de regel nog niet compleet is. */
  function ruweWaarde(datum, oid, zijdeKey, veld) {
    var w = dagOefeningen(datum)[oid];
    if (!w || typeof w !== 'object') return '';
    var v = zijdeKey ? w[zijdeKey] : w;
    if (!v || typeof v !== 'object') return '';
    return v[veld] === null || v[veld] === undefined ? '' : v[veld];
  }

  function isLeeg(v) {
    if (!v || typeof v !== 'object') return true;
    return !Object.keys(v).some(function (k) {
      var x = v[k];
      if (x && typeof x === 'object') return !isLeeg(x);
      return x !== null && x !== undefined && x !== '';
    });
  }

  function setVeld(datum, oid, zijdeKey, veld, waarde) {
    var huidig = dagOefeningen(datum);
    var alles = JSON.parse(JSON.stringify(huidig));
    var w = alles[oid] && typeof alles[oid] === 'object' ? alles[oid] : {};
    var doel = w;
    if (zijdeKey) {
      if (!w[zijdeKey] || typeof w[zijdeKey] !== 'object') w[zijdeKey] = {};
      doel = w[zijdeKey];
    }
    var n = num(waarde);
    if (n === null) delete doel[veld];
    else doel[veld] = n;
    if (zijdeKey && isLeeg(w[zijdeKey])) delete w[zijdeKey];
    if (isLeeg(w)) delete alles[oid];
    else alles[oid] = w;
    store.setField(datum, 'oefeningen', Object.keys(alles).length ? alles : null);
  }

  function wisOefening(datum, oid) {
    var alles = JSON.parse(JSON.stringify(dagOefeningen(datum)));
    delete alles[oid];
    store.setField(datum, 'oefeningen', Object.keys(alles).length ? alles : null);
  }

  /* -------------------------------- historie ------------------------------ */

  /* De hele historie in één keer op een rij, opnieuw opgebouwd zodra er iets
     verandert. Zonder dat zou elke dagscore de hele opslag doorlopen. De
     blessure- en trainingsdagen gaan mee, want die bepalen welke sessies
     herstel zijn, en hoeveel. */
  var cache = null;
  var cacheRev = -1;

  function index() {
    if (cache && cacheRev === store.rev()) return cache;
    var map = {};
    var blessures = [];
    var trainingen = [];
    var entries = store.raw().entries;
    Object.keys(entries).sort().forEach(function (datum) {
      var e = entries[datum];
      if (!e) return;
      if (e.gesport === 'blessure') blessures.push(datum);
      var getraind = e.gesport === 'ja';
      var o = e.oefeningen;
      if (o && typeof o === 'object') {
        Object.keys(o).forEach(function (oid) {
          var oef = byId(oid);
          zijden(oef).forEach(function (z) {
            var l = leesZijde(o[oid], z.key);
            if (!l) return;
            var sleutel = oid + '|' + z.key;
            (map[sleutel] = map[sleutel] || []).push({
              datum: datum, kg: l.kg, reps: l.reps
            });
            if (e.gesport !== 'blessure') getraind = true;
          });
        });
      }
      if (getraind) trainingen.push(datum);
    });
    cache = { sessies: map, blessures: blessures, trainingen: trainingen, lengte: {} };
    cacheRev = store.rev();
    return cache;
  }

  function historie(oid, zijdeKey) {
    return index().sessies[oid + '|' + (zijdeKey || '')] || [];
  }

  /* ------------------------------- herstel -------------------------------- *
   *
   * Na een blessure begin je lichter dan je was, en dat hoort ook zo. Een app
   * die dat terugval noemt, zet je ertoe aan te zwaar te beginnen. Daarom
   * oordelen je eerste sessies van elke oefening na een blessure mild: gaat
   * hij vooruit, dan telt dat gewoon; anders telt hij niet mee. Een plateau
   * telt pas vanaf daarna, en wat je vóór de blessure deed laat de app dan los.
   *
   * Alleen bij oefeningen die je vóór de blessure al deed: begon je er pas
   * daarna mee, dan valt er niets terug te winnen.
   *
   * Hoeveel sessies dat zijn, hangt af van hoe lang je eruit lag: één per week
   * dat je niet trainde, minstens 3 en hoogstens 6. Na een week rust zit je zo
   * weer op niveau; na twee maanden niet, en dan zouden drie sessies je alsnog
   * opjagen om te snel te zwaar te gaan.
   * ------------------------------------------------------------------------- */

  var HERSTEL_MIN = 3;
  var HERSTEL_MAX = 6;

  /** Hoeveel herstelsessies er horen bij zoveel dagen zonder training. */
  function herstelSessies(dagen) {
    return Math.max(HERSTEL_MIN, Math.min(HERSTEL_MAX, Math.floor((dagen || 0) / 7)));
  }

  /** Je laatste blessuredag op of vóór `datum`, of null. */
  function laatsteBlessure(datum) {
    var b = index().blessures;
    for (var i = b.length - 1; i >= 0; i--) {
      if (b[i] <= datum) return b[i];
    }
    return null;
  }

  /** Je laatste training vóór `datum`, of null. */
  function vorigeTraining(datum) {
    var t = index().trainingen;
    for (var i = t.length - 1; i >= 0; i--) {
      if (t[i] < datum) return t[i];
    }
    return null;
  }

  /** Staat er een blessuredag van `van` tot en met `tot`? */
  function blessureTussen(van, tot) {
    return index().blessures.some(function (b) { return b >= van && b <= tot; });
  }

  /* Hoe lang je eruit lag rond blessuredag b, in dagen: van je laatste
     training ervóór tot je eerste erna. -> { pauze, van } */
  function lengte(b) {
    var ix = index();
    if (ix.lengte[b]) return ix.lengte[b];
    var t = ix.trainingen, voor = null, na = null;
    for (var k = 0; k < t.length; k++) {
      if (t[k] < b) voor = t[k];
      else { na = t[k]; break; }
    }
    var pauze = voor ? D.dagenTussen(voor, na || D.today()) : 0;
    ix.lengte[b] = { pauze: pauze, van: herstelSessies(pauze) };
    return ix.lengte[b];
  }

  /* De hoeveelste sessie na je laatste blessure h[i] is, of 0 als hij geen
     herstelsessie (meer) is. `h` is de volledige historie van één kant. */
  function herstelNummer(h, i) {
    var b = laatsteBlessure(h[i].datum);
    if (!b) return 0;
    var max = lengte(b).van;
    var n = 0;
    for (var j = i; j >= 0 && h[j].datum >= b; j--) {
      if (++n > max) return 0;
    }
    // Geen sessie van vóór de blessure: dan is er ook niets om naar terug te komen.
    return j >= 0 ? n : 0;
  }

  /**
   * Is de sessie op `datum` een van je eerste na een blessure?
   * -> { sessie, van, pauze, blessure } of null
   * `pauze` is hoeveel dagen je niet trainde; daar volgt `van` uit.
   */
  function herstel(oid, zijdeKey, datum) {
    var h = historie(oid, zijdeKey);
    for (var i = h.length - 1; i >= 0; i--) {
      if (h[i].datum === datum) {
        var n = herstelNummer(h, i);
        if (!n) return null;
        var b = laatsteBlessure(datum), l = lengte(b);
        return { sessie: n, van: l.van, pauze: l.pauze, blessure: b };
      }
      if (h[i].datum < datum) break;
    }
    return null;
  }

  /**
   * Een hele periode in één keer op Blessure zetten. Dagen waarop je trainde
   * blijven staan; een rustdag of "nee" wordt blessure, want dat was het.
   * -> { gezet, al, getraind }
   */
  function markeerBlessure(van, tot) {
    var uit = { gezet: 0, al: 0, getraind: 0 };
    if (!van || !tot || van > tot) return uit;
    // Vooraf opzoeken: elke wijziging hieronder bouwt de index opnieuw op.
    var getraind = {};
    index().trainingen.forEach(function (d) { getraind[d] = true; });
    D.range(van, tot).forEach(function (d) {
      var e = store.entry(d);
      if (e && e.gesport === 'blessure') { uit.al++; return; }
      if (getraind[d]) { uit.getraind++; return; }
      store.setField(d, 'gesport', 'blessure');
      uit.gezet++;
    });
    return uit;
  }

  /**
   * Startpunt en de laatste sessie vóór `datum`. Het startpunt is je eerste
   * ingevulde sessie, of de eerste na een handmatige herstart.
   *
   * `recordKg` is het zwaarste dat je vóór `datum` tilde. Vandaag telt daar
   * niet in mee: anders is elk gewicht zijn eigen record.
   */
  function context(datum, oid, zijdeKey) {
    var oef = byId(oid);
    var vanaf = oef && oef.startDatum ? oef.startDatum : null;
    var h = historie(oid, zijdeKey);
    var start = null, vorige = null, aantal = 0, recordKg = null;
    for (var i = 0; i < h.length; i++) {
      var r = h[i];
      if (vanaf && r.datum < vanaf) continue;
      if (!start) start = r;
      aantal++;
      if (r.datum < datum) {
        vorige = r;
        if (recordKg === null || r.kg > recordKg) recordKg = r.kg;
      }
    }
    return { start: start, vorige: vorige, aantal: aantal, recordKg: recordKg };
  }

  /**
   * Geschatte 1RM volgens Epley: het gewicht dat je bij één herhaling zou
   * halen. Dit is de maat waarmee sets uit verschillende repranges met elkaar
   * te vergelijken zijn, en het is dezelfde maat als de grafiek per oefening
   * tekent.
   */
  function geschat1RM(kg, reps) {
    return kg * (1 + reps / 30);
  }

  /* Hoe ver je geschatte 1RM mag zakken voor het terugval heet. Bewust alleen
     naar beneden: een set van acht tegen een set van vijftien omrekenen is een
     schatting, en het voordeel van de twijfel hoort naar jou te gaan. Gaat je
     1RM omhoog, dan is dat vooruitgang, hoe klein ook. */
  var TERUG_BAND = 0.05;

  /* Een nieuw record telt alleen als je er een echte set mee maakte. Niet een
     vast getal maar de helft van je vorige keer, want vijf herhalingen is bij
     een curl iets heel anders dan bij een deadlift. */
  var REPS_ONDERGRENS = 0.5;

  /**
   * Hoe verhoudt deze set zich tot de vorige?
   * -> { status, ruil, record, nu1rm, vorig1rm, verschil }
   *
   * Gaan gewicht en reps dezelfde kant op, dan is er niets te wegen. Ruil je ze
   * tegen elkaar uit — zwaarder maar minder herhalingen, of andersom — dan
   * gelden er twee regels, in deze volgorde.
   *
   * 1. Til je zwaarder dan je ooit op deze oefening deed, en hield je er een
   *    fatsoenlijke set mee vol, dan is dat vooruitgang. Punt. Gewicht erbij en
   *    herhalingen tijdelijk omlaag is hoe je zwaarder leert tillen, en een
   *    rekensom die dat afstraft meet het verkeerde.
   * 2. Anders beslist je geschatte 1RM.
   *
   * Dat ging eerder op gewicht × reps, en dat weegt verkeerd: 26 kg × 8 is
   * daarin 39% minder dan 23 kg × 15, terwijl het in werkelijkheid vrijwel
   * dezelfde set is. Volume straft zwaar-en-kort af om de verkeerde reden,
   * namelijk omdat je minder herhalingen deed.
   *
   * `recordKg` is het zwaarste dat je vóór vandaag op deze oefening tilde.
   */
  function vergelijkDetail(nu, vorige, recordKg) {
    if (!nu || !vorige) return null;
    var uit = {
      status: 'gelijk',
      ruil: false,
      record: false,
      recordKg: recordKg === undefined ? null : recordKg,
      nu1rm: geschat1RM(nu.kg, nu.reps),
      vorig1rm: geschat1RM(vorige.kg, vorige.reps),
      verschil: 0
    };
    uit.verschil = uit.vorig1rm > 0 ? (uit.nu1rm - uit.vorig1rm) / uit.vorig1rm : 0;

    var dk = nu.kg - vorige.kg;
    var dr = nu.reps - vorige.reps;
    if (dk === 0 && dr === 0) return uit;
    if (dk >= 0 && dr >= 0) { uit.status = 'vooruit'; return uit; }
    if (dk <= 0 && dr <= 0) { uit.status = 'terug'; return uit; }

    uit.ruil = true;
    if (nu.kg > 0 && uit.recordKg !== null && nu.kg > uit.recordKg &&
        nu.reps >= vorige.reps * REPS_ONDERGRENS) {
      uit.record = true;
      uit.status = 'vooruit';
      return uit;
    }
    if (uit.verschil > 0) uit.status = 'vooruit';
    else if (uit.verschil < -TERUG_BAND) uit.status = 'terug';
    return uit;
  }

  function vergelijk(nu, vorige, recordKg) {
    var d = vergelijkDetail(nu, vorige, recordKg);
    return d ? d.status : null;
  }

  /* Wat één oefening bijdraagt aan het dagcijfer. Gelijk blijven is geen
     vooruitgang, maar ook geen mislukking: je hield hetzelfde gewicht bij
     dezelfde herhalingen. Dat hoort ergens tussen ja en nee te landen, en
     niet even zwaar te wegen als een set die echt inzakte. */
  var PUNT_VOORUIT = 1;
  var PUNT_GELIJK = 0.4;

  /* Wanneer het doel vol staat. Op álles vooruitgaan, elke sessie, kan niet:
     na de eerste maanden gaat dat fysiek niet meer. Een eis die niemand kan
     halen meet niets. Ging meer dan de helft van je oefeningen vooruit, dan
     was dit een sessie met progressive overload — ook als de rest tegenzat.
     Die zie je nog steeds bij de oefening zelf staan, en blijft er een hangen
     dan pikt de plateaumelding hem op.

     Precies de helft of minder telt naar rato: de punten hierboven gedeeld
     door het aantal oefeningen, en vol bij 0,8. Dat komt onder de helft nooit
     aan vol toe (de helft vooruit en de rest gelijk is 0,7), dus Ja betekent
     altijd: meer dan de helft vooruit. */
  var MEERDERHEID = 0.5;
  var OVERLOAD_DREMPEL = 0.8;

  /**
   * Alles wat op één dag is ingevuld, met per regel het oordeel.
   * -> { regels[], vergeleken, vooruit, gelijk, terug, herstel, deel, waarde }
   *
   * Een herstelsessie die niet vooruitging krijgt status 'herstel' en telt
   * niet mee, net als een eerste keer. Het echte oordeel staat nog in `detail`.
   */
  function dagResultaat(datum) {
    var dag = dagOefeningen(datum);
    var regels = [];
    Object.keys(dag).forEach(function (oid) {
      var oef = byId(oid);
      zijden(oef).forEach(function (z) {
        var nu = leesZijde(dag[oid], z.key);
        if (!nu) return;
        var ctx = context(datum, oid, z.key);
        var detail = ctx.vorige ? vergelijkDetail(nu, ctx.vorige, ctx.recordKg) : null;
        var hs = detail ? herstel(oid, z.key, datum) : null;
        var status = detail ? detail.status : 'nieuw';
        if (hs && status !== 'vooruit') status = 'herstel';
        regels.push({
          id: oid,
          zijde: z,
          naam: naam(oid),
          nu: nu,
          start: ctx.start,
          vorige: ctx.vorige,
          detail: detail,
          herstel: hs,
          status: status
        });
      });
    });

    var vergeleken = 0, vooruit = 0, gelijk = 0, terug = 0, hersteld = 0, punten = 0;
    regels.forEach(function (r) {
      if (r.status === 'nieuw') return;
      if (r.status === 'herstel') { hersteld++; return; }
      vergeleken++;
      if (r.status === 'vooruit') { vooruit++; punten += PUNT_VOORUIT; }
      else if (r.status === 'gelijk') { gelijk++; punten += PUNT_GELIJK; }
      else terug++;
    });

    var deel = null, waarde = null;
    if (vergeleken > 0) {
      deel = vooruit > vergeleken * MEERDERHEID ? 1
        : GD.clamp((punten / vergeleken) / OVERLOAD_DREMPEL, 0, 1);
      waarde = deel >= 1 ? 'ja' : (deel <= 0 ? 'nee' : 'deels');
    } else if (hersteld) {
      // Alleen herstelsessies zonder vooruitgang: telt niet mee, net als een rustdag.
      waarde = 'herstel';
    } else if (regels.length) {
      // Alles voor het eerst: er valt nog niets te vergelijken.
      waarde = 'nieuw';
    }

    return {
      regels: regels, vergeleken: vergeleken, vooruit: vooruit,
      gelijk: gelijk, terug: terug, herstel: hersteld, deel: deel, waarde: waarde
    };
  }

  /* ------------------------------- plateau -------------------------------- *
   *
   * Een oefening die niet meer vooruitgaat zie je zelf pas als je terugbladert.
   * Hieronder telt de app hoeveel sessies op rij er geen vooruitgang was.
   *
   * Twee drempels, want het advies verschilt. Bij drie sessies is er iets aan
   * de hand maar is terugvallen in gewicht een te zwaar middel — dan is de
   * boodschap: verander één ding. Pas bij zes sessies is een deload op zijn
   * plaats, want dan heb je bewezen dat harder duwen niet werkt.
   * ------------------------------------------------------------------------- */

  var PLATEAU_LET_OP = 3;
  var PLATEAU_DELOAD = 6;
  var DELOAD_DEEL = 0.9;

  /* Terug in gewicht met een stap die in jouw sportschool bestaat. Welke dat is
     weet de app niet, dus volgt hij jouw eigen getallen: til je in veelvouden
     van 2,5 kg, dan is het advies dat ook. */
  function deloadGewicht(kg) {
    var doel = kg * DELOAD_DEEL;
    var stap = Math.abs(kg % 2.5) < 1e-9 ? 2.5 : 0.5;
    var uit = Math.floor(doel / stap) * stap;
    return Math.round(uit * 100) / 100;
  }

  /**
   * Hoe lang staat deze oefening stil?
   * -> { sessies, niveau, reeks[], laatste1rm, deloadKg, gemeld }
   *
   * `niveau` is 'geen', 'let-op' of 'deload'. `reeks` zijn de stilstaande
   * sessies, oudste eerst, zodat de app kan laten zien waar dat oordeel op
   * rust in plaats van alleen een conclusie te melden.
   */
  function plateau(oid, zijdeKey, datum) {
    var oef = byId(oid);
    var vanaf = oef && oef.startDatum ? oef.startDatum : null;
    var alles = historie(oid, zijdeKey);
    var h = alles.filter(function (r) {
      return (!vanaf || r.datum >= vanaf) && (!datum || r.datum <= datum);
    });

    var uit = {
      sessies: 0, niveau: 'geen', reeks: [], laatste1rm: null,
      deloadKg: null, gemeld: 0, drempel: PLATEAU_LET_OP
    };
    if (h.length < 2) return uit;

    // Geblesseerd sinds je laatste sessie: wat toen stilstond telt niet meer,
    // na je herstel begint de telling opnieuw.
    var blessure = laatsteBlessure(datum || GD.date.today());
    if (blessure && blessure > h[h.length - 1].datum) return uit;
    var begin = alles.indexOf(h[0]);

    // Het zwaarste vóór elke sessie, zodat de recordregel hier hetzelfde
    // oordeelt als op de dagpagina.
    var records = [];
    var zwaarste = null;
    h.forEach(function (r) {
      records.push(zwaarste);
      if (zwaarste === null || r.kg > zwaarste) zwaarste = r.kg;
    });

    for (var i = h.length - 1; i >= 1; i--) {
      // Een herstelsessie is geen stilstand, en verder terug kijkt de telling niet.
      if (herstelNummer(alles, begin + i)) break;
      if (vergelijk(h[i], h[i - 1], records[i]) === 'vooruit') break;
      uit.reeks.unshift(h[i]);
      uit.sessies++;
    }

    if (!uit.sessies) return uit;
    var laatste = h[h.length - 1];
    uit.laatste1rm = geschat1RM(laatste.kg, laatste.reps);
    uit.gemeld = weggeklikt(oef, uit);

    if (uit.sessies >= PLATEAU_DELOAD) {
      uit.niveau = 'deload';
      uit.drempel = PLATEAU_DELOAD;
      if (laatste.kg > 0) uit.deloadKg = deloadGewicht(laatste.kg);
    } else if (uit.sessies >= PLATEAU_LET_OP) {
      uit.niveau = 'let-op';
    }
    return uit;
  }

  /**
   * Hoeveel sessies van déze stilstand je al wegklikte, of 0.
   *
   * Wegklikken geldt voor één reeks: gaat de oefening daarna vooruit en loopt
   * hij opnieuw vast, dan is dat een nieuwe stilstand die weer gemeld hoort te
   * worden. Eerder bleef alleen het aantal bewaard, en verborg een weggeklikte
   * reeks van vier elke volgende reeks tot en met vier sessies.
   *
   * Een reeks herken je aan zijn eerste sessie. Oude gegevens hebben die nog
   * niet; daar geldt: is de reeks nu korter dan wat je wegklikte, dan moet hij
   * wel nieuw zijn.
   */
  function weggeklikt(oef, p) {
    if (!oef || !oef.plateauGemeld) return 0;
    var n = num(oef.plateauGemeld) || 0;
    var begin = p.reeks.length ? p.reeks[0].datum : null;
    if (oef.plateauVanaf) return oef.plateauVanaf === begin ? n : 0;
    return p.sessies < n ? 0 : n;
  }

  /** "Niet meer melden", tot deze oefening weer een keer vooruitgaat. */
  function plateauWegklikken(oid, sessies, vanaf) {
    updateOefening(oid, { plateauGemeld: sessies, plateauVanaf: vanaf || null });
  }

  /** Alle oefeningen die op `datum` stilstaan, de langste eerst. */
  function plateaus(datum) {
    var uit = [];
    oefeningen().forEach(function (oef) {
      zijden(oef).forEach(function (z) {
        var p = plateau(oef.id, z.key, datum);
        if (p.niveau === 'geen') return;
        uit.push({ oef: oef, zijde: z, plateau: p });
      });
    });
    return uit.sort(function (a, b) { return b.plateau.sessies - a.plateau.sessies; });
  }

  /** Zoals de dag hem toont: eerst het gekozen schema, daarna de rest. */
  function dagRegels(datum) {
    var dag = dagOefeningen(datum);
    var sid = dagSchema(datum);
    var s = sid ? schemaById(sid) : null;
    var volgorde = s ? (s.oefeningen || []).slice() : [];
    Object.keys(dag).forEach(function (oid) {
      if (volgorde.indexOf(oid) < 0) volgorde.push(oid);
    });
    return volgorde.filter(function (oid) { return !!byId(oid); });
  }

  GD.lifts = {
    oefeningen: oefeningen,
    schemas: schemas,
    byId: byId,
    schemaById: schemaById,
    naam: naam,
    zoekOpNaam: zoekOpNaam,
    addOefening: addOefening,
    updateOefening: updateOefening,
    deleteOefening: deleteOefening,
    resetStart: resetStart,
    addSchema: addSchema,
    updateSchema: updateSchema,
    deleteSchema: deleteSchema,
    addToSchema: addToSchema,
    removeFromSchema: removeFromSchema,
    moveInSchema: moveInSchema,
    startschemasToevoegen: startschemasToevoegen,
    zijden: zijden,
    dagOefeningen: dagOefeningen,
    dagSchema: dagSchema,
    setDagSchema: setDagSchema,
    ruweWaarde: ruweWaarde,
    setVeld: setVeld,
    wisOefening: wisOefening,
    historie: historie,
    context: context,
    vergelijk: vergelijk,
    vergelijkDetail: vergelijkDetail,
    geschat1RM: geschat1RM,
    dagResultaat: dagResultaat,
    herstel: herstel,
    herstelSessies: herstelSessies,
    HERSTEL_MIN: HERSTEL_MIN,
    HERSTEL_MAX: HERSTEL_MAX,
    vorigeTraining: vorigeTraining,
    blessureTussen: blessureTussen,
    markeerBlessure: markeerBlessure,
    dagRegels: dagRegels,
    plateau: plateau,
    plateaus: plateaus,
    plateauWegklikken: plateauWegklikken,
    deloadGewicht: deloadGewicht
  };
})(window);
