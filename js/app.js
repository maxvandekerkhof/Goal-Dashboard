/* Goal Dashboard - weergave en interactie */
(function (global) {
  'use strict';

  var GD = global.GD;
  var store = GD.store;
  var D = GD.date;
  var S = GD.score;
  var C = GD.charts;
  var esc = C.esc;

  var ui = {
    view: 'dag',
    anchor: D.today(),
    /* De oefening waarvan de grafiek openstaat. In de ui-status en niet in een
       <details>, zodat hij een nieuwe tekenbeurt overleeft. */
    liftGrafiek: null
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ------------------------------ periode ----------------------------- */

  function periodDates() {
    if (ui.view === 'week') {
      var start = D.startOfWeek(ui.anchor);
      return D.range(start, D.addDays(start, 6));
    }
    if (ui.view === 'maand') {
      return D.range(D.startOfMonth(ui.anchor), D.endOfMonth(ui.anchor));
    }
    return [ui.anchor];
  }

  function periodLabel() {
    if (ui.view === 'dag') {
      var rel = D.relativeLabel(ui.anchor);
      return rel ? rel + ' · ' + D.formatDate(ui.anchor) : D.formatDate(ui.anchor);
    }
    if (ui.view === 'week') {
      var start = D.startOfWeek(ui.anchor);
      var end = D.addDays(start, 6);
      return 'Week ' + D.isoWeek(start) + ' · ' + D.formatShort(start) + ' – ' + D.formatShort(end);
    }
    if (ui.view === 'maand') {
      var d = D.parse(ui.anchor);
      return D.monthName(ui.anchor).charAt(0).toUpperCase() + D.monthName(ui.anchor).slice(1) + ' ' + d.getFullYear();
    }
    return '';
  }

  function shift(dir) {
    if (ui.view === 'dag') ui.anchor = D.addDays(ui.anchor, dir);
    else if (ui.view === 'week') ui.anchor = D.addDays(ui.anchor, dir * 7);
    else if (ui.view === 'maand') ui.anchor = D.addMonths(ui.anchor, dir);
    render();
  }

  /* ------------------------------ bouwstenen -------------------------- */

  function statTile(label, value, sub, color) {
    return '<div class="stat">' +
      '<div class="stat-label">' + esc(label) + '</div>' +
      '<div class="stat-value"' + (color ? ' style="color:' + color + '"' : '') + '>' + value + '</div>' +
      (sub ? '<div class="stat-sub">' + sub + '</div>' : '') +
      '</div>';
  }

  function fmt(n, digits) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    return Number(n).toFixed(digits === undefined ? 0 : digits).replace('.', ',');
  }

  function signed(n, digits, unit) {
    if (n === null || n === undefined || isNaN(n)) return '–';
    var s = (n > 0 ? '+' : '') + fmt(n, digits);
    return s + (unit || '');
  }

  function breakdownList(breakdown) {
    var rows = breakdown.map(function (b) {
      var w = S.weightOf(b.goal, store.settings());
      var has = b.pct !== null;
      var counts;
      if (b.goal.type === 'meter') {
        counts = b.measured
          ? 'gem. ' + GD.formatVolume(b.avg) + ' · doel gehaald ' + b.hits + '×'
          : '';
      } else {
        counts = Object.keys(b.counts).filter(function (k) {
          return k !== 'leeg' && b.counts[k] > 0;
        }).map(function (k) {
          var opt = S.optionFor(b.goal, k);
          return (opt ? opt.short : k) + ' ' + b.counts[k] + '×';
        }).join(' · ');
      }

      return '<div class="bd-row' + (w === 0 ? ' bd-off' : '') + '">' +
        '<div class="bd-name"><span class="bd-icon">' + GD.icon(b.goal.icon) + '</span>' +
        '<span>' + esc(b.goal.label) + '</span>' +
        (w === 0 ? '<span class="chip chip-off">uit</span>' : '<span class="chip">×' + fmt(w, w % 1 ? 1 : 0) + '</span>') +
        '</div>' +
        '<div class="bd-bar">' + C.bar(b.pct) + '</div>' +
        '<div class="bd-pct" style="color:' + (has ? GD.scoreInk(b.pct) : 'var(--muted)') + '">' +
        (has ? Math.round(b.pct) + '%' : '–') + '</div>' +
        '<div class="bd-counts">' + esc(counts || '—') + '</div>' +
        '</div>';
    }).join('');

    return '<section class="card"><h2>' + GD.icon('vink') + 'Per doel</h2><div class="breakdown">' + rows + '</div></section>';
  }

  function periodStatsSection(period, totalDays) {
    var st = period.stats;
    var s = store.settings();
    // Het eiwit- en caloriedoel zoals ze aan het eind van deze periode stonden;
    // beweegt eiwit mee met je gewicht, of verzette je je caloriedoel sindsdien,
    // dan is dat een ander getal dan vandaag.
    var laatste = period.days.length ? period.days[period.days.length - 1].date : null;
    var eiwit = S.eiwitDoel(laatste, s);
    var tiles = [
      statTile('Dagen ingevuld', period.logged + '<span class="unit">/' + totalDays + '</span>',
        period.missing ? period.missing + ' niet ingevuld' : 'compleet'),
      statTile('Goede dagen', st.goodDays + '<span class="unit">/' + totalDays + '</span>',
        '≥ ' + fmt(s.goedeDagDrempel) + '%'),
      statTile('Getraind', st.trainDays + '<span class="unit">×</span>',
        st.restDays + ' rustdag' + (st.restDays === 1 ? '' : 'en') +
        (st.blessureDays ? ' · ' + st.blessureDays + ' dag' + (st.blessureDays === 1 ? '' : 'en') + ' blessure' : '')),
      statTile('Gewicht', st.weightEnd !== null ? fmt(st.weightEnd, 1) + '<span class="unit">kg</span>' : '–',
        st.weightDelta !== null ? signed(st.weightDelta, 1, ' kg in periode') : 'gem. ' + fmt(st.weightAvg, 1) + ' kg'),
      statTile('Gem. eiwit', st.proteinAvg !== null ? fmt(st.proteinAvg) + '<span class="unit">g</span>' : '–',
        'doel ' + fmt(eiwit.doel) + ' g' + (eiwit.afgeleid ? ' · ' + fmt(eiwit.perKg, 1) + ' g/kg' : '')),
      statTile('Gem. calorieën', st.kcalAvg !== null ? fmt(st.kcalAvg) + '<span class="unit">kcal</span>' : '–',
        'doel ' + fmt(S.calorieDoelOp(laatste, s)) + ' kcal'),
      statTile('Gem. water', st.waterAvg !== null ? GD.formatVolume(st.waterAvg) : '–',
        'doel ' + GD.formatVolume(s.waterDoel))
    ].join('');
    return '<section class="stats">' + tiles + '</section>';
  }

  var RICHTING_TEKST = {
    aankomen: 'aankomen',
    afvallen: 'afvallen',
    behouden: 'op gewicht blijven'
  };

  /**
   * Gewichtstrend: gemiddelde van deze periode tegen die van de vorige.
   * curLabel/prevLabel zijn bv. "week 33" en "week 32".
   */
  function weightTrendSection(dates, prevDates, curLabel, prevLabel, perWeek, peildatum) {
    var s = store.settings();
    if ((s.gewichtRichting || 'uit') === 'uit') return '';

    /* In het weekoverzicht staat deze kaart onder de weekafsluiting. Die oordeelt
       op de lijn door drie weken; oordeelde deze kaart op week tegen week, dan
       stond er op één scherm "te snel" boven "de verkeerde kant op". Dus zodra
       die lijn er is, telt hij hier ook. */
    if (peildatum) {
      var gm = S.gewichtMelding(peildatum);
      if (gm.uitTrend) return trendKaart(gm, curLabel);
    }

    var t = S.weightTrend(dates, prevDates, perWeek);
    var doelTekst = t.richting === 'behouden'
      ? 'binnen ' + fmt(t.doelDelta, 2) + ' kg blijven'
      : (t.richting === 'aankomen' ? '+' : '−') + fmt(t.doelDelta, 2) + ' kg';

    var body;
    if (t.pct === null) {
      body = '<div class="trend-info">' +
        '<p class="hero-sub">Vul je gewicht in ' + esc(curLabel) + ' én ' + esc(prevLabel) +
        ' in om de trend te zien.</p>' +
        '<p class="hint">Doel per ' + (perWeek > 1 ? 'maand' : 'week') + ': ' + esc(doelTekst) +
        ' (' + esc(RICHTING_TEKST[t.richting] || t.richting) + ').</p>' +
        '</div>';
    } else {
      var kleur = GD.scoreInk(t.pct);
      body = '<div class="trend-ring">' + C.ring(t.pct, 128, 12) + '</div>' +
        '<div class="trend-info">' +
        '<div class="trend-delta" style="color:' + kleur + '">' + signed(t.delta, 2, ' kg') + '</div>' +
        '<p class="hero-sub">' +
        esc(curLabel.charAt(0).toUpperCase() + curLabel.slice(1)) + ' gemiddeld <strong>' + fmt(t.avg, 2) + ' kg</strong> ' +
        '(' + t.count + ' meting' + (t.count === 1 ? '' : 'en') + '), ' +
        esc(prevLabel) + ' <strong>' + fmt(t.prevAvg, 2) + ' kg</strong> ' +
        '(' + t.prevCount + ').</p>' +
        '<p class="hint">Doel per ' + (perWeek > 1 ? 'maand' : 'week') + ': ' + esc(doelTekst) +
        ' (' + esc(RICHTING_TEKST[t.richting] || t.richting) + ').' +
        (t.note ? ' ' + esc(t.note) : '') + '</p>' +
        '</div>';
    }

    return '<section class="card"><h2>' + GD.icon('weegschaal') + 'Gewichtstrend</h2>' +
      '<div class="trend">' + body + '</div></section>';
  }

  /** De gewichtstrendkaart als de lijn door drie weken er is. */
  function trendKaart(gm, curLabel) {
    var doelTekst = gm.richting === 'behouden'
      ? 'binnen ' + fmt(gm.doelDelta, 2) + ' kg blijven'
      : (gm.richting === 'aankomen' ? '+' : '−') + fmt(gm.doelDelta, 2) + ' kg';
    var kleur = gm.pct === null ? 'var(--text)' : GD.scoreInk(gm.pct);
    return '<section class="card"><h2>' + GD.icon('weegschaal') + 'Gewichtstrend</h2>' +
      '<div class="trend">' +
      '<div class="trend-ring">' + C.ring(gm.pct, 128, 12) + '</div>' +
      '<div class="trend-info">' +
      '<div class="trend-delta" style="color:' + kleur + '">' +
      signed(gm.trendPerWeek, 2, ' kg') + '<span class="unit"> per week</span></div>' +
      '<p class="hero-sub">' + esc(gm.tekst) + '</p>' +
      '<p class="hint">De lijn door ' + gm.trendDagen + ' wegingen in de ' + gm.trendVenster +
      ' dagen tot en met ' + esc(curLabel) + '. Doel per week: ' + esc(doelTekst) + ' (' +
      esc(RICHTING_TEKST[gm.richting] || gm.richting) + ').' +
      (gm.avg !== null && gm.vorigeAvg !== null
        ? ' De laatste zeven dagen gemiddeld ' + fmt(gm.avg, 2) + ' kg, de zeven ervóór ' +
          fmt(gm.vorigeAvg, 2) + ' kg.'
        : '') + '</p>' +
      '</div></div></section>';
  }

  /**
   * opts.tot   : vage streep op de schaal — waar je vandaag nog op uit kunt komen
   * opts.label : eigen kop in plaats van het oordeel, voor een dag die nog loopt
   */
  function heroSection(pct, subtitle, extra, opts) {
    opts = opts || {};
    // Een lopende dag krijgt geen oordeel mee: "Uitstekend" hoort pas bij een
    // dag die af is, niet bij drie ingevulde doelen om negen uur 's ochtends.
    // Ook de kleur wacht: rood-naar-groen zegt goed of slecht, en een dag die
    // pas begonnen is verdient allebei niet.
    var loopt = !!opts.label;
    var color = loopt ? 'var(--text)' : GD.scoreInk(pct);

    return '<section class="card hero">' +
      '<div class="hero-ring">' +
      C.ring(pct, 176, 16, {
        tot: opts.tot,
        kleur: loopt ? 'var(--accent)' : null,
        // Het streepje van je drempel is informatie, geen oordeel: dat mag
        // ook zichtbaar zijn terwijl de dag nog loopt.
        drempel: S.num(store.settings().goedeDagDrempel)
      }) +
      '</div>' +
      '<div class="hero-info">' +
      '<div class="hero-label" style="color:' + color + '">' +
      esc(opts.label || GD.scoreLabel(pct)) + '</div>' +
      '<p class="hero-sub">' + subtitle + '</p>' +
      (extra || '') +
      '</div></section>';
  }

  /* -------------------------------- dag ------------------------------- */

  function renderDay() {
    var date = ui.anchor;
    var isToday = date === D.today();
    var isFuture = date > D.today();
    var day = S.scoreDay(date, isToday || isFuture);
    var entry = store.entry(date) || {};
    var s = store.settings();

    var answered = day.items.filter(function (i) { return i.value; }).length;
    var relevant = day.items.filter(function (i) {
      return S.weightOf(i.goal, s) > 0 &&
        !(i.goal.onlyIfTrained && !day.trained && !!day.trainedValue);
    }).length;

    var streak = S.currentStreak();
    var kr = S.kracht(date).totaal;
    /* Wat staat er al vast, en wat valt er vandaag nog te halen? */
    var ov = S.dagOverzicht(day);
    var nietsGedaan = day.pct === null && ov.binnen === 0 && ov.kwijt === 0;
    var loopt = ov.open > 0 && !nietsGedaan;
    var toonPct = nietsGedaan ? null : ov.vloerPct;

    var extra = '<div class="hero-chips">' +
      '<span class="chip">' + answered + '/' + relevant + ' ingevuld</span>' +
      (loopt && ov.binnen + ov.kwijt > 0
        ? '<span class="chip" style="color:' + GD.scoreInk(day.pct) + '">' +
          Math.round(day.pct) + '% raak tot nu toe</span>'
        : '') +
      '<span class="chip">' + GD.icon('vlam', 14) + streak + ' dag' + (streak === 1 ? '' : 'en') + ' op rij</span>' +
      // Naast de streak, niet in plaats ervan: de streak is scherp, kracht
      // onthoudt wat er na een slechte week nog overeind staat.
      (kr === null ? '' : '<span class="chip" style="color:' + GD.scoreInk(kr) + '">' +
        GD.icon('overload', 14) + 'kracht ' + Math.round(kr) + '</span>') +
      (day.restDay ? '<span class="chip">' + GD.icon('rust', 14) + 'rustdag</span>' : '') +
      (day.blessure ? '<span class="chip">' + GD.icon('blessure', 14) + 'blessure</span>' : '') +
      '</div>' +
      (ov.open > 0 && !isFuture
        ? '<p class="hint hint-tight">De vage ring eromheen is waar je vandaag nog op uit kunt komen.</p>'
        : '');

    var sub;
    if (isFuture) {
      sub = 'Deze dag ligt nog in de toekomst.';
    } else if (nietsGedaan) {
      sub = 'Nog niets ingevuld voor deze dag.';
    } else if (loopt) {
      // Niet het percentage van wat je al invulde, maar van de hele dag:
      // anders staat het cijfer op honderd terwijl de dag nog open ligt.
      sub = 'Je hebt <strong>' + fmt(ov.binnen, 1) + '</strong> van de <strong>' +
        fmt(ov.totaal, 1) + '</strong> punten van vandaag binnen. Er staat nog <strong>' +
        fmt(ov.open, 1) + '</strong> open' +
        (ov.kwijt >= 0.05 ? ' en <strong>' + fmt(ov.kwijt, 1) + '</strong> is niet meer te halen' : '') + '.';
    } else {
      sub = 'Je haalde <strong>' + fmt(day.points, 1) + '</strong> van de <strong>' +
        fmt(day.max, 1) + '</strong> punten die vandaag telden.';
    }

    var html = '';
    // De eerste dagen van een nieuwe maand: de afsluiting van de vorige.
    var vorigeMaand = D.addMonths(D.startOfMonth(date), -1);
    if (isToday && GD.review && GD.review.maandVensterOpen(date) &&
        !GD.review.maandGezien(vorigeMaand) &&
        S.scorePeriod(D.range(vorigeMaand, D.endOfMonth(vorigeMaand))).logged) {
      html += maandSection(vorigeMaand, { dagkaart: true });
    }
    if (isToday && GD.review && GD.review.vensterOpen(new Date()) && !GD.review.gezien(date)) {
      html += reviewSection(date, { dagkaart: true });
    }

    html += heroSection(toonPct, sub, extra, {
      tot: ov.open > 0 ? ov.plafondPct : null,
      label: loopt ? 'Tussenstand' : null
    });
    html += mijlpaalKaart(date);

    /* Meetwaarden */
    var gm = S.gewichtMelding(date);
    var eiwit = S.eiwitDoel(date, s);
    html += '<section class="card">' +
      '<h2>' + GD.icon('weegschaal') + 'Meetwaarden</h2>' +
      '<div class="measure-grid">' +
      measureField('gewicht', 'Gewicht', 'kg', entry.gewicht, '0.1', 'bv. 82,4') +
      measureField('eiwitGram', 'Eiwitten', 'g', entry.eiwitGram, '1',
        'doel ' + fmt(eiwit.doel) + (eiwit.afgeleid ? ' · ' + fmt(eiwit.perKg, 1) + ' g/kg' : ''),
        voedingVoet(date, 'eiwitGram', 'g')) +
      measureField('kcal', 'Calorieën', 'kcal', entry.kcal, '1', 'doel ' + fmt(S.calorieDoelOp(date, s)),
        voedingVoet(date, 'kcal', 'kcal')) +
      '</div>' +
      (gm.status === 'uit' || isFuture ? '' : gewichtBlok(gm)) +
      (s.autoMacro ? '<p class="hint">Eiwit- en caloriedoel volgen uit deze getallen, en wel naar rato: ' +
        'kom je op ' + fmt(eiwit.doel * 0.9) + ' van je ' + fmt(eiwit.doel) + ' gram, dan levert dat ' +
        '90% van de punten op in plaats van niets. Handmatig aanklikken hieronder heeft altijd voorrang.</p>' : '') +
      // Een doel dat met je gewicht meebeweegt verandert vanzelf, dus het hoort
      // ook zichtbaar te blijven als het veld al is ingevuld.
      (eiwit.afgeleid
        ? '<p class="hint">Eiwitdoel voor deze dag: ' + fmt(eiwit.doel) + ' g — ' +
          fmt(eiwit.perKg, 1) + ' g per kilo bij ' + fmt(eiwit.gewicht, 1) + ' kg.</p>'
        : '') +
      '</section>';

    /* Tellers (water) krijgen hun eigen kaart met snelknoppen */
    day.items.forEach(function (item) {
      if (item.goal.type === 'meter') html += meterCard(item);
    });

    /* Doelen */
    var goalRows = day.items.filter(function (item) {
      return item.goal.type !== 'meter';
    }).map(function (item) {
      return goalRow(item, day);
    }).join('');

    html += '<section class="card">' +
      '<div class="card-head"><h2>' + GD.icon('vink') + 'Doelen</h2>' +
      '<button class="btn btn-ghost btn-sm" data-action="copy-yesterday">Neem gisteren over</button></div>' +
      '<div class="goals">' + goalRows + '</div>' +
      '</section>';

    html += liftsSection(date, day);

    /* Notitie */
    html += '<section class="card">' +
      '<h2>' + GD.icon('notitie') + 'Notitie</h2>' +
      '<textarea class="note" data-field="notitie" rows="3" placeholder="Hoe voelde de training? Wat ging goed of mis?">' +
      esc(entry.notitie || '') + '</textarea>' +
      (store.entry(date) ? '<div class="card-foot"><button class="btn btn-danger btn-sm" data-action="delete-day">Dag wissen</button></div>' : '') +
      '</section>';

    if (isToday) html += backupHerinnering();

    return html;
  }

  function measureField(field, label, unit, value, step, placeholder, voet) {
    return '<label class="measure">' +
      '<span class="measure-label">' + esc(label) + '</span>' +
      '<span class="measure-input">' +
      '<input type="number" inputmode="decimal" step="' + step + '" data-field="' + field + '"' +
      ' value="' + (value === undefined || value === null ? '' : esc(value)) + '"' +
      ' placeholder="' + esc(placeholder) + '">' +
      '<span class="measure-unit">' + esc(unit) + '</span>' +
      '</span>' + (voet || '') + '</label>';
  }

  /**
   * De gewichtsmelding, de getallen waar hij op steunt, en het advies dat
   * daaruit volgt.
   *
   * Die getallen staan er omdat een oordeel zonder zijn rekensom iets is dat je
   * maar moet geloven. Zie je waar de trendlijn en de twee weekgemiddelden op
   * uitkomen, dan kun je zelf nalopen of het klopt — en snap je ook waarom een
   * vlakke week binnen een stijgende lijn geen slecht nieuws is.
   */
  function gewichtBlok(gm) {
    var html = meldRegel('weegschaal', gm.pct, esc(gm.tekst));
    if (gm.status === 'te-weinig') return html;

    var regels = [];
    if (gm.uitTrend) {
      regels.push('Trendlijn: ' + GD.review.kgTekst(gm.trendPerWeek) + ' per week, uit ' +
        gm.trendDagen + ' wegingen in ' + gm.trendVenster + ' dagen' +
        (gm.trendVanaf ? ', vanaf je nieuwe caloriedoel op ' + D.formatShort(gm.trendVanaf) : '') + '.');
    }
    if (gm.avg !== null && gm.vorigeAvg !== null) {
      regels.push('Deze 7 dagen ' + fmt(gm.avg, 2) + ' kg tegen ' + fmt(gm.vorigeAvg, 2) +
        ' kg de 7 ervóór, uit ' + gm.metingen + ' en ' + gm.vorigeMetingen + ' wegingen.');
    }
    if (regels.length) html += '<p class="hint hint-tight">' + esc(regels.join(' ')) + '</p>';

    if (gm.advies && gm.advies.rust) {
      // Het getal waar het om draait vet: hoe je gewicht sinds je nieuwe doel loopt.
      html += meldRegel('vlam', null, esc(GD.review.rustTekst(gm.advies, store.settings()))
        .replace(/(sinds de aanpassing: )([^,]+ per week)/, '$1<strong>$2</strong>'));
    } else if (gm.advies) {
      var a = gm.advies;
      var teVeel = a.kcalPerDag > 0;
      var doelZin = gm.richting === 'behouden' ? 'om op gewicht te blijven'
        : 'om op ' + GD.review.kgTekst(gm.richting === 'afvallen' ? -gm.doelDelta : gm.doelDelta) +
          ' per week uit te komen';
      var zin = 'Eet ongeveer <strong>' + Math.abs(a.kcalPerDag) + ' kcal per dag ' +
        (teVeel ? 'minder' : 'meer') + '</strong> ' + doelZin + '.';

      if (a.doelKlopt) {
        // Het doel zelf staat goed; het verschil zit in wat je at.
        zin += ' Je doel van <strong>' + a.huidigDoel + ' kcal</strong> past daar al bij — de ' +
          'afgelopen ' + a.venster + ' dagen at je gemiddeld ' + Math.round(a.kcalGem) +
          ' kcal. Het gaat erom dat je je doel haalt.';
      } else if (a.nieuwDoel) {
        zin += ' Volgens je verbruik hoort je caloriedoel op <strong>' + a.nieuwDoel +
          ' kcal</strong> te staan' + (a.huidigDoel ? ', nu ' + a.huidigDoel : '') + '.';
      } else if (a.huidigDoel) {
        zin += ' Je doel staat op ' + a.huidigDoel + ' kcal. Zodra er genoeg dagen met ' +
          'calorieën in staan, rekent <em>Verbruik</em> uit welk getal daar precies bij hoort.';
      }
      if (a.afgetopt) {
        zin += ' Afgetopt op 300 kcal — eerst deze stap, volgende week kan er weer een bij.';
      }

      html += meldRegel('vlam', teVeel ? 40 : 45, zin);
      if (a.nieuwDoel) html += doelKnop(a.nieuwDoel);
    }
    return html;
  }

  /**
   * Waar komt dit getal vandaan? Alleen zichtbaar als de koppeling met Apple
   * Health aanstaat — anders is het ruis onder een veld dat je zelf invult.
   */
  function voedingVoet(datum, veld, eenheid) {
    if (!GD.voeding) return '';
    var st = GD.voeding.status(datum, veld);
    if (!st.aan) return '';
    if (st.health !== null && st.afwijkend) {
      return '<span class="bron bron-anders">Health: ' + fmt(st.health) + ' ' + esc(eenheid) +
        ' <button class="btn-mini" data-action="voeding-overnemen" data-veld="' + veld + '">' +
        'overnemen</button></span>';
    }
    if (st.bron === 'health') {
      return '<span class="bron bron-auto">↻ uit Apple Health</span>';
    }
    return '';
  }

  /** Waterteller: snelknoppen, voortgangsbalk en correctiemogelijkheid. */
  function meterCard(item) {
    var goal = item.goal;
    var amount = item.amount === null ? 0 : item.amount;
    var doel = item.doel || 0;
    var pct = doel > 0 ? GD.clamp((amount / doel) * 100, 0, 100) : (amount > 0 ? 100 : 0);
    var kleur = GD.scoreInk(pct);
    var gehaald = doel > 0 && amount >= doel;
    var rest = Math.max(0, doel - amount);

    var stappen = (goal.stappen || [250, 500, 1000]).map(function (ml) {
      return '<button class="btn btn-add" data-action="meter-add" data-goal="' + goal.key + '"' +
        ' data-amount="' + ml + '">' + esc(GD.stepLabel(ml)) + '</button>';
    }).join('');

    var terug = (goal.stappen || [250, 500, 1000]).slice(0, 2).map(function (ml) {
      return '<button class="btn btn-ghost btn-sm" data-action="meter-add" data-goal="' + goal.key + '"' +
        ' data-amount="-' + ml + '"' + (amount <= 0 ? ' disabled' : '') + '>−' +
        esc(GD.stepLabel(ml).replace('+', '')) + '</button>';
    }).join('');

    var status = item.included
      ? '+' + fmt(item.score * item.weight, 1) + ' / ' + fmt(item.weight, item.weight % 1 ? 1 : 0)
      : (item.reason || '');

    return '<section class="card">' +
      '<div class="card-head"><h2>' + GD.icon(goal.icon) + esc(goal.label) + '</h2>' +
      '<span class="chip"' + (item.included ? ' style="color:' + kleur + '"' : '') + '>' + esc(status) + '</span>' +
      '</div>' +
      '<div class="meter-top">' +
      '<span class="meter-amount" style="color:' + kleur + '">' + esc(GD.formatVolume(amount)) + '</span>' +
      '<span class="meter-goal">van ' + esc(GD.formatVolume(doel)) + '</span>' +
      '<span class="meter-pct" style="color:' + kleur + '">' + Math.round(pct) + '%</span>' +
      '</div>' +
      C.bar(pct) +
      '<p class="hint">' + (gehaald
        ? 'Doel gehaald. '
        : 'Nog ' + esc(GD.formatVolume(rest)) + ' te gaan. ') +
      (item.reason === 'nog bezig'
        ? 'Telt vandaag nog niet mee in je dagscore, zodat je score niet keldert terwijl je nog aan het drinken bent.'
        : '') + '</p>' +
      '<div class="meter-buttons">' + stappen + '</div>' +
      '<div class="meter-tweak">' + terug +
      '<label class="meter-manual">' +
      '<input type="number" inputmode="numeric" step="50" min="0" data-field="' + goal.field + '"' +
      ' value="' + (item.amount === null ? '' : item.amount) + '" placeholder="ml">' +
      '<span class="measure-unit">ml</span></label>' +
      (amount > 0 ? '<button class="btn btn-ghost btn-sm" data-action="meter-clear" data-goal="' + goal.key + '">Wissen</button>' : '') +
      '</div>' +
      '</section>';
  }

  /**
   * Hoe ver je bent met je eiwitten of calorieën, als balk onder het doel.
   *
   * Zonder deze regel is "Nee" alles wat je ziet, en dan lijkt 140 gram net zo
   * veel waard als nul — terwijl het inmiddels 93% van de punten oplevert.
   */
  function macroVoet(item) {
    var m = item.macro;
    var pct = m.frac * 100;
    var regel;
    if (m.soort === 'calories' && m.richting !== 'min') {
      var over = m.amount - m.doel;
      regel = fmt(m.amount) + ' kcal · ' + (over > 0
        ? fmt(over) + ' boven je doel van ' + fmt(m.doel)
        : fmt(-over) + ' onder je doel van ' + fmt(m.doel));
    } else {
      regel = fmt(m.amount) + ' van de ' + fmt(m.doel) + ' ' + m.eenheid;
    }

    var uitleg = '';
    if (item.reason === 'nog bezig') {
      uitleg = m.soort === 'protein'
        ? 'Telt vandaag nog niet mee — er kan nog eiwit bij.'
        : 'Telt vandaag nog niet mee — je zit nog binnen je doel.';
    }

    return '<div class="macro-voort">' +
      '<div class="macro-regel"><span>' + esc(regel) + '</span>' +
      '<strong style="color:' + GD.scoreInk(pct) + '">' + Math.round(pct) + '%</strong></div>' +
      C.bar(pct) +
      (uitleg ? '<p class="hint hint-tight">' + uitleg + '</p>' : '') +
      '</div>';
  }

  /**
   * Hoe het oordeel bij progressive overload tot stand kwam: de telling, het
   * percentage en de balk. Dezelfde opmaak als bij eiwit en calorieën, want
   * het is hetzelfde verhaal — een doel dat je voor een deel haalt.
   */
  function overloadVoet(res) {
    if (res.deel === null) {
      return '<p class="hint hint-tight">' + (res.herstel
        ? 'Je eerste sessies na je blessure: lichter beginnen is verstandig, dus dit doel telt ' +
          'vandaag niet mee. Gaat een oefening wél vooruit, dan telt dat gewoon.'
        : res.regels.length
        ? 'Je vult deze oefeningen voor het eerst in, dus er valt nog niets te vergelijken.'
        : 'Volgt zodra je hieronder je oefeningen invult.') + '</p>';
    }
    var pct = res.deel * 100;
    var delen = [res.vooruit + ' van de ' + res.vergeleken + ' vooruit'];
    if (res.gelijk) delen.push(res.gelijk + ' gelijk');
    if (res.terug) delen.push(res.terug + ' terug');
    if (res.herstel) delen.push(res.herstel + ' herstel');

    return '<div class="macro-voort">' +
      '<div class="macro-regel"><span>' + esc(delen.join(' · ')) + '</span>' +
      '<strong style="color:' + GD.scoreInk(pct) + '">' + Math.round(pct) + '%</strong></div>' +
      C.bar(pct) +
      '<p class="hint hint-tight">Uit je oefeningen hieronder. Ging meer dan de helft vooruit, dan ' +
      'staat het doel vol; anders telt het naar rato, en gelijk blijven telt voor een deel mee.' +
      (res.herstel ? ' Herstelsessies na je blessure tellen alleen mee als ze vooruitgaan.' : '') +
      '</p>' +
      '</div>';
  }

  function goalRow(item, day) {
    var goal = item.goal;
    var s = store.settings();
    var w = S.weightOf(goal, s);
    var disabled = w === 0;
    // Pas dimmen zodra duidelijk is dát er niet getraind is; zolang "gesport"
    // nog leeg staat blijft de rij gewoon bruikbaar.
    var dimmed = goal.onlyIfTrained && !day.trained && !!day.trainedValue;
    // Progressive overload volgt uit je oefeningen zodra die ingevuld zijn;
    // handmatig aanklikken zou dan toch overschreven worden.
    var vergrendeld = goal.key === 'overload' && item.auto;

    var opts = goal.options.filter(function (o) { return !o.hidden; }).map(function (o) {
      var active = item.value === o.v;
      var isAuto = active && item.auto;
      // Bij een voedingsdoel is het antwoord niet meer het hele verhaal: "Nee"
      // bij 140 van de 150 gram is iets anders dan "Nee" bij 30. De knop blijft
      // daarom neutraal — hij zegt alleen wat er genoteerd staat — en het
      // oordeel zit in de balk eronder.
      // Bij progressive overload staat hetzelfde te gebeuren: "Deels" dekt
      // alles tussen één van de zes en vijf van de zes. De knop krijgt daarom
      // de kleur van wat je werkelijk haalde, niet die van het woord.
      var segPct = (isAuto && item.macro) ? null
        : (isAuto && item.lifts && item.lifts.deel !== null) ? item.lifts.deel * 100
        : (o.score === null ? null : o.score * 100);
      return '<button class="seg' + (active ? ' seg-active' : '') + (isAuto ? ' seg-auto' : '') + '"' +
        ' data-action="set-goal" data-goal="' + goal.key + '" data-value="' + o.v + '"' +
        // De gekozen knop valt alleen op door zijn kleur; een schermlezer
        // hoort het hieraan.
        ' aria-pressed="' + (active ? 'true' : 'false') + '"' +
        (disabled || vergrendeld ? ' disabled' : '') +
        ' style="' + (active
          ? '--seg-color:' + GD.scoreColor(segPct) + ';--seg-fg:' + GD.textOn(segPct) + ';'
          : '') + '">' +
        esc(o.label) + (isAuto ? '<span class="auto-dot" title="automatisch bepaald">auto</span>' : '') +
        '</button>';
    }).join('');

    var status = '';
    if (disabled) status = '<span class="chip chip-off">uit</span>';
    else if (dimmed) status = '<span class="chip chip-off">' + esc(item.reason) + '</span>';
    else if (item.included) {
      status = '<span class="chip" style="color:' + GD.scoreInk(item.score * 100) + '">+' +
        fmt(item.score * w, 1) + ' / ' + fmt(w, w % 1 ? 1 : 0) + '</span>';
    } else if (item.reason) {
      status = '<span class="chip chip-off">' + esc(item.reason) + '</span>';
    }

    var voet = '';
    if (item.macro && !disabled) voet += macroVoet(item);
    if (vergrendeld) voet = overloadVoet(GD.lifts.dagResultaat(day.date));

    return '<div class="goal' + (dimmed ? ' goal-dim' : '') + (disabled ? ' goal-off' : '') + '">' +
      '<div class="goal-head">' +
      '<span class="goal-name"><span class="goal-icon">' + GD.icon(goal.icon) + '</span>' + esc(goal.label) + '</span>' +
      status +
      '</div>' +
      '<div class="segmented" role="group" aria-label="' + esc(goal.label) + '">' + opts + '</div>' +
      voet +
      '</div>';
  }

  /* ----------------------------- oefeningen --------------------------- */

  var LIFT_STATUS = {
    vooruit: { label: '↑ vooruit', pct: 100 },
    gelijk: { label: '= gelijk', pct: 45 },
    terug: { label: '↓ terug', pct: 0 },
    herstel: { label: 'herstel', pct: null },
    nieuw: { label: 'startpunt', pct: null }
  };

  /** "40 kg × 8" of "12 reps" bij oefeningen zonder gewicht. */
  function liftText(oef, l) {
    if (!l) return '–';
    if (oef && oef.type === 'reps') return l.reps + ' reps';
    return fmt(l.kg, l.kg % 1 ? 1 : 0) + ' kg × ' + l.reps;
  }

  /* De eenheid staat rechts in het veld; een placeholder zou hem verdubbelen. */
  function liftInput(oid, zijde, veld, waarde, eenheid, stap) {
    return '<label class="lift-field">' +
      '<input type="number" inputmode="decimal" step="' + stap + '" min="0"' +
      ' data-lift="' + veld + '" data-oef="' + esc(oid) + '" data-zijde="' + esc(zijde) + '"' +
      ' value="' + esc(waarde) + '" aria-label="' + esc(eenheid) + '">' +
      '<span class="measure-unit">' + esc(eenheid) + '</span>' +
      '</label>';
  }

  /** Eén kant van een oefening: invulvelden plus je start en vorige keer. */
  function liftSide(date, oef, zijde, regel) {
    var st = regel ? LIFT_STATUS[regel.status] : null;
    var ctx = GD.lifts.context(date, oef.id, zijde.key);
    var alleenReps = oef.type === 'reps';

    var velden = (alleenReps ? '' :
      liftInput(oef.id, zijde.key, 'kg', GD.lifts.ruweWaarde(date, oef.id, zijde.key, 'kg'), 'kg', '0.5') +
      '<span class="lift-x">×</span>') +
      liftInput(oef.id, zijde.key, 'reps', GD.lifts.ruweWaarde(date, oef.id, zijde.key, 'reps'), 'reps', '1');

    var geschiedenis = [];
    if (ctx.start) {
      geschiedenis.push('Start ' + esc(liftText(oef, ctx.start)) +
        (ctx.start.datum === date ? '' : ' <span class="lift-date">' + esc(D.formatShort(ctx.start.datum)) + '</span>'));
    }
    if (ctx.vorige) {
      geschiedenis.push('Vorige ' + esc(liftText(oef, ctx.vorige)) +
        ' <span class="lift-date">' + esc(D.formatShort(ctx.vorige.datum)) + '</span>');
    }
    if (!geschiedenis.length) geschiedenis.push('Nog geen eerdere sessie — dit wordt je startpunt.');

    // Ruilde je reps tegen gewicht, dan valt het oordeel niet uit de twee
    // getallen af te lezen. Dan hoort erbij waaróp het gebaseerd is. Een
    // herstelsessie zegt liever waarom hij niet meetelt.
    var ruil = (regel && regel.status === 'herstel') ? herstelUitleg(regel.herstel)
      : (regel && regel.detail && regel.detail.ruil) ? ruilUitleg(regel.detail) : '';

    return '<div class="lift-side">' +
      (zijde.key ? '<span class="lift-arm" title="' + esc(zijde.label) + '">' + esc(zijde.kort) + '</span>' : '') +
      '<div class="lift-body">' +
      '<div class="lift-inputs">' + velden +
      (st ? '<span class="chip lift-status"' +
        (st.pct === null ? '' : ' style="color:' + GD.scoreInk(st.pct) + '"') + '>' +
        esc(st.label) + '</span>' : '') +
      '</div>' +
      '<p class="lift-hist">' + geschiedenis.join(' · ') + '</p>' +
      (ruil ? '<p class="lift-hist lift-ruil">' + esc(ruil) + '</p>' : '') +
      plateauMelding(oef, zijde, date) +
      '</div></div>';
  }

  /**
   * Staat deze oefening stil? Alleen zichtbaar als er iets te melden is.
   *
   * De stilstaande sessies staan erbij, zodat je ziet waarop de conclusie rust.
   * Een melding die alleen een oordeel geeft ga je op een gegeven moment
   * wegkijken; een melding met de getallen erbij kun je controleren.
   */
  function plateauMelding(oef, zijde, datum) {
    var p = GD.lifts.plateau(oef.id, zijde.key, datum);
    if (p.niveau === 'geen' || p.sessies <= p.gemeld) return '';

    var deload = p.niveau === 'deload';
    var pct = deload ? 10 : 45;
    var sessies = p.reeks.map(function (r) {
      return '<span class="plateau-sessie">' + esc(D.formatShort(r.datum)) + ' · ' +
        esc(liftText(oef, r)) + '</span>';
    }).join('');

    var tekst;
    if (deload) {
      tekst = 'Zes sessies of meer rond de ' + fmt(p.laatste1rm, 0) + ' kg geschat 1RM. Zo’n ' +
        'plateau breek je zelden door harder te duwen.' +
        (p.deloadKg
          ? ' Ga twee weken terug naar <strong>' + fmt(p.deloadKg, p.deloadKg % 1 ? 1 : 0) +
            ' kg</strong> en bouw de herhalingen opnieuw op — dan kom je er meestal bovenop.'
          : ' Bouw een paar sessies met minder herhalingen op en probeer het daarna opnieuw.');
    } else {
      tekst = 'Je geschatte 1RM staat al ' + p.sessies + ' sessies rond de ' +
        fmt(p.laatste1rm, 0) + ' kg. Verander één ding: een herhaling erbij op hetzelfde ' +
        'gewicht, of een halve minuut langer rusten tussen je sets.';
    }

    return '<div class="plateau" style="--plateau-kleur:' + GD.scoreInk(pct) + '">' +
      '<div class="plateau-kop">' + GD.icon(deload ? 'daling' : 'melding', 16) +
      p.sessies + ' sessies niet vooruit</div>' +
      '<div class="plateau-sessies">' + sessies + '</div>' +
      '<p>' + tekst + '</p>' +
      '<div class="plateau-knoppen">' +
      (deload
        ? '<button class="btn btn-sm btn-primary" data-action="plateau-herstart" data-oef="' +
          esc(oef.id) + '">Herstart vanaf vandaag</button>'
        : '') +
      '<button class="btn btn-ghost btn-sm" data-action="plateau-negeren" data-oef="' +
      esc(oef.id) + '" data-sessies="' + p.sessies + '" data-vanaf="' +
      esc(p.reeks.length ? p.reeks[0].datum : '') + '">Niet meer melden</button>' +
      '</div></div>';
  }

  /** Waarom een herstelsessie na een blessure niet meetelt. */
  function herstelUitleg(h) {
    return 'Sessie ' + h.sessie + ' van ' + h.van + ' na je blessure' +
      (h.van > GD.lifts.HERSTEL_MIN ? ', want je trainde ' + duurTekst(h.pauze) + ' niet' : '') +
      '. Telt alleen mee als hij vooruitgaat, dus lichter beginnen kost je niets.';
  }

  /** "10 dagen" of "8 weken" */
  function duurTekst(dagen) {
    if (dagen < 14) return dagen + ' dag' + (dagen === 1 ? '' : 'en');
    return Math.floor(dagen / 7) + ' weken';
  }

  /** "vr 3 okt" */
  function korteDag(datum) {
    return D.dayName(datum) + ' ' + D.formatShort(datum);
  }

  var LANGE_PAUZE = 14; // dagen zonder training waarna de app vraagt of je geblesseerd was

  /**
   * Een hele periode in één keer op Blessure zetten, in plaats van dag voor
   * dag. Op twee plekken:
   * - op een blessuredag, als de dagen sinds je laatste training nog open staan;
   * - op je eerste training na een lange pauze, of vandaag als je nog niets
   *   invulde, als er in die pauze geen enkele blessuredag staat. Anders weet
   *   de app niet dat je terugkomt van een blessure, en heet lichter beginnen
   *   gewoon terugval.
   */
  function blessurePeriode(date, day) {
    var L = GD.lifts;
    var vandaag = D.today();
    var vorige = L.vorigeTraining(date);
    if (!vorige || date > vandaag) return '';
    var van = vorige < D.addDays(date, -365) ? D.addDays(date, -365) : D.addDays(vorige, 1);
    var tot = D.addDays(date, -1);
    if (van > tot) return '';

    var tekst, nee = '';
    if (day.blessure) {
      // Een paar dagen tussen je laatste training en je blessure zijn gewoon
      // rustdagen. Pas na een week valt er een periode te markeren.
      if (D.dagenTussen(vorige, date) - 1 < 7) return '';
      var open = D.range(van, tot).some(function (d) {
        var e = store.entry(d);
        return !e || e.gesport !== 'blessure';
      });
      if (!open) return '';
      tot = date;
      tekst = '<strong>Langer geblesseerd?</strong> Je laatste training was op ' + esc(korteDag(vorige)) +
        '. Zet de dagen daarna in één keer op Blessure.';
    } else {
      var terug = day.trainedValue === 'ja' || (date === vandaag && !day.trainedValue);
      var pauze = D.dagenTussen(vorige, date);
      if (!terug || pauze - 1 < LANGE_PAUZE) return '';
      if (date < D.addDays(vandaag, -LANGE_PAUZE)) return '';
      if (L.blessureTussen(D.addDays(vorige, 1), tot)) return '';
      if (store.settings().geenBlessure.indexOf(vorige) !== -1) return '';
      tekst = 'Je trainde <strong>' + duurTekst(pauze) + '</strong> niet: je laatste training was op ' +
        esc(korteDag(vorige)) + '. Was je geblesseerd? Zet die periode dan op Blessure. Je eerste ' +
        L.herstelSessies(pauze) + ' sessies van elke oefening tellen dan alleen mee als ze vooruitgaan, ' +
        'zodat je rustig kunt opbouwen.';
      nee = '<button class="btn btn-ghost btn-sm" data-action="geen-blessure" data-vorige="' + esc(vorige) +
        '">Nee, gewoon een pauze</button>';
    }

    return '<div class="blessure-periode">' +
      '<p>' + tekst + '</p>' +
      '<div class="gw-datums">' +
      '<label class="field"><span class="field-label">Van</span>' +
      '<input type="date" id="bp-van" value="' + van + '" max="' + vandaag + '"></label>' +
      '<label class="field"><span class="field-label">Tot en met</span>' +
      '<input type="date" id="bp-tot" value="' + tot + '" max="' + vandaag + '"></label>' +
      '</div>' +
      '<div class="row-actions">' +
      '<button class="btn btn-primary btn-sm" data-action="blessure-periode">Op Blessure zetten</button>' +
      nee + '</div></div>';
  }

  /** Waarom een set met minder reps maar meer kilo's zo beoordeeld wordt. */
  function ruilUitleg(d) {
    if (d.record) {
      return 'Zwaarder dan je ooit op deze oefening deed — je record stond op ' +
        fmt(d.recordKg, d.recordKg % 1 ? 1 : 0) + ' kg.';
    }
    var kern = 'Geschat 1RM ' + fmt(d.nu1rm, 0) + ' kg tegen ' + fmt(d.vorig1rm, 0) +
      ' kg vorige keer';
    var pct = Math.round(Math.abs(d.verschil) * 100);
    if (d.status === 'vooruit') return kern + ': ' + pct + '% erboven.';
    if (d.status === 'terug') return kern + ': ' + pct + '% eronder.';
    return kern + ' — te dicht bij elkaar om terugval te heten.';
  }

  /* Dezelfde maat als waarmee de app vooruitgang beoordeelt, zodat de lijn en
     het oordeel eronder niet uit elkaar kunnen lopen. */
  var geschat1RM = GD.lifts.geschat1RM;

  /** Het hele verloop van één oefening, met de beste sessie gemarkeerd. */
  function liftGrafiek(oef) {
    var zijden = GD.lifts.zijden(oef);
    var alles = [];
    zijden.forEach(function (z) {
      alles = alles.concat(GD.lifts.historie(oef.id, z.key));
    });
    if (!alles.length) {
      return '<div class="lift-grafiek"><p class="empty">Nog geen sessies ingevuld voor deze oefening.</p></div>';
    }

    // Eén schaal voor de hele oefening: bij pull-ups en leg raises staat er
    // geen gewicht, dan volgt de lijn je herhalingen.
    var opReps = oef.type === 'reps' || !alles.some(function (r) { return r.kg > 0; });

    var reeksen = zijden.map(function (z) {
      var punten = GD.lifts.historie(oef.id, z.key).map(function (r) {
        return {
          datum: r.datum,
          v: opReps ? r.reps : geschat1RM(r.kg, r.reps),
          label: liftText(oef, r)
        };
      });
      var beste = null;
      punten.forEach(function (p) { if (!beste || p.v > beste.v) beste = p; });
      if (beste) beste.piek = true;
      return { naam: z.label || oef.naam, punten: punten };
    });

    // Per kant samenvatten: bij een oefening per arm zou één regel over rechts
    // en links door elkaar niets zeggen.
    var gevuld = reeksen.filter(function (r) { return r.punten.length; });
    var samenvatting = gevuld.map(function (r) {
      var eerste = r.punten[0];
      var laatste = r.punten[r.punten.length - 1];
      var groei = eerste.v > 0 ? ((laatste.v - eerste.v) / eerste.v) * 100 : null;
      var top = r.punten.reduce(function (best, p) {
        return best && best.v >= p.v ? best : p;
      }, null);

      return '<div class="lg-cijfers">' +
        (gevuld.length > 1 ? '<span class="lg-zijde">' + esc(r.naam) + '</span>' : '') +
        '<span>' + r.punten.length + ' sessie' + (r.punten.length === 1 ? '' : 's') +
        ' sinds ' + esc(D.formatShort(eerste.datum)) + '</span>' +
        (groei === null ? ''
          : '<span style="color:' + GD.scoreInk(groei > 0 ? 100 : (groei < 0 ? 0 : 45)) + '">' +
            signed(groei, 0, '%') + ' sinds je start</span>') +
        '<span>' + GD.icon('beker', 14) + esc(top.label) + ' op ' + esc(D.formatShort(top.datum)) + '</span>' +
        '</div>';
    }).join('');

    return '<div class="lift-grafiek">' +
      C.lijnGrafiek(reeksen, {
        leeg: 'Nog geen sessies ingevuld voor deze oefening.',
        omschrijving: 'Verloop van ' + oef.naam
      }) +
      samenvatting +
      '<p class="hint hint-tight">' + (opReps
        ? 'De lijn volgt je herhalingen.'
        : 'De lijn volgt je geschatte 1RM: gewicht × (1 + reps ÷ 30). Meer reps bij hetzelfde ' +
          'gewicht telt daarmee ook als vooruitgang.') +
      '</p></div>';
  }

  function liftRow(date, oid, res) {
    var oef = GD.lifts.byId(oid);
    if (!oef) return '';
    var sides = GD.lifts.zijden(oef).map(function (z) {
      var regel = null;
      res.regels.forEach(function (r) {
        if (r.id === oid && r.zijde.key === z.key) regel = r;
      });
      return liftSide(date, oef, z, regel);
    }).join('');

    var open = ui.liftGrafiek === oid;
    // Rusten doe je tijdens de training, dus alleen vandaag.
    var rust = GD.rust && date === D.today()
      ? '<button class="btn btn-ghost btn-sm rust-start" data-action="rust-start" data-oef="' + esc(oid) + '"' +
        ' title="Rusttimer starten" aria-label="Rusttimer van ' + esc(GD.rust.tijd(GD.rust.voor(oid))) + ' starten">' +
        GD.icon('timer', 15) + esc(GD.rust.tijd(GD.rust.voor(oid))) + '</button>'
      : '';

    return '<div class="lift">' +
      '<div class="lift-head">' +
      '<span class="lift-name">' + esc(oef.naam) + '</span>' +
      '<span class="lift-knoppen">' + rust +
      '<button class="btn btn-ghost btn-sm' + (open ? ' btn-aan' : '') + '"' +
      ' data-action="lift-grafiek" data-oef="' + esc(oid) + '"' +
      ' aria-expanded="' + (open ? 'true' : 'false') + '"' +
      ' title="Verloop van deze oefening">' + GD.icon('grafiek', 15) + '</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="lift-clear" data-oef="' + esc(oid) + '"' +
      ' title="Deze oefening voor vandaag wissen">wissen</button>' +
      '</span>' +
      '</div>' + sides +
      (open ? liftGrafiek(oef) : '') + '</div>';
  }

  /**
   * De oefeningen van de dag. Hieruit rolt automatisch het doel
   * "Progressive overload", dus dit is de plek waar je die score maakt.
   */
  function liftsSection(date, day) {
    var L = GD.lifts;
    var schemas = L.schemas();
    var res = L.dagResultaat(date);
    var ids = L.dagRegels(date);
    var sid = L.dagSchema(date);

    // Op een rustdag, met een blessure of zonder training alleen tonen als er
    // wél iets staat.
    var rust = day.trainedValue === 'nee' || day.trainedValue === 'rustdag' || day.trainedValue === 'blessure';
    var periode = blessurePeriode(date, day);
    if (rust && !ids.length) {
      return '<section class="card' + (periode ? '' : ' card-quiet') + '">' +
        '<div class="card-head"><h2>' + GD.icon('gesport') + 'Oefeningen</h2></div>' +
        '<p class="hint">' + (day.blessure
          ? 'Geblesseerd, dus vandaag niets bij te houden. Herstel eerst goed.'
          : 'Geen training vandaag, dus niets bij te houden.') + '</p>' +
        periode + '</section>';
    }

    if (!schemas.length) {
      return '<section class="card">' +
        '<div class="card-head"><h2>' + GD.icon('gesport') + 'Oefeningen</h2></div>' +
        '<p class="hint">Zet je trainingsschema\'s klaar, dan kun je hier per oefening je gewicht ' +
        'en reps invullen. De app onthoudt je startpunt en je vorige keer, en bepaalt daarmee zelf ' +
        'of je progressive overload hebt gehaald.</p>' +
        '<div class="row-actions">' +
        '<button class="btn btn-primary" data-action="startschemas">Push &amp; Pull klaarzetten</button>' +
        '</div></section>';
    }

    var keuze = schemas.map(function (s) {
      return '<button class="seg seg-chalk' + (s.id === sid ? ' seg-active' : '') + '"' +
        ' data-action="lift-schema" data-schema="' + esc(s.id) + '"' +
        ' aria-pressed="' + (s.id === sid ? 'true' : 'false') + '">' +
        esc(s.naam) + '</button>';
    }).join('');

    var status;
    if (res.vergeleken) {
      var pct = res.deel * 100;
      status = '<span class="chip" style="color:' + GD.scoreInk(pct) + '">' +
        res.vooruit + ' van de ' + res.vergeleken + ' vooruit</span>';
    } else if (res.herstel) {
      status = '<span class="chip chip-off">herstel</span>';
    } else if (res.regels.length) {
      status = '<span class="chip chip-off">startpunt</span>';
    } else {
      status = '<span class="chip chip-off">nog leeg</span>';
    }

    var rijen = ids.map(function (oid) { return liftRow(date, oid, res); }).join('');
    if (!rijen) {
      rijen = '<p class="hint">Kies hierboven het schema dat je vandaag doet.</p>';
    }

    var namen = L.oefeningen().map(function (o) {
      return '<option value="' + esc(o.naam) + '"></option>';
    }).join('');

    var toevoegen = sid
      ? '<div class="lift-add">' +
        '<input type="text" id="lift-nieuw" list="lift-namen" placeholder="Oefening erbij">' +
        '<datalist id="lift-namen">' + namen + '</datalist>' +
        '<button class="btn btn-sm" data-action="lift-add" data-schema="' + esc(sid) + '">Toevoegen</button>' +
        '</div>'
      : '';

    var herstelVan = 0;
    res.regels.forEach(function (r) { if (r.herstel && r.herstel.van > herstelVan) herstelVan = r.herstel.van; });
    var naBlessure = res.herstel
      ? 'Na een blessure tellen je eerste ' + herstelVan + ' sessies van elke oefening alleen ' +
        'mee als ze vooruitgaan, en een plateau telt pas vanaf daarna. Hoe langer je niet trainde, ' +
        'hoe meer sessies: één per week, minstens ' + L.HERSTEL_MIN + ' en hoogstens ' + L.HERSTEL_MAX + '. '
      : '';
    var uitleg = naBlessure + (res.vergeleken || res.herstel
      ? 'Vooruit telt zodra gewicht én reps gelijk of hoger zijn en er minstens één omhoog gaat. ' +
        'Ruil je het een tegen het ander, dan telt een nieuw record op deze oefening altijd als ' +
        'vooruitgang, zolang je er minstens de helft van je vorige herhalingen mee haalde. ' +
        'Lukt dat niet, dan beslist je geschatte 1RM — dezelfde maat als de grafiek. ' +
        'Daar telt elke stijging, en pas een daling van meer dan 5% heet terugval. ' +
        'Voor het dagdoel hoeft niet élke oefening vooruit te gaan: ging meer dan de helft ' +
        'vooruit, dan staat dat doel vol. Anders telt het naar rato, en gelijk blijven telt voor een deel mee.'
      : 'Zodra je een oefening voor de tweede keer invult, vergelijkt de app hem met je vorige sessie.');

    return '<section class="card">' +
      '<div class="card-head"><h2>' + GD.icon('gesport') + 'Oefeningen</h2>' + status + '</div>' +
      periode +
      '<div class="segmented schema-keuze" role="group" aria-label="Schema van vandaag">' + keuze + '</div>' +
      '<div class="lifts">' + rijen + '</div>' +
      toevoegen +
      '<p class="hint">' + uitleg + '</p>' +
      '</section>';
  }

  /* --------------------------- weekafsluiting -------------------------- */

  var RV_SOORT = {
    'op-schema': 'goed',
    goed: 'goed',
    traag: 'let-op',
    snel: 'let-op',
    onder: 'let-op',
    'te-weinig-gegeten': 'let-op',
    'te-veel-gegeten': 'let-op',
    verkeerd: 'slecht'
  };

  function rvSoort(status) { return RV_SOORT[status] || 'neutraal'; }

  function reviewBlok(icoon, kop, tekst, soort) {
    return '<div class="rv-blok rv-' + soort + '">' +
      '<div class="rv-kop"><span class="rv-icoon">' + GD.icon(icoon) + '</span>' + esc(kop) + '</div>' +
      '<p class="rv-tekst">' + esc(tekst) + '</p>' +
      '</div>';
  }

  function rvCijfer(waarde, label, kleur) {
    return '<div class="rv-cijfer">' +
      '<div class="rv-waarde"' + (kleur ? ' style="color:' + kleur + '"' : '') + '>' + waarde + '</div>' +
      '<div class="rv-label">' + esc(label) + '</div></div>';
  }

  var RICHTING_TEKEN = { aankomen: '+', afvallen: '−', behouden: '±' };

  var GEWICHT_OORDEEL = {
    'op-schema': 'op schema',
    traag: 'trager dan je tempo',
    snel: 'sneller dan je tempo',
    verkeerd: 'de verkeerde kant op'
  };

  /**
   * De weekafsluiting: op zaterdag bovenaan de dag, en altijd te vinden in het
   * weekoverzicht. Bewust maandag t/m vrijdag — het weekend is de vrije ruimte
   * en hoort niet in het rapport. En bewust zaterdag en niet vrijdagavond: de
   * voeding van vrijdag komt pas 's nachts uit Apple Health binnen.
   */
  var RICHTING_WOORD = { aankomen: 'aankomen', afvallen: 'afvallen', behouden: 'op gewicht blijven' };

  /**
   * Wat je werkelijk verbrandt, en of je caloriedoel daarbij past.
   *
   * De rekensom staat er uitgeschreven bij. Dit getal gaat straks je doel
   * verzetten, dus het hoort na te rekenen te zijn in plaats van geloofd.
   */
  function verbruikSection(datum) {
    var s = store.settings();
    var v = S.verbruik(datum, s);
    var kop = '<div class="card-head"><h2>' + GD.icon('vlam') + 'Verbruik</h2>';

    if (!v.klaar) {
      var kTekort = Math.max(0, v.minKcal - v.kcalDagen);
      var wTekort = Math.max(0, v.minWeeg - v.weegDagen);
      var kPct = (v.kcalDagen / v.minKcal) * 100;
      var wPct = (v.weegDagen / v.minWeeg) * 100;
      return '<section class="card">' + kop +
        '<span class="chip chip-off">nog te weinig gemeten</span></div>' +
        '<div class="macro-voort">' +
        '<div class="macro-regel"><span>Dagen met calorieën</span>' +
        '<strong style="color:' + GD.scoreInk(kPct) + '">' + v.kcalDagen + ' / ' + v.minKcal + '</strong></div>' +
        C.bar(kPct) + '</div>' +
        '<div class="macro-voort">' +
        '<div class="macro-regel"><span>Weegmomenten</span>' +
        '<strong style="color:' + GD.scoreInk(wPct) + '">' + v.weegDagen + ' / ' + v.minWeeg + '</strong></div>' +
        C.bar(wPct) + '</div>' +
        '<p class="hint">Je verbruik volgt uit het verschil tussen wat je at en wat je aankwam. ' +
        'Over een korte periode is dat verschil kleiner dan de ruis van vocht en darminhoud — dan ' +
        'reken ik liever nog niet. Er ' + (kTekort + wTekort === 1 ? 'ontbreekt' : 'ontbreken') + ' nog ' +
        (kTekort ? '<strong>' + kTekort + '</strong> dag' + (kTekort === 1 ? '' : 'en') + ' met calorieën' : '') +
        (kTekort && wTekort ? ' en ' : '') +
        (wTekort ? '<strong>' + wTekort + '</strong> weegmoment' + (wTekort === 1 ? '' : 'en') : '') +
        (v.venster < S.VERBRUIK_VENSTER && v.wissel
          ? ' sinds je nieuwe caloriedoel op ' + D.formatShort(v.wissel.datum) + '.'
          : ' in de afgelopen ' + v.venster + ' dagen.') + '</p>' +
        '</section>';
    }

    var opslag = Math.round(Math.abs(v.opslag));
    var aan = v.opslag >= 0;
    var som = '<div class="verbruik-som">' +
      '<div class="vs-regel"><span>Gemiddeld gegeten</span><strong>' +
      Math.round(v.kcalGem) + ' kcal</strong></div>' +
      '<div class="vs-regel"><span>Gewichtstrend</span><strong>' +
      GD.review.kgTekst(v.perWeek) + ' per week</strong></div>' +
      '<div class="vs-regel"><span>Daar ging dus ' + (aan ? 'in' : 'uit') + ' de opslag</span><strong>' +
      opslag + ' kcal per dag</strong></div>' +
      '<div class="vs-regel vs-uitkomst"><span>Blijft over: je verbruik</span>' +
      '<strong style="color:' + GD.scoreInk(70) + '">' + Math.round(v.kcal) + ' kcal</strong></div>' +
      '</div>';

    var melding = '', voet = '';
    if (v.advies === 'geen-doel') {
      melding = '<p class="hint">Je houdt geen gewichtsdoel bij, dus hier valt niets aan te ' +
        'raden. Het getal hierboven klopt wel.</p>';
    } else if (v.advies === 'geen-doel-ingesteld') {
      melding = meldRegel('doel', null, 'Je hebt nog geen caloriedoel staan. Voor ' +
        (RICHTING_WOORD[v.richting] || v.richting) + ' past ongeveer <strong>' + v.doelKcal +
        ' kcal</strong> bij dit verbruik.');
      voet = doelKnop(v.doelKcal);
    } else if (v.advies === 'rust') {
      melding = meldRegel('klok', null, 'Je zette je doel op ' + D.formatShort(v.wissel.datum) +
        ' op <strong>' + v.wissel.naar + ' kcal</strong>. Deze drie weken lopen nog grotendeels op ' +
        'je oude doel, dus dit getal zegt nu te weinig om je doel opnieuw op te verzetten. Vanaf <strong>' +
        D.formatShort(v.wissel.totDatum) + '</strong> reken ik alleen met de dagen sinds je aanpassing.');
    } else if (v.advies === 'klopt') {
      melding = meldRegel('vink', 95, 'Je doel van <strong>' + v.huidigDoel + ' kcal</strong> past ' +
        'bij wat je verbruikt en bij je tempo. Niets doen.');
    } else {
      // Bewust over het dóél en niet over wat je at: deze kaart controleert of
      // het getal in je instellingen klopt met je verbruik. Of je dat doel ook
      // haalde is een andere vraag, en die staat in het blok hierboven.
      var meer = v.advies === 'meer-eten';
      var tempo = Math.abs(S.num(s.gewichtTempo, 0.25));
      melding = meldRegel('melding', meer ? 35 : 40,
        'Je doel staat op <strong>' + v.huidigDoel + ' kcal</strong>. Voor ' +
        GD.review.kgTekst(v.richting === 'afvallen' ? -tempo : tempo) +
        ' per week hoort daar ongeveer <strong>' + v.doelKcal + ' kcal</strong> bij: ' +
        'je doel staat te ' + (meer ? 'laag' : 'hoog') + ' voor wat je verbruikt.' +
        (Math.abs(v.verschil) >= 300
          ? ' Dit voorstel is afgetopt op 300 kcal — volgende week kan er weer een stap bij.'
          : ''));
      voet = doelKnop(v.doelKcal);
    }

    return '<section class="card">' + kop +
      '<span class="chip">' + v.venster + ' dagen</span></div>' +
      '<div class="meter-top">' +
      '<span class="meter-amount" style="color:' + GD.scoreInk(70) + '">' + Math.round(v.kcal) + '</span>' +
      '<span class="meter-goal">kcal per dag</span>' +
      '</div>' + som +
      '<p class="hint">Niet uit een formule met je lengte, leeftijd en een gokje over hoe actief je ' +
      'bent, maar uit wat jij at en wat de weegschaal daarmee deed. Gebaseerd op ' + v.kcalDagen +
      ' dagen calorieën en ' + v.weegDagen + ' weegmomenten' +
      (v.venster < S.VERBRUIK_VENSTER && v.wissel
        ? ' sinds je nieuwe caloriedoel op ' + D.formatShort(v.wissel.datum) : '') +
      ', waarbij recente dagen zwaarder wegen. ' +
      'De calorieën van vandaag tellen pas mee als de dag voorbij is.</p>' +
      melding + voet +
      '</section>';
  }

  function meldRegel(ico, pct, html) {
    return '<p class="meldregel"' + (pct === null ? '' : ' style="color:' + GD.scoreInk(pct) + '"') +
      '><span class="meldregel-icoon">' + GD.icon(ico, 16) + '</span><span>' + html + '</span></p>';
  }

  function doelKnop(kcal) {
    return '<div class="card-foot">' +
      '<button class="btn btn-primary btn-sm" data-action="verbruik-doel" data-kcal="' + kcal + '">' +
      'Zet doel op ' + kcal + '</button></div>';
  }

  /** Het verloop van je verbruik, zodat een dalend onderhoud zichtbaar wordt. */
  function verbruikGrafiek(datum) {
    var punten = S.verbruikVerloop(datum, 12, 7).map(function (p) {
      return { datum: p.datum, v: p.kcal, label: Math.round(p.kcal) + ' kcal' };
    });
    if (punten.length < 2) return '';
    return '<section class="card">' +
      '<div class="card-head"><h2>' + GD.icon('grafiek') + 'Verloop van je verbruik</h2>' +
      '<span class="chip">12 weken</span></div>' +
      C.lijnGrafiek([{ naam: 'verbruik', punten: punten }], { eenheid: 'kcal' }) +
      '<p class="hint">Zakt deze lijn terwijl je eet wat je at, dan past je lichaam zich aan en ' +
      'moet er eten bij. Dát is wat een vaste formule je nooit vertelt.</p>' +
      '</section>';
  }

  /**
   * Gewoontekracht: welke gewoonte staat er echt?
   *
   * Je weekscore zegt hoe de week ging, je streak of je hem volhield. Geen van
   * beide overleeft een griepweek. Kracht wel — die zakt en klimt weer.
   */
  function krachtSection(datum) {
    var k = S.kracht(datum);
    if (k.totaal === null) return '';
    var eerder = S.krachtEerder(datum, 7);

    var verloop = k.reeks.filter(function (r, i) {
      return r.waarde !== null && (i % 7 === 0 || i === k.reeks.length - 1);
    }).map(function (r) {
      return { datum: r.datum, v: r.waarde, label: Math.round(r.waarde) };
    });

    var rijen = k.perDoel.map(function (d) {
      var verschil = Math.round(d.delta === null ? 0 : d.delta);
      var delta = d.delta === null ? ''
        : '<span class="kracht-delta">' +
          (verschil === 0 ? 'gelijk' : (verschil > 0 ? '+' : '−') + Math.abs(verschil)) + '</span>';
      return '<div class="kracht-rij">' +
        '<div class="kracht-kop">' +
        '<span class="kracht-naam">' + GD.icon(d.goal.icon, 16) + esc(d.goal.label) + '</span>' +
        '<span><span class="kracht-getal" style="color:' + GD.scoreInk(d.pct) + '">' +
        Math.round(d.pct) + '</span>' + delta + '</span>' +
        '</div>' + C.bar(d.pct) + '</div>';
    }).join('');

    var zwakste = k.perDoel.length ? k.perDoel[k.perDoel.length - 1] : null;
    var slot = zwakste && zwakste.pct < 65
      ? meldRegel(zwakste.goal.icon, zwakste.pct, '<strong>' + esc(zwakste.goal.label) +
        '</strong> is je zwakste gewoonte. Eén doel tegelijk repareren werkt beter dan alles tegelijk.')
      : '';

    var verschil = eerder === null ? '' : ' · vorige week ' + Math.round(eerder);

    return '<section class="card">' +
      '<div class="card-head"><h2>' + GD.icon('overload') + 'Gewoontekracht</h2>' +
      '<span class="chip">' + k.dagen + ' dagen</span></div>' +
      '<div class="kracht-top">' +
      '<span class="kracht-waarde" style="color:' + GD.scoreInk(k.totaal) + '">' +
      Math.round(k.totaal) + '</span>' +
      '<span class="kracht-sub">van de 100' + esc(verschil) + '</span>' +
      '</div>' +
      (verloop.length > 1
        ? C.lijnGrafiek([{ naam: 'kracht', punten: verloop }], { eenheid: '' })
        : '') +
      '<p class="hint">Elke dag telt mee, maar hoe langer geleden hoe minder zwaar: een dag van ' +
      k.halfwaarde + ' dagen terug weegt nog half zo zwaar als vandaag. Eén gemiste dag is daardoor ' +
      'een deuk van een paar punten en geen reset, zoals bij je streak.</p>' +
      '<div class="kracht-lijst">' + rijen + '</div>' + slot +
      '</section>';
  }

  function reviewSection(datum, opties) {
    opties = opties || {};
    var r = GD.review.maak(datum);

    var kop = '<div class="card-head"><h2>' + GD.icon('rapport') + 'Weekafsluiting · ' + esc(r.label) + '</h2>' +
      '<span class="chip">ma t/m vr · ' + esc(r.periode) + '</span></div>';

    // Verbruik en plateaus rekenen op dezelfde peildatum als het gewichtsoordeel
    // (de zondag van die week, of vandaag): dan noemen de dagkaart en deze
    // afsluiting op zaterdag hetzelfde caloriedoel.
    var tot = r.peildatum;

    if (!r.ingevuld) {
      return '<section class="card review">' + kop +
        '<p class="hero-sub">Er staat nog niets ingevuld tussen ' + esc(r.periode) + '.</p>' +
        '</section>';
    }

    var cijfers = '<div class="rv-cijfers">' +
      rvCijfer(Math.round(r.pct) + '<span class="unit">%</span>', 'weekscore', GD.scoreInk(r.pct)) +
      rvCijfer(r.goedeDagen + '<span class="unit">/' + r.geweest + '</span>', 'goede dagen') +
      rvCijfer(r.trainDagen + '<span class="unit">×</span>', 'getraind') +
      rvCijfer(r.kcalDagen + '<span class="unit">/' + r.geweest + '</span>', 'dagen calorieën',
        GD.scoreInk(r.geweest ? (r.kcalDagen / r.geweest) * 100 : null)) +
      '</div>';

    var g = r.gewicht;
    var gTekst;
    if (g.richting === 'uit') {
      gTekst = 'Je houdt geen gewichtsdoel bij, dus hier valt niets te vergelijken.';
    } else if (g.uitTrend) {
      gTekst = 'De lijn door je wegingen van de afgelopen ' + g.trendVenster + ' dagen: ' +
        GD.review.kgTekst(g.perWeek) + ' per week, uit ' + g.trendDagen + ' wegingen. Je tempo is ' +
        (RICHTING_TEKEN[g.richting] || '') + fmt(g.doelDelta, 2) + ' kg per week, dus ' +
        (g.richting === 'behouden' && g.status === 'verkeerd' ? 'buiten je marge'
          : (GEWICHT_OORDEEL[g.status] || g.status)) + '.' +
        (g.delta === null ? '' : ' Ter vergelijking: deze werkweek woog je gemiddeld ' +
          fmt(g.avg, 2) + ' kg, vorige week ' + fmt(g.vorigeAvg, 2) + ' kg. Eén week schommelt ' +
          'makkelijk een halve kilo door vocht; de lijn door drie weken niet.');
    } else if (g.delta === null) {
      gTekst = 'Te weinig weegmomenten om deze week met de vorige te vergelijken: ' +
        g.metingen + ' deze week, ' + g.vorigeMetingen + ' vorige week.';
    } else {
      // Twee decimalen: op één decimaal lijken twee weekgemiddelden die 50 gram
      // schelen precies gelijk, en dan lijkt de melding eronder onzin.
      gTekst = 'Gemiddeld ' + fmt(g.avg, 2) + ' kg tegenover ' + fmt(g.vorigeAvg, 2) +
        ' kg vorige week, dus ' + GD.review.kgTekst(g.delta) + '. Je tempo is ' +
        (RICHTING_TEKEN[g.richting] || '') + fmt(g.doelDelta, 2) + ' kg per week.';
      if (g.status === 'op-schema') {
        // Geen bevestiging nodig: hier valt niets bij te stellen.
      } else if (g.bevestigd) {
        gTekst += ' De week daarvoor deed hij ' + GD.review.kgTekst(g.vorigeDelta) +
          ', dus dit is twee weken op rij hetzelfde beeld.';
      } else if (g.vorigeStatus) {
        gTekst += ' De week daarvoor deed hij ' + GD.review.kgTekst(g.vorigeDelta) +
          ' — een ander beeld, dus dit kan schommeling zijn.';
      } else {
        gTekst += ' Er is nog geen week ervóór om dit naast te leggen.';
      }
    }

    var blokken = '<div class="rv-blokken">' +
      reviewBlok('vlam', r.eten.kop || 'Eten en gewicht', r.eten.tekst, rvSoort(r.eten.status)) +
      reviewBlok('weegschaal', 'Gewicht', gTekst,
        rvSoort(g.status === 'op-schema' || g.bevestigd ? g.status : 'afwachten')) +
      reviewBlok('eiwit', 'Eiwit', r.eiwit.tekst, rvSoort(r.eiwit.status)) +
      (r.beste
        ? reviewBlok('beker', 'Sterkste punt',
          r.beste.goal.label + ' — ' + Math.round(r.beste.pct) + '% deze week.', 'goed')
        : '') +
      (r.zwakste
        ? reviewBlok('daling', 'Zwakste punt',
          r.zwakste.goal.label + ' — ' + Math.round(r.zwakste.pct) +
          '%. Daar liggen je punten voor volgende week.',
          r.zwakste.pct >= 70 ? 'goed' : 'let-op')
        : '') +
      plateauBlok(tot) +
      '</div>';

    var knoppen = opties.dagkaart
      ? '<div class="row-actions">' +
        '<button class="btn" data-action="review-week">Hele week bekijken</button>' +
        '<button class="btn btn-ghost" data-action="review-verberg">Verbergen tot volgende week</button>' +
        '</div>'
      : '';

    var voet = '<p class="hint">Dit gaat over maandag tot en met vrijdag; je weekend blijft ' +
      'erbuiten. Hij verschijnt op zaterdag, zodat de voeding van vrijdag er nog in zit.' +
      (r.eten.bijstellen
        ? ' Het calorieadvies rekent met de vuistregel dat één kilo lichaamsgewicht ongeveer ' +
          GD.review.KCAL_PER_KG + ' kcal is: genoeg om te zien of je moet bijsturen, te grof om ' +
          'op de kilo nauwkeurig te rekenen.'
        : '') + '</p>';

    return '<section class="card review">' + kop + cijfers + blokken + knoppen + voet + '</section>' +
      verbruikSection(tot);
  }

  /* --------------------------- maandafsluiting ------------------------- */

  /**
   * Pijltje tegen vorige maand: "↑ 4 vs aug". `goedIsHoger` kleurt het
   * pijltje; null laat het neutraal, want bij calorieën en gewicht hangt het
   * van je doel af of meer goed is.
   */
  function pijl(nu, vorig, digits, eenheid, vorigeKort, goedIsHoger) {
    if (nu === null || vorig === null || nu === undefined || vorig === undefined) return '';
    var verschil = nu - vorig;
    var afgerond = Number(Math.abs(verschil).toFixed(digits));
    var teken = afgerond === 0 ? '=' : (verschil > 0 ? '↑' : '↓');
    var soort = afgerond === 0 || goedIsHoger === null ? '' :
      ((verschil > 0) === goedIsHoger ? ' pijl-goed' : ' pijl-slecht');
    return '<span class="pijl' + soort + '">' + teken + '</span> ' +
      (afgerond === 0 ? 'gelijk' : fmt(afgerond, digits) + (eenheid || '')) + ' vs ' + esc(vorigeKort);
  }

  function maandCijfer(waarde, label, kleur, vergelijk) {
    return '<div class="rv-cijfer">' +
      '<div class="rv-waarde"' + (kleur ? ' style="color:' + kleur + '"' : '') + '>' + waarde + '</div>' +
      '<div class="rv-label">' + esc(label) + '</div>' +
      (vergelijk ? '<div class="rv-vergelijk">' + vergelijk + '</div>' : '') + '</div>';
  }

  function kgVerschil(n) {
    return n === null || n === undefined ? '–' : GD.review.kgTekst(n);
  }

  /** Het blok over gewicht: begin en eind van de maand, en de lijn erdoorheen. */
  function maandGewichtTekst(m) {
    var nu = m.nu, vorig = m.vorig;
    if (!nu.wegingen) return 'Je woog je deze maand niet.';
    var t = 'Je woog je ' + nu.wegingen + ' keer. ';
    if (nu.verschil !== null) {
      t += 'De eerste week van de maand woog je gemiddeld ' + fmt(nu.beginAvg, 2) + ' kg, de laatste ' +
        fmt(nu.eindAvg, 2) + ' kg: ' + GD.review.kgTekst(nu.verschil) + '. ';
    } else {
      t += 'Je laatste weging: ' + fmt(nu.laatsteGewicht, 1) + ' kg. ';
    }
    if (nu.perWeek !== null) {
      t += 'De lijn door al je wegingen: ' + GD.review.kgTekst(nu.perWeek) + ' per week';
      if (m.richting !== 'uit') {
        t += '; je tempo is ' + (RICHTING_TEKEN[m.richting] || '') + fmt(m.tempo, 2) + ' kg, dus ' +
          (m.richting === 'behouden' && m.gewichtStatus === 'verkeerd' ? 'buiten je marge'
            : (GEWICHT_OORDEEL[m.gewichtStatus] || m.gewichtStatus));
      }
      t += '. ';
    } else {
      t += 'Te weinig wegingen voor een lijn door de maand — daar zijn er minstens ' +
        S.SINDS_MIN_WEEG + ' voor nodig. ';
    }
    if (vorig && vorig.verschil !== null) {
      t += 'In ' + m.vorigeNaam + ' was het ' + GD.review.kgTekst(vorig.verschil) +
        (vorig.perWeek !== null ? ' (' + GD.review.kgTekst(vorig.perWeek) + ' per week)' : '') + '.';
    }
    return t.trim();
  }

  /** Eten, en wat je aan je caloriedoel veranderde en wat dat deed. */
  function maandEtenTekst(m) {
    var nu = m.nu, vorig = m.vorig, w = m.calorieWissel;
    var t;
    if (!nu.kcalDagen) {
      t = 'Je vulde deze maand geen calorieën in.';
    } else {
      t = 'Je at gemiddeld ' + Math.round(nu.kcalGem) + ' kcal per dag (' + nu.kcalDagen +
        ' dagen ingevuld) en haalde je caloriedoel op ' + nu.kcalGehaald + ' van die dagen' +
        (vorig && vorig.kcalGem !== null
          ? '. In ' + m.vorigeNaam + ' was dat ' + Math.round(vorig.kcalGem) + ' kcal'
          : '') + '.';
    }
    if (!w) return t;

    t += ' Op ' + D.formatShort(w.datum) + ' zette je je caloriedoel van ' + w.van + ' op ' +
      w.naar + ' kcal.';
    var voor = w.voor, na = w.na;
    if (voor.kcalGem !== null || voor.perWeek !== null) {
      t += ' In de vier weken daarvoor at je' +
        (voor.kcalGem !== null ? ' gemiddeld ' + Math.round(voor.kcalGem) + ' kcal' : '') +
        (voor.perWeek !== null
          ? (voor.kcalGem !== null ? ' en ging je gewicht ' : ' — je gewicht ging ') +
            GD.review.kgTekst(voor.perWeek) + ' per week'
          : '') + '.';
    }
    if (na.kcalGem !== null) {
      t += ' Sindsdien at je gemiddeld ' + Math.round(na.kcalGem) + ' kcal';
      t += na.perWeek !== null
        ? ' en gaat je gewicht ' + GD.review.kgTekst(na.perWeek) + ' per week, uit ' + na.wegingen +
          ' wegingen in ' + (na.dagen + 1) + ' dagen.'
        : '.';
    } else if (na.perWeek !== null) {
      t += ' Sindsdien gaat je gewicht ' + GD.review.kgTekst(na.perWeek) + ' per week.';
    }
    if (na.perWeek === null) {
      t += m.nu.loopt || w.vanaf <= D.today()
        ? ' Wat het met je gewicht doet, zie je hier zodra er een week en ' + S.SINDS_MIN_WEEG +
          ' wegingen na de aanpassing zijn.'
        : ' Wat het met je gewicht doet, zie je in de afsluiting van ' +
          D.monthName(D.addMonths(m.nu.start, 1)) + '.';
    } else if (na.dagen < S.DOEL_RUST) {
      t += ' Je gewicht heeft een week of twee nodig om op ander eten te reageren, dus dit getal ' +
        'kan nog schuiven.';
    }
    return t;
  }

  var MAAND_RECORDS = 3;

  function maandTrainingTekst(m) {
    var nu = m.nu, vorig = m.vorig, k = m.kracht;
    var t = 'Je trainde ' + nu.trainDagen + ' keer, ' + fmt(nu.trainPerWeek, 1).replace(/,0$/, '') +
      ' keer per week' +
      (vorig ? ' (' + m.vorigeNaam + ': ' + fmt(vorig.trainPerWeek, 1).replace(/,0$/, '') + ')' : '') + '.';
    // Minder trainen door een blessure is geen terugval; dat hoort erbij te staan.
    if (nu.blessureDagen) {
      t += ' ' + nu.blessureDagen + ' dag' + (nu.blessureDagen === 1 ? '' : 'en') +
        ' kon je niet trainen door een blessure.';
    }
    if (k.records.length) {
      // De drie grootste stappen bij naam; een lijst van dertien leest niemand.
      var getoond = k.records.slice(0, MAAND_RECORDS).map(function (r) {
        var reps = fmt(r.reps, r.reps % 1 ? 1 : 0);
        return r.kg > 0 ? r.naam + ' ' + fmt(r.kg, r.kg % 1 ? 1 : 0) + ' kg × ' + reps
          : r.naam + ' ' + reps + ' herhalingen';
      });
      var rest = k.records.length - getoond.length;
      t += (k.records.length === 1 ? ' Nieuw record: ' : ' ' + k.records.length + ' nieuwe records, ' +
        (rest ? 'de grootste stappen: ' : '')) + getoond.join(', ') +
        (rest ? ' en ' + rest + ' ' + 'andere' : '') + '.';
    } else if (nu.trainDagen) {
      t += ' Geen nieuwe records deze maand.';
    }
    if (k.vergeleken === 1) {
      t += k.vooruit
        ? ' ' + k.sterker[0] + ' staat sterker dan aan het begin van de maand (geschatte 1RM).'
        : ' Je oefening staat niet sterker dan aan het begin van de maand (geschatte 1RM).';
    } else if (k.vergeleken) {
      t += ' ' + k.vooruit + ' van de ' + k.vergeleken + ' oefeningen ' +
        (k.vooruit === 1 ? 'staat' : 'staan') + ' sterker dan aan het begin van de maand ' +
        '(geschatte 1RM van je laatste sessie).';
    }
    return t;
  }

  function maandDoelenTekst(m) {
    var nu = m.nu;
    var t = nu.goedeDagen + ' van de ' + nu.geweest + ' dagen waren goed.';
    if (m.beste) {
      t += ' Sterkste doel: ' + m.beste.goal.label + ' (' + Math.round(m.beste.pct) + '%).';
    }
    if (m.zwakste) {
      var vp = m.vorigePct(m.zwakste.key);
      t += ' Zwakste: ' + m.zwakste.goal.label + ' (' + Math.round(m.zwakste.pct) + '%' +
        (vp !== null ? ', ' + m.vorigeNaam + ' ' + Math.round(vp) + '%' : '') + ').';
    }
    if (nu.eiwitDagen) {
      t += ' Eiwit gemiddeld ' + Math.round(nu.eiwitGem) + ' g, op ' + nu.eiwitGehaald + ' van de ' +
        nu.eiwitDagen + ' dagen gehaald.';
    }
    if (nu.waterDagen) {
      t += ' Water gemiddeld ' + GD.formatVolume(nu.waterGem) + ', op ' + nu.waterGehaald + ' dagen gehaald.';
    }
    return t;
  }

  /**
   * De maandafsluiting: de eerste drie dagen van een nieuwe maand bovenaan de
   * dag, en altijd bovenaan het maandoverzicht. `datum` is een dag in de
   * maand waar hij over gaat.
   */
  function maandSection(datum, opties) {
    opties = opties || {};
    var m = GD.review.maakMaand(datum);
    var nu = m.nu, vorig = m.vorig;
    var vk = m.vorigeKort;

    var kop = '<div class="card-head"><h2>' + GD.icon('rapport') + 'Maandafsluiting · ' +
      esc(m.label) + '</h2>' +
      '<span class="chip">' + (nu.loopt ? 'loopt nog' : esc(m.periode)) + '</span></div>';

    if (!nu.ingevuld) {
      return '<section class="card review">' + kop +
        '<p class="hero-sub">Er staat nog niets ingevuld in ' + esc(m.naam) + '.</p></section>';
    }

    var cijfers = '<div class="rv-cijfers rv-cijfers-4">' +
      maandCijfer(nu.pct === null ? '–' : Math.round(nu.pct) + '<span class="unit">%</span>', 'maandscore',
        nu.pct === null ? null : GD.scoreInk(nu.pct),
        vorig && vorig.pct !== null && nu.pct !== null
          ? pijl(Math.round(nu.pct), Math.round(vorig.pct), 0, '', vk, true) : '') +
      maandCijfer(nu.trainDagen + '<span class="unit">×</span>', 'getraind', null,
        vorig ? pijl(nu.trainPerWeek, vorig.trainPerWeek, 1, '/wk', vk, true) : '') +
      maandCijfer(nu.kcalGem === null ? '–' : Math.round(nu.kcalGem) + '<span class="unit">kcal</span>',
        'gem. per dag', null,
        vorig && vorig.kcalGem !== null && nu.kcalGem !== null
          ? pijl(Math.round(nu.kcalGem), Math.round(vorig.kcalGem), 0, '', vk, null) : '') +
      maandCijfer(nu.verschil === null ? '–' : esc(kgVerschil(nu.verschil)).replace(' kg', '<span class="unit">kg</span>'),
        'gewicht', null,
        vorig && vorig.verschil !== null ? esc(vk) + ' ' + esc(kgVerschil(vorig.verschil)) : '') +
      '</div>';

    var wijz = m.wijzigingen;
    var wSoort = m.gewichtStatus ? (m.gewichtStatus === 'op-schema' ? 'goed'
      : (m.gewichtStatus === 'verkeerd' ? 'slecht' : 'let-op')) : 'neutraal';

    var blokken = '<div class="rv-blokken">' +
      reviewBlok('weegschaal', 'Gewicht', maandGewichtTekst(m), wSoort) +
      reviewBlok('calorieen', 'Eten en caloriedoel', maandEtenTekst(m), 'neutraal') +
      (wijz.length
        ? reviewBlok('instellingen', 'Wat je aanpaste', wijz.map(function (x) {
          return x.tekst;
        }).join(' · ') + '.', 'neutraal')
        : '') +
      reviewBlok('gesport', 'Training', maandTrainingTekst(m),
        m.kracht.records.length ? 'goed' : 'neutraal') +
      reviewBlok('vink', 'Doelen', maandDoelenTekst(m), 'neutraal') +
      maandMijlpalenBlok(nu.start, nu.eind) +
      '</div>';

    var knoppen = opties.dagkaart
      ? '<div class="row-actions">' +
        '<button class="btn" data-action="maand-bekijk" data-maand="' + nu.start + '">Hele maand bekijken</button>' +
        '<button class="btn btn-ghost" data-action="maand-verberg" data-maand="' + nu.start + '">' +
        'Verbergen tot volgende maand</button>' +
        '</div>'
      : '';

    var voet = '<p class="hint">' + (nu.loopt
      ? 'Deze maand loopt nog: de cijfers gaan tot en met vandaag, je eten tot en met gisteren. ' +
        'Op de eerste van de volgende maand staat de afsluiting compleet op je dagpagina. '
      : 'Op je dagpagina staat deze afsluiting de eerste drie dagen van de maand erna. ') +
      'Trainingen per week en gemiddelden zijn eerlijk naast een maand van een andere lengte te leggen; ' +
      'het caloriedoel telt per dag zoals het toen stond.</p>';

    return '<section class="card review">' + kop + cijfers + blokken + knoppen + voet + '</section>';
  }

  /* ----------------------------- mijlpalen ---------------------------- */

  /** Een rijtje mijlpalen; met `datum` staat de dag erbij, met `balk` hoe ver je bent. */
  function mijlpaalLijst(lijst, opties) {
    opties = opties || {};
    return '<ul class="mijlpalen">' + lijst.map(function (m) {
      return '<li class="mijlpaal mijlpaal-' + m.soort + '">' +
        '<span class="mijlpaal-ico">' + GD.icon(m.icoon, 16) + '</span>' +
        '<span class="mijlpaal-tekst"><strong>' + esc(m.titel) + '</strong>' +
        '<span>' + esc(m.tekst) + '</span>' +
        (opties.balk
          ? '<span class="mijlpaal-balk"><span style="width:' +
            Math.round(Math.min(1, Math.max(0, m.voortgang)) * 100) + '%"></span></span>'
          : '') +
        '</span>' +
        (opties.datum ? '<span class="mijlpaal-datum">' + esc(D.formatShort(m.datum)) + '</span>' : '') +
        '</li>';
    }).join('') + '</ul>';
  }

  /** Op de dag dat je hem haalt: een kaart bovenaan. */
  function mijlpaalKaart(datum) {
    if (!GD.mijlpalen) return '';
    var lijst = GD.mijlpalen.op(datum);
    if (!lijst.length) return '';
    var vandaag = datum === D.today();
    return '<section class="card mijlpaal-kaart' + (vandaag ? ' mijlpaal-vandaag' : '') + '">' +
      '<div class="card-head"><h2>' + GD.icon('trofee') + (lijst.length === 1 ? 'Mijlpaal' : lijst.length + ' mijlpalen') + '</h2>' +
      '<span class="chip">' + esc(vandaag ? 'vandaag' : D.formatShort(datum)) + '</span></div>' +
      mijlpaalLijst(lijst) + '</section>';
  }

  /** In het maandscherm: wat je deze maand haalde, wat eraan komt en alles. */
  function mijlpalenSection(start, eind) {
    if (!GD.mijlpalen) return '';
    var maand = GD.mijlpalen.tussen(start, eind).reverse();
    var alle = GD.mijlpalen.alle().reverse();
    var loopt = eind >= D.today();
    var bijna = loopt ? GD.mijlpalen.bijna() : [];
    var naam = D.monthName(start);

    var html = '<h3 class="sub-kop">In ' + esc(naam) + '</h3>' + (maand.length
      ? mijlpaalLijst(maand, { datum: true })
      : '<p class="hint">' + (loopt ? 'Deze maand nog geen mijlpaal.' : 'Geen mijlpaal in ' + esc(naam) + '.') + '</p>');
    if (bijna.length) {
      html += '<h3 class="sub-kop mijlpaal-sub">Bijna</h3>' + mijlpaalLijst(bijna, { balk: true });
    }
    if (alle.length > maand.length) {
      html += '<div class="inklap inklap-deel mijlpaal-sub' + (isOpen('mijlpalen') ? '' : ' dicht') + '">' +
        inklapKop('mijlpalen', 'Alle mijlpalen <span class="inklap-aantal">' + alle.length + '</span>', 'h3', 'sub-kop') +
        '<div class="inklap-inhoud" id="inklap-mijlpalen">' + mijlpaalLijst(alle, { datum: true }) + '</div></div>';
    }
    if (!alle.length && !bijna.length) {
      html += '<p class="hint">Mijlpalen komen vanzelf: voor het eerst een rond gewicht op een oefening, ' +
        'een hele kilo erbij sinds je begon, of een week op rij goede dagen, creatine of genoeg water.</p>';
    }
    return '<section class="card mijlpalen-maand"><h2>' + GD.icon('trofee') + 'Mijlpalen</h2>' + html + '</section>';
  }

  /** In de maandafsluiting: wat je die maand haalde, in één regel. */
  function maandMijlpalenBlok(start, eind) {
    if (!GD.mijlpalen) return '';
    var lijst = GD.mijlpalen.tussen(start, eind);
    if (!lijst.length) return '';
    return reviewBlok('trofee', lijst.length === 1 ? 'Mijlpaal' : lijst.length + ' mijlpalen',
      lijst.map(function (m) { return m.titel + ' (' + D.formatShort(m.datum) + ')'; }).join(' · ') + '.', 'goed');
  }

  /* Een mijlpaal die er vandaag net bijkwam, ook als je hem niet ziet: de kaart
     staat bovenaan, en je zit dan meestal bij je oefeningen. */
  var mijlpaalVandaag = null;
  function meldNieuweMijlpaal() {
    if (!GD.mijlpalen) return;
    var nu = GD.mijlpalen.op(D.today());
    var ids = nu.map(function (m) { return m.id; });
    if (mijlpaalVandaag && mijlpaalVandaag.datum === D.today()) {
      var nieuw = nu.filter(function (m) { return mijlpaalVandaag.ids.indexOf(m.id) < 0; });
      if (nieuw.length) {
        toast('Mijlpaal: ' + nieuw[0].titel + (nieuw.length > 1 ? ' (en nog ' + (nieuw.length - 1) + ')' : '') + '!');
      }
    }
    mijlpaalVandaag = { datum: D.today(), ids: ids };
  }

  /** Oefeningen die stilstaan, als regel in de weekafsluiting. */
  function plateauBlok(datum) {
    var lijst = GD.lifts.plateaus(datum);
    if (!lijst.length) return '';

    var namen = lijst.map(function (p) {
      return p.oef.naam + (p.zijde.kort ? ' (' + p.zijde.kort + ')' : '') +
        ' ' + p.plateau.sessies + ' sessies';
    });
    var deload = lijst.filter(function (p) { return p.plateau.niveau === 'deload'; });

    var tekst = (namen.length === 1 ? 'Eén oefening staat stil: ' : 'Deze staan stil: ') +
      namen.join(', ') + '. ' +
      (deload.length
        ? 'Bij ' + (deload.length === 1 ? deload[0].oef.naam : deload.length + ' daarvan') +
          ' is een week terug in gewicht het overwegen waard — dat staat bij de oefening zelf.'
        : 'Nog te vroeg om terug te gaan in gewicht; probeer eerst één ding te veranderen.');

    return reviewBlok('melding', 'Vastgelopen', tekst, deload.length ? 'let-op' : 'neutraal');
  }

  /* ------------------------------- week ------------------------------- */

  function renderWeek() {
    var dates = periodDates();
    var period = S.scorePeriod(dates);
    var s = store.settings();

    var sub = period.pct === null
      ? 'Nog geen ingevulde dagen in deze week.'
      : 'Gemiddelde over <strong>' + period.logged + '</strong> ingevulde dag' + (period.logged === 1 ? '' : 'en') +
        (s.countMissingAsZero && period.days.some(function (d) { return d.state === 'missing0'; })
          ? ', lege dagen tellen als 0%.' : '.');

    var html = heroSection(period.pct, sub);
    html += reviewSection(dates[0], {});
    html += periodStatsSection(period, dates.filter(function (d) { return d <= D.today(); }).length || dates.length);
    html += '<section class="card"><h2>' + GD.icon('week') + 'Per dag</h2>' + C.dayBars(period.days) +
      '<p class="hint">Klik op een dag om hem in te vullen.</p></section>';
    html += breakdownList(period.breakdown);

    var tot = dates[dates.length - 1] > D.today() ? D.today() : dates[dates.length - 1];
    html += krachtSection(tot);
    html += verbruikGrafiek(tot);

    var vorigeStart = D.addDays(dates[0], -7);
    html += weightTrendSection(
      dates, D.range(vorigeStart, D.addDays(vorigeStart, 6)),
      'week ' + D.isoWeek(dates[0]), 'week ' + D.isoWeek(vorigeStart), 1, tot);

    html += '<section class="card"><h2>' + GD.icon('grafiek') + 'Gewicht</h2>' +
      C.weightChart(period.stats.weights, S.num(s.gewichtDoel)) + gewichtLink() + '</section>';
    return html;
  }

  /* ------------------------------- maand ------------------------------ */

  function renderMonth() {
    var dates = periodDates();
    var period = S.scorePeriod(dates);
    var s = store.settings();

    var sub = period.pct === null
      ? 'Nog geen ingevulde dagen in deze maand.'
      : 'Gemiddelde over <strong>' + period.logged + '</strong> ingevulde dag' + (period.logged === 1 ? '' : 'en') + '.';

    var html = heroSection(period.pct, sub);
    if (dates[0] <= D.today()) html += maandSection(dates[0], {});
    if (dates[0] <= D.today()) html += mijlpalenSection(dates[0], dates[dates.length - 1]);
    html += periodStatsSection(period, dates.filter(function (d) { return d <= D.today(); }).length || dates.length);
    html += '<section class="card"><h2>' + GD.icon('maand') + 'Kalender</h2>' + C.calendar(ui.anchor, period.days) +
      C.schaal() +
      '<p class="hint">Klik op een dag om hem in te vullen.</p></section>';
    html += breakdownList(period.breakdown);

    var vorigeMaand = D.addMonths(ui.anchor, -1);
    var vorigeDates = D.range(D.startOfMonth(vorigeMaand), D.endOfMonth(vorigeMaand));
    html += weightTrendSection(
      dates, vorigeDates, D.monthName(ui.anchor), D.monthName(vorigeMaand),
      dates.length / 7);

    html += '<section class="card"><h2>' + GD.icon('grafiek') + 'Gewicht</h2>' +
      C.weightChart(period.stats.weights, S.num(s.gewichtDoel)) + gewichtLink() + '</section>';
    return html;
  }

  /* ------------------------------ gewicht ----------------------------- */

  /* Welke periode je bekijkt, per apparaat onthouden. Een snelkeuze blijft een
     snelkeuze: "3 maanden" is morgen ook de laatste drie maanden, niet de
     datums van vandaag. Zelf gekozen datums blijven staan. */
  var GEWICHT_KEY = 'goaldash.gewichtPeriode';

  var SNELKEUZES = [
    { id: '4w', label: '4 weken' },
    { id: '3m', label: '3 maanden' },
    { id: '6m', label: '6 maanden' },
    { id: '1j', label: '1 jaar' },
    { id: 'alles', label: 'Alles' }
  ];

  function gewichtKeuze() {
    if (!ui.gewicht) {
      var bewaard = null;
      try { bewaard = JSON.parse(global.localStorage.getItem(GEWICHT_KEY)); } catch (e) { /* standaard */ }
      ui.gewicht = bewaard && (bewaard.snel || (bewaard.van && bewaard.tot)) ? bewaard : { snel: '3m' };
    }
    return ui.gewicht;
  }

  function zetGewichtKeuze(k) {
    ui.gewicht = k;
    try { global.localStorage.setItem(GEWICHT_KEY, JSON.stringify(k)); } catch (e) { /* dan alleen voor nu */ }
  }

  /** De eerste dag waarop je een gewicht invulde, of null. */
  function eersteWeging() {
    var dagen = store.allDates();
    for (var i = 0; i < dagen.length; i++) {
      var e = store.entry(dagen[i]);
      if (e && S.num(e.gewicht) !== null) return dagen[i];
    }
    return null;
  }

  /** -> { van, tot } voor een snelkeuze of je eigen datums */
  function gewichtPeriode(k) {
    var vandaag = D.today();
    if (!k.snel) return { van: k.van, tot: k.tot };
    var van;
    if (k.snel === '4w') van = D.addDays(vandaag, -27);
    else if (k.snel === '6m') van = D.addDays(D.addMonths(vandaag, -6), 1);
    else if (k.snel === '1j') van = D.addDays(D.addMonths(vandaag, -12), 1);
    else if (k.snel === 'alles') van = eersteWeging() || D.addDays(vandaag, -27);
    else if (k.snel === 'calorie') {
      var wissels = S.doelGeschiedenis('calorieDoel', store.settings());
      van = wissels.length ? wissels[wissels.length - 1].datum : D.addDays(D.addMonths(vandaag, -3), 1);
    }
    else van = D.addDays(D.addMonths(vandaag, -3), 1);
    return { van: van, tot: vandaag };
  }

  function gewichtLink() {
    return '<div class="card-foot"><button class="btn btn-ghost btn-sm" data-action="naar-gewicht">' +
      'Zelf een periode kiezen</button></div>';
  }

  function renderGewicht() {
    var s = store.settings();
    var k = gewichtKeuze();
    var p = gewichtPeriode(k);
    var g = GD.review.maakGewicht(p.van, p.tot);
    var vandaag = D.today();

    var wissels = S.doelGeschiedenis('calorieDoel', s);
    var snel = SNELKEUZES.slice();
    if (wissels.length) snel.push({ id: 'calorie', label: 'Sinds caloriedoel' });

    var kiezer = '<section class="card"><h2>' + GD.icon('maand') + 'Periode</h2>' +
      '<div class="gw-datums">' +
      '<label class="field"><span class="field-label">Van</span>' +
      '<input type="date" data-gewicht-periode="van" value="' + g.van + '" max="' + vandaag + '"></label>' +
      '<label class="field"><span class="field-label">Tot en met</span>' +
      '<input type="date" data-gewicht-periode="tot" value="' + g.tot + '" max="' + vandaag + '"></label>' +
      '</div>' +
      '<div class="gw-snel" role="group" aria-label="Snelkeuze">' + snel.map(function (o) {
        var actief = k.snel === o.id;
        return '<button class="btn btn-sm' + (actief ? ' gw-actief' : '') + '" data-action="gewicht-snel" data-snel="' +
          o.id + '" aria-pressed="' + actief + '">' + esc(o.label) + '</button>';
      }).join('') + '</div></section>';

    var titel = D.formatShort(g.van) + (g.van.slice(0, 4) !== g.eind.slice(0, 4) ? ' ' + g.van.slice(0, 4) : '') +
      ' – ' + D.formatShort(g.eind) + ' ' + g.eind.slice(0, 4);

    if (!g.wegingen) {
      return kiezer + '<section class="card"><h2>' + GD.icon('weegschaal') + esc(titel) + '</h2>' +
        '<p class="empty">Geen gewicht ingevuld tussen ' + esc(D.formatShort(g.van)) + ' en ' +
        esc(D.formatShort(g.eind)) + '. Kies een andere periode.</p></section>';
    }

    var richting = s.gewichtRichting || 'uit';
    var tempo = Math.abs(S.num(s.gewichtTempo, 0.25));
    var status = richting !== 'uit' && g.perWeek !== null ? S.gewichtStatus(g.perWeek, richting, tempo) : null;
    var tempoTekst = richting === 'uit' ? '' : 'doel ' + (RICHTING_TEKEN[richting] || '') + fmt(tempo, 2);

    var cijfers = '<div class="rv-cijfers rv-cijfers-4">' +
      maandCijfer(fmt(g.begin, 1) + '<span class="unit">kg</span>', 'Begin') +
      maandCijfer(fmt(g.eindGewicht, 1) + '<span class="unit">kg</span>', 'Eind') +
      maandCijfer(g.verschil === null ? '–' : esc(kgVerschil(g.verschil)).replace(' kg', '<span class="unit">kg</span>'),
        'Verschil') +
      maandCijfer(g.perWeek === null ? '–' : esc(kgVerschil(g.perWeek)).replace(' kg', '<span class="unit">kg</span>'),
        'Per week', status ? GD.scoreInk(status.pct) : null, esc(tempoTekst)) +
      '</div>';

    var markeringen = g.calorieWissels.map(function (w) {
      return { datum: w.datum, label: fmt(w.naar) + ' kcal' };
    });

    var uitleg = (g.punten[0].date > g.van
      ? 'Je eerste weging in deze periode is van ' + D.formatShort(g.punten[0].date) + '. ' : '') +
      (g.wegingen === 1
      ? 'Eén weging in deze periode.'
      : (g.weekGemiddeld
        ? 'Begin en eind zijn het gemiddelde van je eerste en je laatste week aan wegingen, zodat één ' +
          'uitschieter niet alles bepaalt.'
        : 'Begin en eind zijn je eerste en je laatste weging; vanaf twee weken worden het weekgemiddelden.') +
        (g.perWeek !== null
          ? ' De stippellijn loopt door al je ' + g.wegingen + ' wegingen.'
          : ' Voor een lijn door je wegingen zijn minstens ' + S.SINDS_MIN_WEEG + ' wegingen over een week nodig.') +
        (status
          ? ' Met ' + kgVerschil(g.perWeek) + ' per week ' +
            (status.status === 'op-schema' || richting === 'behouden' ? 'zit je ' : 'ga je ') +
            (richting === 'behouden' && status.status === 'verkeerd' ? 'buiten je marge'
              : (GEWICHT_OORDEEL[status.status] || status.status)) +
            ' (' + (RICHTING_TEKEN[richting] || '') + fmt(tempo, 2) + ' kg per week).'
          : '') +
        (markeringen.length ? ' De verticale strepen zijn de dagen waarop je je caloriedoel aanpaste.' : ''));

    var details = '<dl class="gw-details">' +
      '<div><dt>Laagste</dt><dd>' + fmt(g.laagste.w, 1) + ' kg <span>' + esc(D.formatShort(g.laagste.date)) + '</span></dd></div>' +
      '<div><dt>Hoogste</dt><dd>' + fmt(g.hoogste.w, 1) + ' kg <span>' + esc(D.formatShort(g.hoogste.date)) + '</span></dd></div>' +
      '<div><dt>Wegingen</dt><dd>' + g.wegingen + '× <span>in ' + g.dagen + ' dagen</span></dd></div>' +
      '<div><dt>Gem. gegeten</dt><dd>' + (g.kcalGem === null ? '–' : fmt(g.kcalGem) + ' kcal <span>' +
        g.kcalDagen + ' dag' + (g.kcalDagen === 1 ? '' : 'en') + '</span>') + '</dd></div>' +
      '</dl>';

    var html = kiezer +
      '<section class="card"><h2>' + GD.icon('weegschaal') + esc(titel) + '</h2>' + cijfers +
      // De grafiek begint bij je eerste weging: drie maanden kiezen terwijl je
      // pas zes weken weegt, gaf anders een halve grafiek leegte.
      C.weightChart(g.punten, S.num(s.gewichtDoel), { van: g.punten[0].date, tot: g.eind, lijn: g.lijn, markeringen: markeringen }) +
      details + '<p class="hint">' + esc(uitleg) + '</p></section>';

    if (g.wijzigingen.length) {
      html += '<section class="card"><h2>' + GD.icon('rapport') + 'Wat je in deze periode aanpaste</h2>' +
        '<ul class="gw-wijzigingen">' + g.wijzigingen.map(function (w) {
          return '<li>' + esc(w.tekst) + '</li>';
        }).join('') + '</ul></section>';
    }
    return html;
  }

  /* ---------------------------- instellingen -------------------------- */

  /** Eén oefening in een schema, met alles wat je eraan kunt verzetten. */
  function schemaOefening(s, oid, i, laatste) {
    var o = GD.lifts.byId(oid);
    if (!o) return '';
    var aantal = GD.lifts.zijden(o).reduce(function (n, z) {
      return n + GD.lifts.historie(oid, z.key).length;
    }, 0);

    return '<li class="schema-oef">' +
      '<input type="text" class="schema-naam" data-oef-naam="' + esc(oid) + '"' +
      ' value="' + esc(o.naam) + '" aria-label="Naam van de oefening">' +
      '<select data-oef-type="' + esc(oid) + '" aria-label="Soort oefening">' +
      opt('gewicht', 'Gewicht × reps', o.type === 'reps' ? 'reps' : 'gewicht') +
      opt('reps', 'Alleen reps', o.type === 'reps' ? 'reps' : 'gewicht') +
      '</select>' +
      '<label class="schema-arm" title="Rechts en links apart bijhouden">' +
      '<input type="checkbox" data-oef-arm="' + esc(oid) + '"' + (o.perArm ? ' checked' : '') + '>' +
      '<span>per arm</span></label>' +
      (GD.rust ? rustKeuze(oid) : '') +
      '<span class="schema-tel" title="Aantal ingevulde sessies">' + aantal + '×</span>' +
      '<span class="schema-knoppen">' +
      '<button class="btn btn-ghost btn-sm" data-action="oef-up" data-schema="' + esc(s.id) + '"' +
      ' data-oef="' + esc(oid) + '"' + (i === 0 ? ' disabled' : '') + ' aria-label="Omhoog">↑</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="oef-down" data-schema="' + esc(s.id) + '"' +
      ' data-oef="' + esc(oid) + '"' + (laatste ? ' disabled' : '') + ' aria-label="Omlaag">↓</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="oef-reset" data-oef="' + esc(oid) + '"' +
      ' title="Startpunt opnieuw vanaf vandaag">↺</button>' +
      '<button class="btn btn-ghost btn-sm" data-action="oef-remove" data-schema="' + esc(s.id) + '"' +
      ' data-oef="' + esc(oid) + '" title="Uit dit schema halen (je historie blijft)">✕</button>' +
      '</span></li>';
  }

  /** De rusttijd van één oefening: je standaard, of een eigen tijd. */
  function rustKeuze(oid) {
    var eigen = GD.rust.eigen(oid);
    var keuzes = GD.rust.KEUZES.slice();
    if (eigen && keuzes.indexOf(eigen) < 0) keuzes.push(eigen);
    keuzes.sort(function (a, b) { return a - b; });
    return '<select class="schema-rust" data-oef-rust="' + esc(oid) + '" aria-label="Rusttijd tussen sets">' +
      '<option value=""' + (eigen ? '' : ' selected') + '>Rust: standaard</option>' +
      keuzes.map(function (k) {
        return '<option value="' + k + '"' + (k === eigen ? ' selected' : '') + '>Rust ' + GD.rust.tijd(k) + '</option>';
      }).join('') +
      '</select>';
  }

  /** Standaard rusttijd en het piepje, boven je schema's. */
  function rustInstellingen(s) {
    if (!GD.rust) return '';
    var nu = GD.rust.standaard();
    var keuzes = GD.rust.KEUZES.slice();
    if (keuzes.indexOf(nu) < 0) keuzes.push(nu);
    keuzes.sort(function (a, b) { return a - b; });
    return '<div class="form-grid rust-instellingen">' +
      '<label class="field"><span class="field-label">Standaard rusttijd</span>' +
      '<select data-rust-standaard>' + keuzes.map(function (k) {
        return '<option value="' + k + '"' + (k === nu ? ' selected' : '') + '>' + GD.rust.tijd(k) + ' min</option>';
      }).join('') + '</select></label>' +
      '</div>' +
      toggle('rustGeluid', 'Piepje als je rust voorbij is',
        'Alleen zolang de app open staat; met je telefoon op stil hoor je het niet. Een iPhone laat een ' +
        'website niet trillen en geen melding geven op je vergrendelscherm, daarom houdt de app je scherm ' +
        'aan zolang de timer loopt.', s.rustGeluid !== false) +
      '<p class="hint">Op de dagpagina staat bij elke oefening een klokje met zijn rusttijd. Tik erop ' +
      'na je set, dan telt onderin de balk af. Hieronder geef je een oefening een eigen tijd, ' +
      'bijvoorbeeld drie minuten bij bankdrukken en anderhalve bij curls.</p>';
  }

  function schemaSection() {
    var lijst = GD.lifts.schemas();

    var blokken = lijst.map(function (s) {
      var ids = s.oefeningen || [];
      var rijen = ids.map(function (oid, i) {
        return schemaOefening(s, oid, i, i === ids.length - 1);
      }).join('');

      return '<div class="schema">' +
        '<div class="schema-head">' +
        '<input type="text" class="schema-titel" data-schema-naam="' + esc(s.id) + '"' +
        ' value="' + esc(s.naam) + '" aria-label="Naam van het schema">' +
        '<button class="btn btn-danger btn-sm" data-action="schema-del" data-schema="' + esc(s.id) + '">Verwijderen</button>' +
        '</div>' +
        (rijen ? '<ul class="schema-lijst">' + rijen + '</ul>'
          : '<p class="hint">Nog geen oefeningen in dit schema.</p>') +
        '<div class="lift-add">' +
        '<input type="text" data-oef-nieuw="' + esc(s.id) + '" list="alle-oefeningen" placeholder="Oefening toevoegen">' +
        '<button class="btn btn-sm" data-action="oef-add" data-schema="' + esc(s.id) + '">Toevoegen</button>' +
        '</div></div>';
    }).join('');

    var namen = GD.lifts.oefeningen().map(function (o) {
      return '<option value="' + esc(o.naam) + '"></option>';
    }).join('');

    return '<section class="card"><h2>' + GD.icon('gesport') + 'Trainingsschema\'s</h2>' +
      '<p class="hint">Per training kies je op de dagpagina één schema en vul je per oefening je ' +
      'beste set in. De app onthoudt je startpunt en je vorige keer, en bepaalt daaruit zelf of je ' +
      'progressive overload hebt gehaald.</p>' +
      rustInstellingen(store.settings()) +
      '<datalist id="alle-oefeningen">' + namen + '</datalist>' +
      (blokken ? '<div class="schemas">' + blokken + '</div>' : '') +
      '<div class="lift-add">' +
      '<input type="text" id="schema-nieuw" placeholder="Nieuw schema, bv. Benen">' +
      '<button class="btn btn-sm" data-action="schema-add">Schema toevoegen</button>' +
      (lijst.length ? '' :
        '<button class="btn btn-primary btn-sm" data-action="startschemas">Push &amp; Pull klaarzetten</button>') +
      '</div>' +
      '<p class="hint">Een oefening uit een schema halen laat je ingevulde sessies staan. ' +
      'Met ↺ begin je opnieuw met tellen, bijvoorbeeld na een deload. Na een blessure hoeft dat niet: ' +
      'je eerste sessies per oefening tellen dan vanzelf alleen mee als ze vooruitgaan.</p>' +
      '</section>';
  }

  /**
   * Uitleg onder de voedingsdoelen: waar het eiwitdoel van vandaag vandaan komt,
   * of wat het zou worden als je het op je gewicht zet.
   */
  function eiwitUitleg(s) {
    var info = S.eiwitDoel(null, s);
    if (s.eiwitBasis !== 'gewicht') {
      return '<p class="hint">Bij spieropbouw wordt 1,6 tot 2,2 gram eiwit per kilo lichaamsgewicht ' +
        'aangehouden. Zet je het doel per kilo, dan schuift het mee zodra je aankomt of afvalt; ' +
        'anders blijft hetzelfde getal staan terwijl jij zwaarder wordt.' +
        (!info.gewicht || info.gewicht <= 0 ? '' :
          ' Bij je huidige ' + fmt(info.gewicht, 1) + ' kg komt ' + fmt(info.vast) + ' g neer op ' +
          fmt(info.vast / info.gewicht, 2) + ' g per kilo.') +
        '</p>';
    }
    if (info.gewicht === null) {
      return '<p class="hint">Er staat de afgelopen twee weken geen gewicht in het dashboard, dus ' +
        'valt er niets af te leiden: zolang dat zo is geldt je vaste doel van ' +
        fmt(info.vast) + ' g.</p>';
    }
    return '<p class="hint">Je doel is nu <strong>' + fmt(info.doel) + ' g per dag</strong>: ' +
      fmt(info.perKg, 1) + ' × ' + fmt(info.gewicht, 1) + ' kg, afgerond op 5 g. Dat gewicht is het ' +
      'gemiddelde van ' + info.metingen + ' weegmoment' + (info.metingen === 1 ? '' : 'en') +
      ' in de afgelopen twee weken, zodat je doel meeschuift met de weegschaal en niet met één ' +
      'ochtend. Weeg je twee weken lang niet, dan geldt je vaste doel van ' + fmt(info.vast) + ' g.</p>';
  }

  /** "vandaag", "gisteren" of "5 dagen geleden" */
  function dagenGeleden(n) {
    if (n <= 0) return 'vandaag';
    if (n === 1) return 'gisteren';
    return n + ' dagen geleden';
  }

  var KOPIE_SOORT = {
    dag: 'dagelijks',
    'voor-wissen': 'vlak voor wissen',
    'voor-terugzetten': 'vlak voor terugzetten',
    'voor-blessure': 'vlak voor een blessureperiode'
  };

  /** De automatische kopieën. Die staan in IndexedDB en komen dus later binnen. */
  function kopieenLijst() {
    if (!GD.vangnet) return '';
    if (ui.kopieen === null || ui.kopieen === undefined) {
      if (!ui.kopieenLaden) {
        ui.kopieenLaden = true;
        GD.vangnet.lijst().then(function (l) { ui.kopieen = l; }, function () { ui.kopieen = false; })
          .then(function () {
            ui.kopieenLaden = false;
            if (ui.view === 'instellingen') tekenStraks();
          });
      }
      return '<p class="hint">Kopieën laden…</p>';
    }
    if (ui.kopieen === false) {
      return '<p class="alert alert-bad">Deze browser laat de app geen kopieën bewaren. ' +
        'Download daarom zelf geregeld een back-up.</p>';
    }
    if (!ui.kopieen.length) {
      return '<p class="hint">Nog geen kopieën. De eerste komt de volgende keer dat je de app opent.</p>';
    }
    return '<ul class="kopieen">' + ui.kopieen.map(function (k) {
      var d = new Date(k.tijd);
      var klok = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      return '<li class="kopie">' +
        '<span class="kopie-wanneer">' + esc(D.dayName(k.datum) + ' ' + D.formatShort(k.datum)) +
        ' · ' + klok + '</span>' +
        '<span class="kopie-wat">' + k.dagen + ' dag' + (k.dagen === 1 ? '' : 'en') + ' · ' +
        esc(KOPIE_SOORT[k.soort] || k.soort) + '</span>' +
        '<span class="kopie-knoppen">' +
        '<button class="btn btn-ghost btn-sm" data-action="kopie-download" data-id="' + esc(k.id) + '">Downloaden</button>' +
        '<button class="btn btn-sm" data-action="kopie-terug" data-id="' + esc(k.id) + '">Terugzetten</button>' +
        '</span></li>';
    }).join('') + '</ul>';
  }

  function dataSection(dates) {
    var st = GD.sync ? GD.sync.status() : { ingelogd: false };
    var n = GD.vangnet ? GD.vangnet.dagenSindsBackup() : null;
    var herinner = GD.vangnet && GD.vangnet.herinneren();

    var waar = st.ingelogd
      ? 'Je gegevens staan op dit apparaat en in je eigen Supabase-project. Die cloud is een ' +
        'tweede kopie, geen back-up: wat hier per ongeluk verdwijnt, verdwijnt daar ook. ' +
        'Download daarom af en toe een back-up en zet hem buiten dit apparaat, bijvoorbeeld in iCloud Drive.'
      : 'Je gegevens staan alleen in deze browser. Download af en toe een back-up en zet hem buiten ' +
        'dit apparaat, bijvoorbeeld in iCloud Drive. Met dat bestand zet je ze ook op een ander apparaat.';

    // De back-up is het enige dat je gegevens redt als dit apparaat of de cloud
    // ze kwijtraakt; daarom een eigen kader, oranje zodra hij te oud is.
    return '<section class="card kluis' + (herinner ? ' kluis-let-op' : '') + '">' +
      '<div class="card-head"><h2>' + GD.icon('schild') + 'Back-up en je data</h2></div>' +
      '<p class="kluis-regel">Laatste back-up op dit apparaat: <strong>' +
      (n === null ? 'nog nooit' : dagenGeleden(n)) + '</strong>.</p>' +
      '<p class="hint">' + waar + '</p>' +
      '<div class="row-actions">' +
      '<button class="btn btn-primary" data-action="export">' + GD.icon('download') + 'Back-up downloaden</button>' +
      '<button class="btn" data-action="pick-json">Back-up terugzetten</button>' +
      '</div>' +
      '<p class="hint">' + dates.length + ' dag' + (dates.length === 1 ? '' : 'en') + ' opgeslagen' +
      (dates.length ? ' (' + esc(D.formatShort(dates[0])) + ' t/m ' + esc(D.formatShort(dates[dates.length - 1])) + ')' : '') +
      '. Terugzetten overschrijft niets: dagen die ontbreken of gewist zijn komen terug, dagen die hier ' +
      'nieuwer zijn blijven staan.</p>' +
      '<hr class="scheiding">' +
      '<div class="inklap inklap-deel' + (isOpen('kopieen') ? '' : ' dicht') + '">' +
      inklapKop('kopieen', 'Automatische kopieën' + (ui.kopieen && ui.kopieen.length
        ? ' <span class="inklap-aantal">' + ui.kopieen.length + '</span>' : ''), 'h3', 'sub-kop') +
      '<div class="inklap-inhoud" id="inklap-kopieen">' +
      '<p class="hint">Elke dag bij het openen, en vlak voor wissen of terugzetten, legt de app zelf een ' +
      'kopie van alles weg. De laatste ' + (GD.vangnet ? GD.vangnet.DAGELIJKS_HOUDEN : 14) + ' dagen blijven ' +
      'bewaard. Ze staan op dit apparaat, dus tegen een kwijtgeraakte telefoon helpen ze niet — daarvoor ' +
      'is de back-up hierboven.</p>' +
      kopieenLijst() +
      '</div></div>' +
      '<hr class="scheiding">' +
      '<div class="row-actions"><button class="btn btn-danger" data-action="wipe">Alles van dit apparaat wissen</button></div>' +
      '</section>';
  }

  /** Onderaan de dag, zolang je te lang geen back-up downloadde. */
  function backupHerinnering() {
    if (!GD.vangnet || !GD.vangnet.herinneren()) return '';
    var n = GD.vangnet.dagenSindsBackup();
    return '<section class="card kluis kluis-let-op">' +
      '<div class="card-head"><h2>' + GD.icon('schild') + 'Back-up</h2>' +
      '<span class="chip">' + (n === null ? 'nog nooit' : 'laatste ' + dagenGeleden(n)) + '</span></div>' +
      '<p class="hint">' + (n === null
        ? 'Je hebt op dit apparaat nog geen back-up gedownload.'
        : 'Je laatste back-up is van ' + n + ' dagen geleden.') +
      ' Eén bestand met al je dagen, trainingen en gewicht. Zet hem in iCloud Drive, dan ben je ' +
      'nooit iets kwijt.</p>' +
      '<div class="row-actions"><button class="btn btn-primary btn-sm" data-action="export">Back-up downloaden</button></div>' +
      '</section>';
  }

  /* ----------------------------- inklappen ---------------------------- */

  /* Welke blokken in de instellingen openstaan, per apparaat onthouden. Alles
     begint dicht: dan zie je eerst welke blokken er zijn, en klap je open wat
     je nodig hebt. Hoort niet bij je gegevens, dus synchroniseert niet. */
  var INKLAP_KEY = 'goaldash.inklap';
  var inklapStand = null;

  function inklapStanden() {
    if (!inklapStand) {
      try { inklapStand = JSON.parse(global.localStorage.getItem(INKLAP_KEY)); } catch (e) { /* standaard */ }
      if (!inklapStand || typeof inklapStand !== 'object' || Array.isArray(inklapStand)) inklapStand = {};
    }
    return inklapStand;
  }

  function isOpen(id) { return inklapStanden()[id] === true; }

  function wisselInklap(id) {
    var st = inklapStanden();
    st[id] = !st[id];
    try { global.localStorage.setItem(INKLAP_KEY, JSON.stringify(st)); } catch (e) { /* dan alleen voor nu */ }
  }

  /** Een kopje dat zijn blok open- en dichtklapt. */
  function inklapKop(id, binnen, tag, klasse) {
    return '<' + tag + (klasse ? ' class="' + klasse + '"' : '') + '>' +
      '<button type="button" class="inklap-knop" data-action="inklap" data-sectie="' + id + '" ' +
      'aria-expanded="' + isOpen(id) + '" aria-controls="inklap-' + id + '">' + binnen +
      '<span class="inklap-pijl">' + GD.icon('chevron') + '</span></button></' + tag + '>';
  }

  /** Maakt van een blok (<section class="card"><h2>…</h2>…</section>) een inklapbaar blok. */
  function inklapSectie(id, sectie) {
    var m = /^<section class="card"><h2>([\s\S]*?)<\/h2>([\s\S]*)<\/section>$/.exec(sectie);
    if (!m) return sectie;
    return '<section class="card inklap' + (isOpen(id) ? '' : ' dicht') + '">' + inklapKop(id, m[1], 'h2') +
      '<div class="inklap-inhoud" id="inklap-' + id + '">' + m[2] + '</div></section>';
  }

  function renderSettings() {
    var s = store.settings();
    var dates = store.allDates();

    var html = inklapSectie('voeding', '<section class="card"><h2>' + GD.icon('eiwit') + 'Voedingsdoelen</h2><div class="form-grid">' +
      '<label class="field"><span class="field-label">Eiwitdoel is</span>' +
      '<select data-setting="eiwitBasis">' +
      opt('vast', 'Een vast aantal gram', s.eiwitBasis) +
      opt('gewicht', 'Per kilo lichaamsgewicht', s.eiwitBasis) +
      '</select></label>' +
      (s.eiwitBasis === 'gewicht'
        ? settingNumber('eiwitPerKg', 'Gram per kilo', 'g/kg', s.eiwitPerKg, '0.1') : '') +
      settingNumber('eiwitDoel',
        s.eiwitBasis === 'gewicht' ? 'Vast doel (terugval)' : 'Eiwitdoel',
        'g per dag', s.eiwitDoel, '1') +
      settingNumber('waterDoel', 'Waterdoel', 'ml per dag', s.waterDoel, '250') +
      settingNumber('calorieDoel', 'Caloriedoel', 'kcal per dag', s.calorieDoel, '10') +
      '<label class="field"><span class="field-label">Caloriedoel geldt als</span>' +
      '<select data-setting="calorieRichting">' +
      opt('max', 'Maximum – eronder blijven', s.calorieRichting) +
      opt('min', 'Minimum – minstens halen', s.calorieRichting) +
      opt('rond', 'Rond het doel – binnen marge', s.calorieRichting) +
      '</select></label>' +
      (s.calorieRichting === 'rond'
        ? settingNumber('calorieMarge', 'Marge', '± kcal', s.calorieMarge, '10') : '') +
      settingNumber('gewichtDoel', 'Streefgewicht', 'kg (optioneel)', s.gewichtDoel, '0.1') +
      '</div>' + eiwitUitleg(s) + calorieWisselBlok(s) + '</section>');

    html += inklapSectie('gewichtsdoel', '<section class="card"><h2>' + GD.icon('weegschaal') + 'Gewichtsdoel</h2>' +
      '<p class="hint">Hiermee wordt je gewicht afgezet tegen je tempo — nooit met je laatste ' +
      'weging, want die schommelt te veel. Woog je in de afgelopen drie weken minstens tien keer, ' +
      'dan beslist de lijn door al die wegingen. Met minder wegingen vergelijkt de app je ' +
      'weekgemiddelde met dat van de week ervoor, en kleurt een afwijking pas als hij twee weken ' +
      'op rij te zien is. Dit staat los van je ' +
      'dagscore: gewicht is een uitkomst, geen gedrag dat je op één dag kunt halen.</p>' +
      '<div class="form-grid">' +
      '<label class="field"><span class="field-label">Ik wil</span>' +
      '<select data-setting="gewichtRichting">' +
      opt('aankomen', 'Aankomen (spieropbouw)', s.gewichtRichting) +
      opt('afvallen', 'Afvallen', s.gewichtRichting) +
      opt('behouden', 'Op gewicht blijven', s.gewichtRichting) +
      opt('uit', 'Niet bijhouden', s.gewichtRichting) +
      '</select></label>' +
      (s.gewichtRichting && s.gewichtRichting !== 'uit'
        ? settingNumber('gewichtTempo',
          s.gewichtRichting === 'behouden' ? 'Toegestane marge' : 'Tempo',
          'kg per week', s.gewichtTempo, '0.05')
        : '') +
      '</div>' +
      (s.gewichtRichting === 'aankomen'
        ? '<p class="hint">Vuistregel voor een rustige bulk: 0,25 tot 0,5 kg per week. ' +
          'Sneller levert vooral extra vet op.</p>'
        : '') +
      '</section>');

    html += inklapSectie('schemas', schemaSection());

    html += inklapSectie('scoreregels', '<section class="card"><h2>' + GD.icon('instellingen') + 'Scoreregels</h2><div class="form-grid">' +
      settingNumber('goedeDagDrempel', 'Drempel goede dag', '% voor streak', s.goedeDagDrempel, '5') +
      '</div>' +
      toggle('countMissingAsZero', 'Lege dagen in het verleden tellen als 0%',
        'Uit betekent: alleen ingevulde dagen tellen mee in week- en maandpercentages.', s.countMissingAsZero) +
      toggle('autoMacro', 'Eiwit- en caloriedoel automatisch bepalen',
        'Leidt “behaald ja/nee” af uit de ingevulde grammen en calorieën.', s.autoMacro) +
      '</section>');

    var weightRows = GD.GOALS.map(function (g) {
      var w = S.weightOf(g, s);
      return '<div class="weight-row">' +
        '<span class="weight-name"><span class="goal-icon">' + GD.icon(g.icon) + '</span>' + esc(g.label) + '</span>' +
        '<input type="range" min="0" max="4" step="0.5" data-weight="' + g.key + '" value="' + w + '">' +
        '<span class="weight-val">' + (w === 0 ? 'uit' : '×' + fmt(w, w % 1 ? 1 : 0)) + '</span>' +
        '</div>';
    }).join('');

    html += inklapSectie('doelgewicht', '<section class="card"><h2>' + GD.icon('week') + 'Gewicht per doel</h2>' +
      '<p class="hint">Hoe zwaar telt elk doel mee in je dagscore? Op 0 telt het doel helemaal niet mee.</p>' +
      '<div class="weights">' + weightRows + '</div>' +
      '<div class="card-foot"><button class="btn btn-ghost btn-sm" data-action="reset-weights">Standaardgewichten herstellen</button></div>' +
      '</section>');

    html += inklapSectie('sync', syncSection());
    html += inklapSectie('health', healthSection());

    html += dataSection(dates);

    html += inklapSectie('uitleg', '<section class="card"><h2>' + GD.icon('melding') + 'Hoe wordt de score berekend?</h2>' +
      '<ul class="explain">' +
      '<li>Elk doel levert punten op: <em>Ja (eiwitrijk)</em> = vol, <em>Ja</em> = 60%, <em>Nee</em> = niets.</li>' +
      '<li>Eiwit, calorieën en progressive overload gaan niet op ja of nee maar op hoe ver je kwam: ' +
      '140 van de 150 gram is geen nul, en vijf van je zes oefeningen vooruit is geen halve dag. ' +
      'Bij overload staat het doel vol zodra meer dan de helft van je oefeningen vooruitging — op ' +
      'álles vooruitgaan, elke sessie, kan nu eenmaal niet.</li>' +
      '<li>Je score is <em>behaalde punten ÷ haalbare punten</em>, met de gewichten hierboven.</li>' +
      '<li>Kies je <em>Rustdag</em> of <em>Blessure</em>, dan telt “gesport” niet mee — een rustdag of ' +
      'een blessure verpest je score dus niet. ' +
      'Progressive overload en de post-workout maaltijd tellen alleen mee op dagen dat je écht getraind hebt. ' +
      'Na een blessure telt een oefening de eerste sessies alleen mee als hij vooruitgaat: lichter ' +
      'beginnen is dan geen terugval. Dat zijn er één per week dat je niet trainde, minstens ' +
      GD.lifts.HERSTEL_MIN + ' en hoogstens ' + GD.lifts.HERSTEL_MAX + '. Was je langer geblesseerd, ' +
      'dan zet je die hele periode in één keer op Blessure bij de oefeningen van een blessuredag.</li>' +
      '<li>Zolang een dag loopt zie je een <em>tussenstand</em>: de punten die je al binnen hebt, ' +
      'gedeeld door alle punten die vandaag te halen waren. De vage ring eromheen laat zien waar je ' +
      'vandaag nog op uit kunt komen, en de ring blijft in één kleur tot de dag om is — een halve dag ' +
      'verdient nog geen oordeel. Het streepje op de ring is je drempel voor een goede dag. ' +
      'Bij afgelopen dagen telt niet-ingevuld als niet gedaan.</li>' +
      '<li><em>Water</em> scoort naar rato: 2,25 van de 3 liter is 75%. Zolang de dag loopt telt de teller ' +
      'pas mee zodra je je doel haalt — anders zou je score \'s ochtends kelderen door een doel waar je nog ' +
      'aan bezig bent. Bij afgelopen dagen telt gewoon het deel dat je haalde.</li>' +
      '<li>Gewicht telt niet mee in je dagscore. Het krijgt een eigen percentage in de ' +
      '<em>Gewichtstrend</em>, afgemeten aan je gewichtsdoel hierboven: in het weekoverzicht ' +
      'de lijn door drie weken zodra die er is, in het maandoverzicht je maandgemiddelde ' +
      'tegenover dat van de maand ervoor.</li>' +
      '<li>De regel onder je meetwaarden en de weekafsluiting kijken naar de lijn door je ' +
      'wegingen van de afgelopen drie weken, zodra je daarin tien keer woog. Eén week kan zomaar ' +
      'een kilo vocht zijn; een lijn door drie weken niet. Met minder wegingen vergelijkt de app ' +
      'weekgemiddelden en waarschuwt hij pas als hetzelfde twee weken op rij te zien is.</li>' +
      '</ul></section>');

    return html;
  }

  /* --------------------------- synchroniseren -------------------------- */

  function tijdstip(ms) {
    if (!ms) return 'nog niet';
    var d = new Date(ms);
    var vandaag = D.iso(d) === D.today();
    var klok = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return vandaag ? 'vandaag om ' + klok : D.formatShort(D.iso(d)) + ' om ' + klok;
  }

  function syncSection() {
    var st = GD.sync.status();
    var c = GD.sync.config();

    var html = '<section class="card"><h2>' + GD.icon('telefoon') + 'Synchroniseren tussen apparaten</h2>';

    if (!st.geconfigureerd) {
      html += '<p class="hint">Vul je telefoon en laptop allebei dezelfde twee gegevens in, ' +
        'log in met je e-mailadres, en je dagen lopen automatisch gelijk. ' +
        'De <strong>project-URL</strong> staat in Supabase onder <em>Settings → Data API</em> ' +
        '(of achter de knop <em>Connect</em> bovenin), de <strong>sleutel</strong> onder ' +
        '<em>Settings → API Keys</em>: neem de <em>publishable key</em>, die in oudere projecten ' +
        '<em>anon public</em> heet. Die mag openbaar zijn; je gegevens zijn beschermd doordat alleen ' +
        'jouw ingelogde account bij jouw rijen kan. Neem nooit de <em>secret</em>- of ' +
        '<em>service_role</em>-sleutel: die omzeilt alle beveiliging.</p>';
    } else {
      html += '<p class="hint">Verbonden met <code>' + esc(c.url.replace(/^https?:\/\//, '')) + '</code>.</p>';
    }

    html += '<div class="form-grid">' +
      '<label class="field"><span class="field-label">Project-URL</span>' +
      '<input type="url" id="sync-url" placeholder="https://xxxx.supabase.co" value="' + esc(c.url) + '">' +
      '<span class="field-hint">Plak gerust de hele API-URL; een staart als /rest/v1 haalt de app er zelf af.</span>' +
      '</label>' +
      '<label class="field"><span class="field-label">Publishable key (of anon key)</span>' +
      '<input type="text" id="sync-key" placeholder="sb_publishable_… of eyJhbGciOi…" value="' +
      esc(c.anonKey) + '"></label>' +
      '</div>' +
      '<div class="row-actions"><button class="btn" data-action="sync-save">Verbinding opslaan</button></div>';

    if (st.geconfigureerd && !st.ingelogd) {
      html += '<hr class="scheiding">' +
        '<div class="form-grid">' +
        '<label class="field"><span class="field-label">E-mailadres</span>' +
        '<input type="email" id="sync-email" inputmode="email" autocomplete="email" placeholder="jij@voorbeeld.nl" value="' +
        esc(ui.syncEmail || '') + '"></label>' +
        '<label class="field"><span class="field-label">Wachtwoord</span>' +
        '<input type="password" id="sync-pass" autocomplete="current-password" placeholder="minstens 6 tekens"></label>' +
        '</div>' +
        '<div class="row-actions">' +
        '<button class="btn btn-primary" data-action="sync-login">Inloggen</button>' +
        '<button class="btn" data-action="sync-signup">Account aanmaken</button>' +
        '</div>' +
        '<p class="hint">Maak dit account één keer aan en log er op je andere apparaat mee in. ' +
        'Het wachtwoord kies je zelf en heeft niets te maken met je Supabase-account.</p>' +
        '<details class="uitleg"><summary>Liever een code per e-mail?</summary>' +
        '<p class="hint">Dat werkt alleen als je in Supabase een eigen mailserver (SMTP) hebt ingesteld: ' +
        'op de gratis ingebouwde mailservice kun je de e-mailsjablonen niet aanpassen, en zonder ' +
        '<code>{{ .Token }}</code> in de sjabloon <em>Magic link or OTP</em> zit er geen code in de mail. ' +
        'De link uit die mail werkt wel, maar opent op een telefoon vaak een ander venster dan de app ' +
        'op je beginscherm — en dan ben je daar nog steeds niet ingelogd.</p>' +
        '<div class="form-grid">' +
        '<label class="field"><span class="field-label">Code uit de e-mail</span>' +
        '<input type="text" id="sync-code" inputmode="numeric" autocomplete="one-time-code" placeholder="6 cijfers"></label>' +
        '</div>' +
        '<div class="row-actions">' +
        '<button class="btn btn-sm" data-action="sync-code">Stuur mij een code</button>' +
        '<button class="btn btn-sm" data-action="sync-code-login">Inloggen met code</button>' +
        '</div></details>';
    }

    if (st.ingelogd) {
      html += '<hr class="scheiding">' +
        '<div class="sync-status">' +
        '<span class="chip">' + (st.bezig ? GD.icon('klok', 14) + 'bezig…' : '✓ ingelogd') +
        (st.email ? ' als ' + esc(st.email) : '') + '</span>' +
        '<span class="chip">laatst bijgewerkt: ' + esc(tijdstip(st.laatst)) + '</span>' +
        '</div>' +
        '<div class="row-actions">' +
        '<button class="btn btn-primary" data-action="sync-now"' + (st.bezig ? ' disabled' : '') + '>Nu synchroniseren</button>' +
        '<button class="btn btn-ghost" data-action="sync-logout">Uitloggen</button>' +
        '</div>';
    }

    if (st.fout) {
      html += '<p class="alert alert-bad">' + esc(st.fout) + '</p>';
    }

    html += '<p class="hint">Per dag wint de laatste wijziging. Vul je \'s ochtends op je telefoon ' +
      'je water in en \'s avonds op je laptop je gewicht, dan blijft allebei staan — alleen als je ' +
      'dezelfde dag op beide apparaten aanpast, telt de laatste. Invullen zonder bereik werkt gewoon; ' +
      'zodra je weer online bent loopt het vanzelf gelijk.</p>' +
      '<details class="uitleg"><summary>Hoe zet ik Supabase klaar?</summary>' +
      '<ol class="explain">' +
      '<li>Maak een gratis account op <strong>supabase.com</strong> en daarna een nieuw project ' +
      '(regio Frankfurt ligt het dichtstbij).</li>' +
      '<li>Open in het project de <strong>SQL Editor</strong>, plak het blok hieronder en klik op ' +
      '<em>Run</em>. Dat maakt twee tabellen en zorgt dat alleen jij bij je eigen rijen kunt.</li>' +
      '<li>Kopieer de <em>Project URL</em> uit <strong>Settings → Data API</strong> en de ' +
      '<em>publishable key</em> uit <strong>Settings → API Keys</strong> naar de velden hierboven. ' +
      'In oudere projecten heet die sleutel <em>anon public</em>. De <em>secret key</em> laat je staan.</li>' +
      '<li>Ga naar <strong>Authentication → Sign In / Providers → Email</strong> en zet ' +
      '<em>Confirm email</em> <strong>uit</strong>. Anders wacht Supabase op een bevestigingsmail ' +
      'voordat je kunt inloggen.</li>' +
      '<li>Maak hierboven één keer een account aan met je e-mailadres en een zelfgekozen wachtwoord. ' +
      'Zet daarna in datzelfde scherm <em>Allow new users to sign up</em> uit, dan kan niemand anders ' +
      'zich nog aanmelden bij jouw project.</li>' +
      '<li>Herhaal stap 3 op je andere apparaat en log daar in met datzelfde e-mailadres en wachtwoord.</li>' +
      '</ol>' +
      '<pre class="sql">' + esc(SQL_SETUP) + '</pre>' +
      '<div class="row-actions"><button class="btn btn-sm" data-action="sync-copy-sql">SQL kopiëren</button></div>' +
      '</details>' +
      '</section>';

    return html;
  }

  var SQL_SETUP = [
    'create table if not exists public.dagen (',
    '  user_id uuid not null references auth.users on delete cascade,',
    '  datum date not null,',
    '  data jsonb,',
    '  verwijderd boolean not null default false,',
    '  bijgewerkt timestamptz not null default now(),',
    '  primary key (user_id, datum)',
    ');',
    '',
    'create table if not exists public.instellingen (',
    '  user_id uuid primary key references auth.users on delete cascade,',
    '  data jsonb not null,',
    '  bijgewerkt timestamptz not null default now()',
    ');',
    '',
    'alter table public.dagen enable row level security;',
    'alter table public.instellingen enable row level security;',
    '',
    'create policy "eigen dagen" on public.dagen',
    '  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
    '',
    'create policy "eigen instellingen" on public.instellingen',
    '  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
    '',
    'grant select, insert, update, delete on public.dagen to authenticated;',
    'grant select, insert, update, delete on public.instellingen to authenticated;'
  ].join('\n');

  var VOEDING_SQL = [
    'create table if not exists public.voeding (',
    '  user_id uuid not null default auth.uid() references auth.users on delete cascade,',
    '  datum date not null,',
    '  kcal numeric,',
    '  eiwit numeric,',
    '  bron text,',
    '  bijgewerkt timestamptz not null default now(),',
    '  primary key (user_id, datum)',
    ');',
    '',
    'alter table public.voeding enable row level security;',
    '',
    'create policy "eigen voeding" on public.voeding',
    '  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
    '',
    'grant select, insert, update, delete on public.voeding to authenticated;'
  ].join('\n');

  /** Eén stap in de handleiding voor de Shortcut. */
  function stap(kop, regels) {
    return '<li><strong>' + esc(kop) + '</strong>' +
      (regels.length ? '<div class="stap-regels">' + regels.map(function (r) {
        return '<div>' + r + '</div>';
      }).join('') + '</div>' : '') + '</li>';
  }

  function veldRegel(naam, waarde) {
    return esc(naam) + ': <code>' + esc(waarde) + '</code>';
  }

  function healthSection() {
    var s = store.settings();
    var st = GD.sync.status();
    var c = GD.sync.config();
    var ov = GD.voeding.overzicht();
    var url = c.url || 'https://jouwproject.supabase.co';
    var sleutel = c.anonKey || 'je publishable key';

    var html = '<section class="card"><h2>' + GD.icon('calorieen') + 'Voeding uit Apple Health</h2>' +
      '<p class="hint">MyFitnessPal schrijft je calorieën en eiwitten naar Apple Health. ' +
      'Een Shortcut op je iPhone leest daar elke avond de dagtotalen uit en zet ze in je eigen ' +
      'Supabase-project; dit dashboard haalt ze bij het synchroniseren op en vult je meetwaarden ' +
      'in. Daarmee gaan ook <em>Eiwitdoel behaald</em> en <em>Caloriedoel behaald</em> vanzelf. ' +
      'Tik je zelf een getal in, dan blijft dat staan: jouw invoer wint.</p>' +
      toggle('voedingSync', 'Voeding ophalen uit Apple Health',
        'Leest de tabel voeding uit je Supabase-project mee bij elke synchronisatie.',
        s.voedingSync);

    if (s.voedingSync) {
      if (!st.geconfigureerd || !st.ingelogd) {
        html += '<p class="alert alert-bad">Zet eerst het synchroniseren hierboven aan en log in — ' +
          'deze koppeling loopt via hetzelfde project.</p>';
      } else if (st.voedingFout) {
        html += '<p class="alert alert-bad">' + esc(st.voedingFout) +
          '<br>Waarschijnlijk bestaat de tabel <code>voeding</code> nog niet. Draai het SQL-blok ' +
          'hieronder in Supabase.</p>';
      } else if (ov.dagen) {
        html += '<div class="sync-status">' +
          '<span class="chip">✓ ' + ov.dagen + ' dag' + (ov.dagen === 1 ? '' : 'en') + ' ontvangen</span>' +
          (ov.bijgewerkt ? '<span class="chip">laatst bijgewerkt: ' + esc(tijdstip(ov.bijgewerkt)) + '</span>' : '') +
          (ov.laatste ? '<span class="chip">t/m ' + esc(D.formatShort(ov.laatste)) + '</span>' : '') +
          '</div>';
      } else {
        html += '<p class="hint">Nog niets ontvangen. Draai de Shortcut één keer met de hand en ' +
          'klik daarna op <em>Nu synchroniseren</em>.</p>';
      }
    }

    html += '<details class="uitleg"><summary>Hoe zet ik dit klaar?</summary>' +
      '<p class="hint">Eenmalig: een tabel in Supabase en een Shortcut op je telefoon. ' +
      'Zet in MyFitnessPal eerst de Apple Health-koppeling aan, zodat je voeding daar terechtkomt.</p>' +
      '<p class="hint"><strong>1. De tabel.</strong> Open in Supabase de SQL Editor, plak dit blok ' +
      'en klik op <em>Run</em>. Alleen jij kunt bij je eigen rijen, net als bij je dagen.</p>' +
      '<pre class="sql">' + esc(VOEDING_SQL) + '</pre>' +
      '<div class="row-actions"><button class="btn btn-sm" data-action="voeding-copy-sql">SQL kopiëren</button></div>' +
      '<p class="hint"><strong>2. De Shortcut.</strong> Open de app Opdrachten (Shortcuts) op je ' +
      'iPhone en maak een nieuwe opdracht met deze stappen:</p>' +
      '<ol class="explain stappen">' +
      stap('Zoek gezondheidswaarden', [
        veldRegel('Type', 'is Voedingsenergie'),
        veldRegel('Begindatum', 'is vandaag'),
        veldRegel('Eenheid', 'kcal'),
        'Daaronder: <em>Bereken statistieken</em> → <em>Som</em>, en daar weer onder ' +
        '<em>Stel variabele in</em> met de naam <code>kcal</code>.'
      ]) +
      stap('Nog een keer, nu met type Eiwitten en eenheid g', [
        'Weer <em>Bereken statistieken</em> → <em>Som</em>, en daaronder ' +
        '<em>Stel variabele in</em> met de naam <code>eiwit</code>.',
        'Die twee <em>Stel variabele in</em>-acties lijken overbodig, maar beide sommen heten ' +
        'in de variabelenbalk <em>Statistieken</em>. Zonder eigen naam pak je gegarandeerd een ' +
        'keer de verkeerde.'
      ]) +
      stap('Huidige datum → Formatteer datum', [
        veldRegel('Datumnotatie', 'Aangepast'),
        veldRegel('Formatteer tekenreeks', 'yyyy-MM-dd'),
        'Die letters zijn geen Nederlands maar een vaste code; ze blijven ook op een Nederlandse ' +
        'iPhone zo staan. Zet er daaronder <em>Stel variabele in</em> met de naam ' +
        '<code>datum</code>.'
      ]) +
      stap('Haal inhoud van URL op — inloggen', [
        veldRegel('URL', url + '/auth/v1/token?grant_type=password'),
        veldRegel('Methode', 'POST'),
        veldRegel('Koptekst apikey', sleutel),
        veldRegel('Koptekst Content-Type', 'application/json'),
        'Vraag om hoofdtekst: <em>JSON</em>, met alleen <code>email</code> en ' +
        '<code>password</code> van je dashboard-account.',
        'Daarna een <strong>losse actie</strong> <em>Haal woordenboekwaarde op</em> → sleutel ' +
        '<code>access_token</code>. Dus niet als veld in de hoofdtekst hierboven.'
      ]) +
      stap('Haal inhoud van URL op — wegschrijven', [
        veldRegel('URL', url + '/rest/v1/voeding?on_conflict=user_id,datum'),
        veldRegel('Methode', 'POST'),
        veldRegel('Koptekst apikey', sleutel),
        'Koptekst <code>Authorization</code>: typ <code>Bearer</code> plus een spatie en voeg ' +
        'daarna het blokje van <em>Haal woordenboekwaarde op</em> in. Zonder die spatie ' +
        'weigert Supabase het token.',
        veldRegel('Koptekst Prefer', 'resolution=merge-duplicates'),
        veldRegel('Koptekst Content-Type', 'application/json'),
        'Vraag om hoofdtekst: <em>JSON</em> met vier velden: <code>datum</code>, ' +
        '<code>kcal</code> en <code>eiwit</code> (die twee als type <em>Getal</em>) en ' +
        '<code>bron</code> met de letterlijke tekst <code>apple-health</code>. ' +
        '<code>bijgewerkt</code> vult Supabase zelf in.',
        'In <code>datum</code>, <code>kcal</code> en <code>eiwit</code> hoort een blauw of grijs ' +
        '<strong>variabeleblokje</strong> te staan, geen getypte tekst. Staat er gewoon het woord ' +
        '<em>datum</em>, dan stuur je die letters naar Supabase en weigert hij de rij. Let ook op ' +
        'een losse <code>0</code> die vóór een blokje is blijven staan — die haalt je hele getal ' +
        'overhoop.'
      ]) +
      stap('Draai de opdracht één keer met de hand en kijk naar het getal', [
        'Rond de 2.000 à 3.000 bij <code>kcal</code>: goed. Zie je iets van 10.000, dan staat de ' +
        'eenheid in stap 1 nog op kilojoules. Controleer daarna in Supabase onder ' +
        '<em>Table Editor → voeding</em> of er een rij bij staat.'
      ]) +
      stap('Automatisering', [
        'Tabblad <em>Automatisering</em> → <em>Tijdstip</em> → 23:30 → <em>Direct uitvoeren</em>. ' +
        'Dan draait hij elke avond vanzelf.'
      ]) +
      '</ol>' +
      '<p class="hint">Je wachtwoord staat daarmee in die Shortcut, op je eigen telefoon. Dat is de ' +
      'prijs voor een koppeling zonder eigen app; wil je hem intrekken, wijzig dan je wachtwoord — ' +
      'dan stopt alleen de Shortcut ermee. Log je in de Shortcut in met hetzelfde account als in ' +
      'dit dashboard.</p>' +
      '<p class="hint">Wil je ook nog laat ingevoerde maaltijden meenemen? Herhaal stap 1, 2 en 4 ' +
      'met periode <em>Gisteren</em> en de datum van gisteren.</p>' +
      '</details></section>';

    return html;
  }

  /**
   * Je aanpassingen van het caloriedoel, en er één alsnog invullen die de app
   * niet meekreeg. Zonder die datum rekent het advies met weken waarin je nog
   * op je oude doel at, en zegt het "eet minder" terwijl je dat al doet.
   */
  function calorieWisselBlok(s) {
    var lijst = S.doelGeschiedenis('calorieDoel', s).filter(function (r) {
      return +r.van > 0 && +r.naar > 0;
    }).reverse();
    var rijen = lijst.length
      ? '<ul class="kopieen">' + lijst.map(function (r) {
        return '<li class="kopie">' +
          '<span class="kopie-wanneer">' + esc(D.formatShort(r.datum) + ' ' + D.parse(r.datum).getFullYear()) + '</span>' +
          '<span class="kopie-wat">' + fmt(+r.van) + ' → ' + fmt(+r.naar) + ' kcal' +
          (r.achteraf ? ' · achteraf ingevuld' : '') + '</span>' +
          (r.achteraf
            ? '<span class="kopie-knoppen"><button class="btn btn-ghost btn-sm" data-action="calorie-wissel-weg"' +
              ' data-datum="' + esc(r.datum) + '">Weghalen</button></span>'
            : '') +
          '</li>';
      }).join('') + '</ul>'
      : '<p class="hint">De app kent nog geen aanpassingen van je caloriedoel.</p>';

    return '<hr class="scheiding">' +
      '<h3 class="sub-kop">Aanpassingen van je caloriedoel</h3>' + rijen +
      '<p class="hint">Verzette je je caloriedoel zonder dat de app het weet, bijvoorbeeld voordat hij ' +
      'dat bijhield? Vul het hier alsnog in. Het advies rekent dan vanaf die dag, met twee weken rust ' +
      'erna, en de dagen ervóór worden weer gemeten aan het doel dat toen gold.</p>' +
      '<div class="form-grid cw-form">' +
      '<label class="field cw-datum"><span class="field-label">Datum</span>' +
      '<input type="date" id="cw-datum" max="' + D.addDays(D.today(), -1) + '"></label>' +
      '<label class="field"><span class="field-label">Van</span><span class="field-input">' +
      '<input type="number" inputmode="numeric" step="10" id="cw-van" placeholder="oud doel">' +
      '<span class="field-unit">kcal</span></span></label>' +
      '<label class="field"><span class="field-label">Naar</span><span class="field-input">' +
      '<input type="number" inputmode="numeric" step="10" id="cw-naar" value="' + esc(s.calorieDoel) + '">' +
      '<span class="field-unit">kcal</span></span></label>' +
      '</div>' +
      '<div class="row-actions"><button class="btn btn-sm" data-action="calorie-wissel-erbij">Aanpassing toevoegen</button></div>';
  }

  function opt(v, label, current) {
    return '<option value="' + v + '"' + (current === v ? ' selected' : '') + '>' + esc(label) + '</option>';
  }

  function settingNumber(key, label, unit, value, step) {
    return '<label class="field"><span class="field-label">' + esc(label) + '</span>' +
      '<span class="field-input"><input type="number" inputmode="decimal" step="' + step + '" data-setting="' + key + '"' +
      ' value="' + (value === null || value === undefined ? '' : esc(value)) + '">' +
      '<span class="field-unit">' + esc(unit) + '</span></span></label>';
  }

  function toggle(key, label, hint, checked) {
    return '<label class="switch">' +
      '<input type="checkbox" data-setting="' + key + '"' + (checked ? ' checked' : '') + '>' +
      '<span class="switch-body"><span class="switch-label">' + esc(label) + '</span>' +
      '<span class="switch-hint">' + esc(hint) + '</span></span></label>';
  }

  /* ------------------------------- render ----------------------------- */

  /** Synchronisatieknop in de kopbalk: op elke pagina bereikbaar. */
  function renderSyncButton() {
    var knop = $('#btn-sync');
    if (!knop || !GD.sync) return;
    var st = GD.sync.status();
    knop.hidden = !(st.geconfigureerd && st.ingelogd);
    knop.classList.toggle('btn-sync-bezig', st.bezig);
    knop.disabled = st.bezig;
    knop.title = st.bezig
      ? 'Bezig met synchroniseren…'
      : 'Nu synchroniseren — laatst bijgewerkt ' + tijdstip(st.laatst);
  }

  var laatsteView = null;
  var laatsteAnchor = null;

  /* Iets van buitenaf (een synchronisatie, een ander tabblad) wil het scherm
     opnieuw tekenen. Zit je op dat moment in een veld te typen, dan zou dat
     veld onder je vingers verdwijnen, met wat je al had getypt. Dan wacht het
     tot je het veld verlaat. */
  var uitgesteld = false;

  function aanHetTypen() {
    var a = document.activeElement;
    return !!(a && a.closest && a.closest('#view') &&
      a.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea'));
  }

  function tekenStraks() {
    if (aanHetTypen()) {
      uitgesteld = true;
      renderSyncButton();
      return;
    }
    render();
  }

  /* Licht of donker is een keuze per apparaat: 's avonds op je telefoon wil je
     iets anders dan overdag op je laptop. Daarom staat het hier, in dit
     apparaat, en niet in de instellingen die meesynchroniseren. Eerder zette
     het wisselen op je laptop je telefoon ook om. Wie het nog nooit wisselde,
     krijgt wat er in de instellingen stond. */
  var THEMA_KEY = 'goaldash.thema';

  function thema() {
    try {
      var t = global.localStorage.getItem(THEMA_KEY);
      if (t === 'light' || t === 'dark') return t;
    } catch (e) { /* geen opslag: dan de instelling */ }
    return store.settings().theme === 'light' ? 'light' : 'dark';
  }

  function zetThema(t) {
    try { global.localStorage.setItem(THEMA_KEY, t); } catch (e) { /* dan alleen voor nu */ }
    document.documentElement.setAttribute('data-theme', t);
  }

  function render() {
    uitgesteld = false;
    var s = store.settings();
    document.documentElement.setAttribute('data-theme', thema());
    renderSyncButton();

    $$('.tab').forEach(function (t) {
      var active = t.dataset.view === ui.view;
      t.classList.toggle('tab-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    var nav = $('#period-nav');
    if (ui.view === 'instellingen' || ui.view === 'gewicht') {
      nav.hidden = true;
    } else {
      nav.hidden = false;
      $('#period-label').textContent = periodLabel();
      $('#btn-today').hidden = isCurrentPeriod();
    }

    var html;
    if (ui.view === 'dag') html = renderDay();
    else if (ui.view === 'week') html = renderWeek();
    else if (ui.view === 'maand') html = renderMonth();
    else if (ui.view === 'gewicht') html = renderGewicht();
    else html = renderSettings();

    // Een klik op een doel tekent het hele scherm opnieuw. Alleen bij écht
    // navigeren (ander tabblad, andere dag) hoort daar een animatie bij —
    // anders zou de pagina bij elk vinkje opnieuw komen opzetten.
    var navigatie = laatsteView !== ui.view || laatsteAnchor !== ui.anchor;
    laatsteView = ui.view;
    laatsteAnchor = ui.anchor;

    $('#view').innerHTML = html;
    $('#view').setAttribute('data-view', ui.view);
    if (ui.view === 'dag') meldNieuweMijlpaal();
    if (navigatie) naarBoven();
    onthulKaarten(navigatie);
  }

  /* ------------------------------ beweging ---------------------------- */

  function stilAub() {
    return typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function naarBoven() {
    if (window.scrollY < 4) return;
    try {
      window.scrollTo({ top: 0, behavior: stilAub() ? 'auto' : 'smooth' });
    } catch (e) {
      window.scrollTo(0, 0);  // oudere browsers kennen het objectvorm-argument niet
    }
  }

  /**
   * Kaarten komen omhoog zodra ze in beeld schuiven. De eerste paar krijgen
   * een klein verschil in vertraging, zodat het scherm zich opbouwt in plaats
   * van in één klap te verschijnen.
   */
  var kijker = null;

  function onthulKaarten(navigatie) {
    if (kijker) kijker.disconnect();
    if (!navigatie || stilAub() || typeof IntersectionObserver !== 'function') return;

    var kaarten = $$('#view > .card');
    if (!kaarten.length) return;

    kaarten.forEach(function (kaart, i) {
      kaart.classList.add('onthul');
      kaart.style.setProperty('--vertraging', (Math.min(i, 6) * 0.05).toFixed(2) + 's');
    });

    kijker = new IntersectionObserver(function (items) {
      items.forEach(function (item) {
        if (!item.isIntersecting) return;
        item.target.classList.add('onthul-zichtbaar');
        kijker.unobserve(item.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.02 });

    kaarten.forEach(function (kaart) { kijker.observe(kaart); });

    /* Vangnet. Een kaart die om wat voor reden ook nooit een seintje krijgt,
       zou anders onzichtbaar blijven staan — en dan is je dag weg achter een
       animatie die niet afging. Eerst wat in beeld staat, daarna de rest. */
    clearTimeout(onthulKaarten._t1);
    clearTimeout(onthulKaarten._t2);
    onthulKaarten._t1 = setTimeout(function () {
      kaarten.forEach(function (kaart) {
        if (kaart.getBoundingClientRect().top < window.innerHeight) {
          kaart.classList.add('onthul-zichtbaar');
        }
      });
    }, 1200);
    onthulKaarten._t2 = setTimeout(function () {
      kaarten.forEach(function (kaart) { kaart.classList.add('onthul-zichtbaar'); });
    }, 4000);
  }

  /* De bovenbalk plakt; zodra je scrolt hoort hij zich los te maken van de
     inhoud, anders zweeft de tekst er zonder rand doorheen. */
  function volgScroll() {
    var balk = $('.topbar');
    if (!balk) return;
    var bezig = false;
    function bijwerken() {
      balk.classList.toggle('topbar-vast', window.scrollY > 4);
      bezig = false;
    }
    window.addEventListener('scroll', function () {
      if (bezig) return;
      bezig = true;
      window.requestAnimationFrame(bijwerken);
    }, { passive: true });
    bijwerken();
  }

  function isCurrentPeriod() {
    var t = D.today();
    if (ui.view === 'dag') return ui.anchor === t;
    if (ui.view === 'week') return D.startOfWeek(ui.anchor) === D.startOfWeek(t);
    if (ui.view === 'maand') return D.startOfMonth(ui.anchor) === D.startOfMonth(t);
    return true;
  }

  /* ------------------------------- acties ----------------------------- */

  function toast(msg, kind) {
    var el = $('#toast');
    el.textContent = msg;
    el.className = 'toast toast-show' + (kind ? ' toast-' + kind : '');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.className = 'toast'; }, 2600);
  }

  function meldSync(r) {
    var delen = [];
    if (r.opgehaald) delen.push(r.opgehaald + ' dag(en) opgehaald');
    if (r.verstuurd) delen.push(r.verstuurd + ' verstuurd');
    if (r.voeding) delen.push(r.voeding + ' × voeding uit Apple Health');
    if (!delen.length) { toast('Alles liep al gelijk.'); return; }
    toast(delen.join(', ') + '.');
  }

  /**
   * Welke antwoorden "Neem gisteren over" mag kopiëren.
   *
   * Alleen je vinkjes: ontbijt, lunch, creatine en zo. Bewust een lijst van
   * wat wél mag, in plaats van wat niet: een nieuw meetveld komt er dan nooit
   * per ongeluk bij. Niet mee gaan:
   * - metingen (gewicht, calorieën, eiwit): die van gisteren op vandaag zetten
   *   is een verzonnen meting. Hij telde mee in je trendlijn en je verbruik, en
   *   Apple Health kon de dag daarna niet meer invullen;
   * - tellers (water) en je oefeningen: die beginnen elke dag opnieuw;
   * - progressive overload: dat volgt uit je sets, niet uit gisteren;
   * - eiwit- en caloriedoel behaald, zolang de app dat zelf uit je getallen
   *   afleidt: een overgenomen "ja" zou dat oordeel van vandaag overschrijven.
   */
  function overTeNemen() {
    var s = store.settings();
    return GD.GOALS.filter(function (g) {
      if (g.type === 'meter' || g.key === 'overload') return false;
      if (g.macro && s.autoMacro) return false;
      return true;
    }).map(function (g) { return g.key; });
  }

  function copyYesterday() {
    var prev = store.entry(D.addDays(ui.anchor, -1));
    if (!prev) { toast('Gisteren is nog niet ingevuld.', 'bad'); return; }
    var n = 0;
    overTeNemen().forEach(function (k) {
      var waarde = prev[k];
      if (waarde === null || waarde === undefined || waarde === '') return;
      store.setField(ui.anchor, k, waarde);
      n++;
    });
    toast(n ? 'Je vinkjes van gisteren overgenomen.' : 'Gisteren staan geen vinkjes om over te nemen.');
    render();
  }

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type || 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function handleAction(action, el) {
    if (action === 'set-goal') {
      var key = el.dataset.goal, value = el.dataset.value;
      var current = store.entry(ui.anchor) ? store.entry(ui.anchor)[key] : null;
      store.setField(ui.anchor, key, current === value ? null : value);
      render();
      return;
    }
    if (action === 'meter-add') {
      var goal = GD.goalByKey(el.dataset.goal);
      var huidig = S.num((store.entry(ui.anchor) || {})[goal.field], 0) || 0;
      var nieuw = Math.max(0, huidig + parseInt(el.dataset.amount, 10));
      store.setField(ui.anchor, goal.field, nieuw > 0 ? nieuw : null);
      render();
      return;
    }
    if (action === 'meter-clear') {
      var g2 = GD.goalByKey(el.dataset.goal);
      store.setField(ui.anchor, g2.field, null);
      render();
      return;
    }
    if (action === 'lift-schema') {
      var huidigSchema = GD.lifts.dagSchema(ui.anchor);
      var gekozen = el.dataset.schema;
      GD.lifts.setDagSchema(ui.anchor, huidigSchema === gekozen ? null : gekozen);
      render();
      return;
    }
    if (action === 'lift-add') {
      var veld = $('#lift-nieuw');
      var naamNieuw = veld ? veld.value.trim() : '';
      if (!naamNieuw) { toast('Vul eerst een naam in.', 'bad'); return; }
      GD.lifts.addToSchema(el.dataset.schema, GD.lifts.addOefening(naamNieuw));
      toast(naamNieuw + ' toegevoegd.');
      render();
      return;
    }
    if (action === 'lift-clear') {
      GD.lifts.wisOefening(ui.anchor, el.dataset.oef);
      render();
      return;
    }
    if (action === 'lift-grafiek') {
      ui.liftGrafiek = ui.liftGrafiek === el.dataset.oef ? null : el.dataset.oef;
      render();
      return;
    }
    if (action === 'review-week') {
      ui.view = 'week';
      render();
      return;
    }
    if (action === 'inklap') {
      wisselInklap(el.dataset.sectie);
      render();
      return;
    }
    if (action === 'gewicht-snel') {
      zetGewichtKeuze({ snel: el.dataset.snel });
      render();
      return;
    }
    if (action === 'naar-gewicht') {
      ui.view = 'gewicht';
      render();
      return;
    }
    if (action === 'maand-bekijk') {
      ui.view = 'maand';
      ui.anchor = el.dataset.maand;
      render();
      return;
    }
    if (action === 'maand-verberg') {
      GD.review.markeerMaandGezien(el.dataset.maand);
      toast('Maandafsluiting staat in het maandoverzicht.');
      render();
      return;
    }
    if (action === 'review-verberg') {
      GD.review.markeerGezien(ui.anchor);
      toast('Weekafsluiting staat in het weekoverzicht.');
      render();
      return;
    }
    if (action === 'startschemas') {
      var n = GD.lifts.startschemasToevoegen();
      toast(n + ' schema\'s klaargezet.');
      render();
      return;
    }
    if (action === 'schema-add') {
      var sVeld = $('#schema-nieuw');
      var sNaam = sVeld ? sVeld.value.trim() : '';
      if (!sNaam) { toast('Vul eerst een naam in.', 'bad'); return; }
      GD.lifts.addSchema(sNaam);
      render();
      return;
    }
    if (action === 'schema-del') {
      var schema = GD.lifts.schemaById(el.dataset.schema);
      if (schema && confirm('Schema "' + schema.naam + '" verwijderen? Je ingevulde sessies blijven staan.')) {
        GD.lifts.deleteSchema(el.dataset.schema);
        render();
      }
      return;
    }
    if (action === 'oef-add') {
      var oVeld = $('[data-oef-nieuw="' + el.dataset.schema + '"]');
      var oNaam = oVeld ? oVeld.value.trim() : '';
      if (!oNaam) { toast('Vul eerst een naam in.', 'bad'); return; }
      GD.lifts.addToSchema(el.dataset.schema, GD.lifts.addOefening(oNaam));
      render();
      return;
    }
    if (action === 'oef-up' || action === 'oef-down') {
      GD.lifts.moveInSchema(el.dataset.schema, el.dataset.oef, action === 'oef-up' ? -1 : 1);
      render();
      return;
    }
    if (action === 'oef-remove') {
      GD.lifts.removeFromSchema(el.dataset.schema, el.dataset.oef);
      render();
      return;
    }
    if (action === 'oef-reset') {
      if (confirm('Opnieuw beginnen met tellen voor "' + GD.lifts.naam(el.dataset.oef) +
        '"? Je eerstvolgende sessie wordt je nieuwe startpunt.')) {
        GD.lifts.resetStart(el.dataset.oef, D.today());
        toast('Startpunt opnieuw gezet.');
        render();
      }
      return;
    }
    if (action === 'verbruik-doel') {
      var nieuw = S.num(el.dataset.kcal);
      if (nieuw !== null) {
        toast('Caloriedoel staat op ' + nieuw + ' kcal.' + (store.zetCalorieDoel(nieuw)
          ? ' Over twee weken kijk ik of het klopt.' : ''));
        render();
      }
      return;
    }
    if (action === 'rust-start') {
      if (GD.rust) GD.rust.start(el.dataset.oef);
      return;
    }
    if (action === 'calorie-wissel-erbij') {
      var cwDatum = $('#cw-datum').value;
      var cwFout = store.calorieWisselAchteraf(cwDatum, S.num($('#cw-van').value), S.num($('#cw-naar').value));
      if (cwFout) { toast(cwFout, 'bad'); return; }
      var cw = S.doelWissel();
      toast('Aanpassing van ' + D.formatShort(cwDatum) + ' toegevoegd.' + (cw && cw.datum === cwDatum
        ? (cw.rust ? ' Tot ' + D.formatShort(cw.totDatum) + ' wacht het advies af.'
          : ' Het advies rekent nu vanaf die dag.')
        : ''));
      render();
      return;
    }
    if (action === 'calorie-wissel-weg') {
      if (confirm('De aanpassing van ' + D.formatShort(el.dataset.datum) + ' weghalen?')) {
        store.calorieWisselWeg(el.dataset.datum);
        toast('Weggehaald.');
        render();
      }
      return;
    }
    if (action === 'plateau-negeren') {
      GD.lifts.plateauWegklikken(el.dataset.oef, S.num(el.dataset.sessies) || 0, el.dataset.vanaf || null);
      toast('Gemeld zodra het langer stilstaat, of als hij na vooruitgang opnieuw vastloopt.');
      render();
      return;
    }
    if (action === 'blessure-periode') {
      var bpVan = ($('#bp-van') || {}).value || '';
      var bpTot = ($('#bp-tot') || {}).value || '';
      var isoDatum = /^\d{4}-\d{2}-\d{2}$/;
      if (!isoDatum.test(bpVan) || !isoDatum.test(bpTot)) { toast('Vul allebei de datums in.', 'bad'); return; }
      if (bpVan > bpTot) { toast('De begindatum ligt na de einddatum.', 'bad'); return; }
      if (bpTot > D.today()) { toast('Een blessure in de toekomst kun je nog niet invullen.', 'bad'); return; }
      if (D.dagenTussen(bpVan, bpTot) > 365) { toast('Dat is meer dan een jaar. Kies een kortere periode.', 'bad'); return; }
      // Eerst een kopie, zoals bij wissen en terugzetten. Lukt die niet, dan
      // gaat het toch door: dit vult alleen "gesport" in en wist niets.
      var kopie = GD.vangnet ? GD.vangnet.maak('voor-blessure').catch(function () { return null; }) : Promise.resolve(null);
      kopie.then(function () {
        var r = GD.lifts.markeerBlessure(bpVan, bpTot);
        ui.kopieen = null;
        toast(r.gezet
          ? r.gezet + ' dag' + (r.gezet === 1 ? '' : 'en') + ' op Blessure gezet.' +
            (r.getraind ? ' ' + r.getraind + ' dag' + (r.getraind === 1 ? '' : 'en') +
              ' waarop je trainde ' + (r.getraind === 1 ? 'bleef' : 'bleven') + ' staan.' : '')
          : 'Er viel niets te veranderen: die dagen stonden al op Blessure of je trainde toen.');
        render();
      });
      return;
    }
    if (action === 'geen-blessure') {
      var weg = store.settings().geenBlessure.slice(-19);
      weg.push(el.dataset.vorige);
      store.setSetting('geenBlessure', weg);
      toast('Dan blijft het een gewone pauze.');
      render();
      return;
    }
    if (action === 'plateau-herstart') {
      if (confirm('Opnieuw beginnen met tellen voor "' + GD.lifts.naam(el.dataset.oef) +
        '"? Je eerstvolgende sessie wordt je nieuwe startpunt, zodat een lichtere week niet ' +
        'als terugval telt.')) {
        GD.lifts.resetStart(el.dataset.oef, D.today());
        toast('Startpunt opnieuw gezet.');
        render();
      }
      return;
    }
    if (action === 'copy-yesterday') { copyYesterday(); return; }
    if (action === 'delete-day') {
      if (confirm('Alles van ' + D.formatDate(ui.anchor) + ' wissen?')) {
        store.deleteEntry(ui.anchor);
        toast('Dag gewist.');
        render();
      }
      return;
    }
    if (action === 'reset-weights') {
      GD.GOALS.forEach(function (g) { store.setWeight(g.key, g.weight); });
      toast('Standaardgewichten hersteld.');
      render();
      return;
    }
    if (action === 'sync-save') {
      GD.sync.setConfig($('#sync-url').value, $('#sync-key').value);
      toast(GD.sync.isConfigured() ? 'Verbinding opgeslagen.' : 'Verbinding gewist.');
      render();
      return;
    }
    if (action === 'sync-code') {
      var adres = ($('#sync-email').value || '').trim();
      if (!adres) { toast('Vul eerst je e-mailadres in.', 'bad'); return; }
      ui.syncEmail = adres;
      el.disabled = true;
      GD.sync.sendCode(adres).then(function () {
        toast('Code verstuurd, kijk in je mail.');
      }).catch(function (e) {
        toast(e.message, 'bad');
      }).then(function () {
        el.disabled = false;
      });
      return;
    }
    if (action === 'sync-login' || action === 'sync-signup') {
      var adres3 = ($('#sync-email').value || '').trim();
      var wachtwoord = $('#sync-pass').value || '';
      if (!adres3 || !wachtwoord) { toast('Vul je e-mailadres en wachtwoord in.', 'bad'); return; }
      if (wachtwoord.length < 6) { toast('Kies een wachtwoord van minstens zes tekens.', 'bad'); return; }
      ui.syncEmail = adres3;
      el.disabled = true;
      var actie = action === 'sync-signup'
        ? GD.sync.signUp(adres3, wachtwoord).then(function (r) {
          if (!r.ingelogd) {
            throw new Error('Account aangemaakt, maar Supabase wacht op een bevestiging per e-mail. ' +
              'Zet onder Authentication → Sign In / Providers → Email de optie "Confirm email" uit ' +
              'en log daarna gewoon in.');
          }
        })
        : GD.sync.signIn(adres3, wachtwoord);

      actie.then(function () {
        toast('Ingelogd, gegevens worden opgehaald.');
        render();
        return GD.sync.syncNow();
      }).then(function (r) {
        if (r) meldSync(r);
        render();
      }).catch(function (e) {
        toast(e.message, 'bad');
        render();
      });
      return;
    }
    if (action === 'sync-code-login') {
      var adres2 = ($('#sync-email').value || '').trim();
      var code = ($('#sync-code').value || '').trim();
      if (!adres2 || !code) { toast('Vul je e-mailadres en de code in.', 'bad'); return; }
      ui.syncEmail = adres2;
      el.disabled = true;
      GD.sync.verifyCode(adres2, code).then(function () {
        toast('Ingelogd, gegevens worden opgehaald.');
        render();
        return GD.sync.syncNow();
      }).then(function (r) {
        if (r) meldSync(r);
        render();
      }).catch(function (e) {
        toast(e.message, 'bad');
        render();
      });
      return;
    }
    if (action === 'sync-now') {
      el.disabled = true;
      render();
      GD.sync.syncNow().then(function (r) {
        if (r) meldSync(r);
        render();
      }).catch(function (e) {
        toast(e.message, 'bad');
        render();
      });
      return;
    }
    if (action === 'sync-logout') {
      if (confirm('Uitloggen? Je gegevens op dit apparaat blijven gewoon staan.')) {
        // signOut trekt de sessie ook bij Supabase in, dus even wachten.
        GD.sync.signOut().then(function () {
          toast('Uitgelogd.');
          render();
        });
      }
      return;
    }
    if (action === 'sync-copy-sql') {
      var kopie = SQL_SETUP;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(kopie).then(function () {
          toast('SQL gekopieerd.');
        }).catch(function () {
          toast('Kopiëren mislukt, selecteer de tekst handmatig.', 'bad');
        });
      } else {
        toast('Kopiëren kan hier niet, selecteer de tekst handmatig.', 'bad');
      }
      return;
    }
    if (action === 'voeding-overnemen') {
      if (GD.voeding.overnemen(ui.anchor, el.dataset.veld)) {
        toast('Waarde uit Apple Health overgenomen.');
        render();
      }
      return;
    }
    if (action === 'voeding-copy-sql') {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(VOEDING_SQL).then(function () {
          toast('SQL gekopieerd.');
        }).catch(function () {
          toast('Kopiëren mislukt, selecteer de tekst handmatig.', 'bad');
        });
      } else {
        toast('Kopiëren kan hier niet, selecteer de tekst handmatig.', 'bad');
      }
      return;
    }
    if (action === 'export') {
      download('goal-dashboard-' + D.today() + '.json', store.exportJSON());
      if (GD.vangnet) GD.vangnet.backupGemaakt();
      toast('Back-up gedownload. Zet hem buiten dit apparaat, bijvoorbeeld in iCloud Drive.');
      render();
      return;
    }
    if (action === 'pick-json') { $('#file-json').click(); return; }
    if (action === 'kopie-download') {
      GD.vangnet.haal(el.dataset.id).then(function (k) {
        download('goal-dashboard-kopie-' + k.datum + '.json', k.gegevens);
      }).catch(function (err) { toast(err.message, 'bad'); });
      return;
    }
    if (action === 'kopie-terug') {
      GD.vangnet.haal(el.dataset.id).then(function (k) {
        var d = new Date(k.tijd);
        var wanneer = D.formatDate(k.datum) + ' om ' + ('0' + d.getHours()).slice(-2) + ':' +
          ('0' + d.getMinutes()).slice(-2);
        if (confirm('De kopie van ' + wanneer + ' terugzetten?\n\n' + UITLEG_TERUGZETTEN)) {
          terugzetten(k.gegevens);
        }
      }).catch(function (err) { toast(err.message, 'bad'); });
      return;
    }
    if (action === 'wipe') {
      var ingelogd = !!(GD.sync && GD.sync.signedIn());
      var antwoord = prompt(
        'Dit wist alles op dit apparaat: je dagen, trainingen, gewicht en instellingen. ' +
        'De app maakt eerst zelf een kopie, die je onder Automatische kopieën terugvindt.\n\n' +
        (ingelogd
          ? 'In je Supabase-project blijft alles staan. Je wordt hier uitgelogd, anders haalt de app ' +
            'het meteen weer op. Log je later opnieuw in, dan komt alles terug.'
          : 'Er staat geen kopie in de cloud. Heb je geen back-up gedownload, dan is die automatische ' +
            'kopie het enige dat overblijft.') +
        '\n\nTyp wissen om door te gaan.');
      if (antwoord === null) return;
      if (antwoord.trim().toLowerCase() !== 'wissen') { toast('Niets gewist.'); return; }
      // Eerst de kopie. Lukt die niet, dan wordt er ook niets gewist.
      GD.vangnet.maak('voor-wissen').then(function () {
        return ingelogd ? GD.sync.signOut() : null;
      }).then(function () {
        store.reset();
        ui.anchor = D.today();
        ui.kopieen = null;
        toast('Alles van dit apparaat gewist. De kopie staat onder Automatische kopieën.');
        render();
      }, function (err) {
        toast('Niets gewist: de app kon eerst geen kopie maken' +
          (err && err.message ? ' (' + err.message + ')' : '') + '.', 'bad');
      });
      return;
    }
  }

  var UITLEG_TERUGZETTEN = 'Dagen die hier ontbreken of gewist zijn, komen terug. Dagen die hier ' +
    'nieuwer zijn, blijven zoals ze zijn. Er wordt niets overschreven, en de app maakt eerst zelf ' +
    'een kopie van hoe alles nu staat.';

  /**
   * Een back-up of kopie terugzetten. Eerst synchroniseren, zodat dit apparaat
   * weet wat er elders nieuwer is of gewist werd; anders kan een oude back-up
   * een dag winnen van een versie die alleen nog in de cloud stond.
   */
  function terugzetten(tekst) {
    var eerst = GD.sync && GD.sync.isConfigured() && GD.sync.signedIn()
      ? GD.sync.syncNow().catch(function () { return null; })
      : Promise.resolve(null);
    toast('Bezig met terugzetten…');
    return eerst.then(function () {
      // Een mislukte kopie houdt het terugzetten niet tegen: dat overschrijft
      // niets, en je hebt het misschien juist nodig omdat er iets stuk is.
      return GD.vangnet ? GD.vangnet.maak('voor-terugzetten').catch(function () { return null; }) : null;
    }).then(function () {
      var r = store.importJSON(tekst);
      ui.kopieen = null;
      toast(r.teruggezet + ' dag' + (r.teruggezet === 1 ? '' : 'en') + ' teruggezet' +
        (r.alNieuwer ? ', ' + r.alNieuwer + ' stond' + (r.alNieuwer === 1 ? '' : 'en') +
          ' hier al in een nieuwere versie' : '') + '.');
      render();
    }).catch(function (err) {
      console.error(err);
      toast(err && err.message ? err.message : 'Terugzetten mislukt.', 'bad');
    });
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var actionEl = e.target.closest('[data-action]');
      if (actionEl) { handleAction(actionEl.dataset.action, actionEl); return; }

      var tab = e.target.closest('.tab');
      if (tab) { ui.view = tab.dataset.view; render(); return; }

      var navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        if (navBtn.dataset.nav === 'today') { ui.anchor = D.today(); render(); }
        else shift(navBtn.dataset.nav === 'next' ? 1 : -1);
        return;
      }

      var dayEl = e.target.closest('[data-date]');
      if (dayEl) {
        ui.anchor = dayEl.dataset.date;
        ui.view = 'dag';
        render();
        return;
      }

      var syncBtn = e.target.closest('#btn-sync');
      if (syncBtn) {
        renderSyncButton();
        GD.sync.syncNow().then(function (r) {
          if (r) meldSync(r);
          render();
        }).catch(function (err) {
          toast(err.message, 'bad');
          render();
        });
        return;
      }

      var themeBtn = e.target.closest('#btn-theme');
      if (themeBtn) {
        zetThema(thema() === 'light' ? 'dark' : 'light');
        render();
      }
    });

    /* Meetwaarden en notitie */
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset && t.dataset.lift) {
        GD.lifts.setVeld(ui.anchor, t.dataset.oef, t.dataset.zijde || '',
          t.dataset.lift, t.value);
        // Wie oefeningen invult heeft getraind; dat hoef je niet ook nog te melden.
        var e2 = store.entry(ui.anchor);
        if (e2 && e2.oefeningen && !e2.gesport) store.setField(ui.anchor, 'gesport', 'ja');
        render();
        return;
      }
      if (t.dataset && t.dataset.gewichtPeriode) {
        // Leeggemaakt (kan op een iPhone): dan blijft de periode zoals hij was.
        if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) {
          var huidig = gewichtPeriode(gewichtKeuze());
          var nieuw = { van: huidig.van, tot: huidig.tot };
          nieuw[t.dataset.gewichtPeriode] = t.value;
          // Van na tot: dan schuift de andere datum mee in plaats van een lege periode.
          if (nieuw.van > nieuw.tot) {
            if (t.dataset.gewichtPeriode === 'van') nieuw.tot = nieuw.van; else nieuw.van = nieuw.tot;
          }
          zetGewichtKeuze(nieuw);
        }
        render();
        return;
      }
      if (t.dataset && t.dataset.schemaNaam) {
        GD.lifts.updateSchema(t.dataset.schemaNaam, { naam: t.value.trim() || 'Naamloos' });
        render();
        return;
      }
      if (t.dataset && t.dataset.oefNaam) {
        var nieuweNaam = t.value.trim();
        if (nieuweNaam) GD.lifts.updateOefening(t.dataset.oefNaam, { naam: nieuweNaam });
        render();
        return;
      }
      if (t.dataset && t.dataset.oefType) {
        GD.lifts.updateOefening(t.dataset.oefType, { type: t.value });
        render();
        return;
      }
      if (t.dataset && t.dataset.oefArm) {
        GD.lifts.updateOefening(t.dataset.oefArm, { perArm: t.checked });
        render();
        return;
      }
      if (t.dataset && t.dataset.oefRust) {
        GD.lifts.updateOefening(t.dataset.oefRust, { rust: S.num(t.value) || null });
        render();
        return;
      }
      if (t.dataset && t.dataset.rustStandaard !== undefined) {
        store.setSetting('rustStandaard', S.num(t.value) || GD.DEFAULT_SETTINGS.rustStandaard);
        render();
        return;
      }
      if (t.dataset && t.dataset.field) {
        var val = t.value;
        if (t.type === 'number') {
          var n = S.num(val);
          store.setField(ui.anchor, t.dataset.field, n);
        } else {
          store.setField(ui.anchor, t.dataset.field, val.trim() || null);
        }
        // Zelf ingetikt: de koppeling met Apple Health laat dit veld voortaan met rust.
        if (GD.voeding && (t.dataset.field === 'kcal' || t.dataset.field === 'eiwitGram')) {
          GD.voeding.handmatig(ui.anchor, t.dataset.field);
        }
        if (t.type === 'number') render();
        return;
      }
      if (t.dataset && t.dataset.setting) {
        var key = t.dataset.setting;
        if (t.type === 'checkbox') store.setSetting(key, t.checked);
        else if (t.type === 'number') {
          var getal = S.num(t.value);
          var standaard = GD.DEFAULT_SETTINGS[key];
          var leeg = getal === null;
          // Een leeg veld is geen doel van nul: een leeg caloriedoel liet elke
          // dag op 0% eindigen, een lege drempel maakte elke dag een goede dag.
          // Terug naar de standaard, en zeggen welke dat is. Velden die leeg
          // mogen zijn (je streefgewicht) hebben geen standaard en blijven leeg.
          if (getal === null && standaard !== null && standaard !== undefined) {
            getal = standaard;
            toast('Leeg gelaten, dus terug naar de standaard: ' + fmt(standaard, standaard % 1 ? 2 : 0) + '.');
          }
          if (key !== 'calorieDoel') store.setSetting(key, getal);
          else if (store.zetCalorieDoel(getal) && !leeg) {
            toast('Caloriedoel staat op ' + getal + ' kcal. Over twee weken kijk ik of het klopt.');
          }
        }
        else store.setSetting(key, t.value);
        render();
        return;
      }
    });

    document.addEventListener('input', function (e) {
      var t = e.target;
      if (t.dataset && t.dataset.weight) {
        var val = parseFloat(t.value);
        store.setWeight(t.dataset.weight, val);
        var out = t.parentNode.querySelector('.weight-val');
        if (out) out.textContent = val === 0 ? 'uit' : '×' + fmt(val, val % 1 ? 1 : 0);
      }
    });

    /* Notitie direct opslaan zonder opnieuw te tekenen */
    document.addEventListener('input', function (e) {
      if (e.target.classList && e.target.classList.contains('note')) {
        store.setField(ui.anchor, 'notitie', e.target.value.trim() || null);
      }
    });

    $('#file-json').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        var tekst = String(reader.result);
        var data = null;
        try { data = JSON.parse(tekst); } catch (err) { /* hieronder afgevangen */ }
        if (!data || !data.entries || typeof data.entries !== 'object') {
          toast('Dit bestand is geen back-up van het Goal Dashboard.', 'bad');
          return;
        }
        var n = Object.keys(data.entries).length;
        if (confirm('Back-up met ' + n + ' dag' + (n === 1 ? '' : 'en') + ' terugzetten?\n\n' +
            UITLEG_TERUGZETTEN)) {
          terugzetten(tekst);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    /* Enter in een toevoegveld doet hetzelfde als de knop ernaast. */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var t = e.target;
      if (!t.dataset) return;
      var knop = null;
      if (t.id === 'lift-nieuw' || t.id === 'schema-nieuw' || t.dataset.oefNieuw) {
        knop = t.parentNode.querySelector('[data-action]');
      }
      if (knop) {
        e.preventDefault();
        handleAction(knop.dataset.action, knop);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input, textarea, select')) return;
      if (ui.view === 'instellingen') return;
      if (e.key === 'ArrowLeft') shift(-1);
      else if (e.key === 'ArrowRight') shift(1);
      else if (e.key === 't' || e.key === 'T') { ui.anchor = D.today(); render(); }
    });
  }

  /* De dag die "vandaag" was toen we voor het laatst keken. De app bepaalde
     dat alleen bij het openen; bleef hij 's nachts open op je beginscherm, dan
     stond hij de volgende ochtend nog op gisteren, met "Vandaag" erboven, en
     ging je eerste glas water naar de verkeerde dag. */
  var gezienVandaag = D.today();

  function nieuweDag() {
    var t = D.today();
    if (t === gezienVandaag) return;
    // Stond je op de dag die toen vandaag was, dan schuif je mee. Keek je naar
    // een andere dag, dan blijf je daar: die koos je zelf.
    if (ui.anchor === gezienVandaag) ui.anchor = t;
    gezienVandaag = t;
    if (GD.vangnet) GD.vangnet.dagelijks();
    tekenStraks();
  }

  function init() {
    store.load();
    // De kopie van vandaag vóór de synchronisatie start: zo ligt vast hoe alles
    // stond voordat er iets van buitenaf binnenkwam.
    if (GD.vangnet) GD.vangnet.dagelijks();
    bind();
    volgScroll();
    store.onExtern(tekenStraks);
    document.addEventListener('focusout', function () {
      if (!uitgesteld) return;
      // Pas na het wisselen van focus weten we of je naar een ander veld ging.
      setTimeout(function () {
        if (uitgesteld && !aanHetTypen()) render();
      }, 0);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      // Blijft de app dagen openstaan op je beginscherm, dan toch elke dag een kopie.
      if (GD.vangnet) GD.vangnet.dagelijks();
      nieuweDag();
    });
    window.addEventListener('focus', nieuweDag);
    // Ook als de app over middernacht heen gewoon open op je scherm staat.
    setInterval(nieuweDag, 60000);
    if (GD.sync) {
      // Opnieuw tekenen zodra er echt iets uit de cloud is toegepast.
      GD.sync.onApplied(tekenStraks);
      GD.sync.onChange(function () {
        // De knop in de kopbalk staat op elke pagina en volgt de status.
        if (ui.view === 'instellingen') tekenStraks();
        else renderSyncButton();
      });
      GD.sync.init();
    }
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else init();

  GD.ui = ui;
})(window);
