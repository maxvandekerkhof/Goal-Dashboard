# Goal Dashboard

Een dashboard voor je sport- en voedingsdoelen, met per **dag**, **week** en **maand**
een percentage dat verkleurt van **donkerrood (0%)** naar **donkergroen (100%)**.

Geen installatie, geen account, geen server: het is één statische pagina en je data
staat in je eigen browser.

## Snel starten

**Lokaal:** open `index.html` in je browser. Klaar.

**Als één bestand:** `goal-dashboard-standalone.html` bevat het hele dashboard (stijl en
scripts inline) en werkt los van de rest van de map — handig om te bewaren of te mailen.
Opnieuw genereren na een wijziging: `python3 tools/build-standalone.py`.

**Op je telefoon (aanrader):** zet het online via GitHub Pages —
_Settings → Pages → Source: Deploy from a branch → branch `main`, map `/ (root)`_.
Daarna staat het op `https://<gebruikersnaam>.github.io/Goal-Dashboard/`, en kun je het
via "Zet op beginscherm" als app-icoon op je telefoon zetten.

## Wat je bijhoudt

| Doel | Opties | Standaardgewicht |
| --- | --- | --- |
| Gewicht | zelf invullen (kg) | eigen trendscore, zie onder |
| Creatine gepakt | Ja / Nee | ×1 |
| Ontbijt | Ja (eiwitrijk) / Ja / Nee | ×1 |
| Lunch | Ja (eiwitrijk) / Ja / Nee | ×1 |
| Avondeten | Ja (eiwitrijk) / Ja / Nee | ×1 |
| Post-workout maaltijd | Ja (eiwitrijk) / Ja / Nee | ×1 |
| Water | teller met +25 cl / +50 cl / +1 L | ×1 |
| Gesport | Ja / Nee / Rustdag / Blessure | ×2 |
| Progressive overload | volgt uit je oefeningen, zie onder | ×1,5 |
| Eiwitdoel behaald | Ja / Nee | ×2 |
| Caloriedoel behaald | Ja / Nee | ×1,5 |

Daarnaast kun je per dag je gewicht, eiwitten (g) en calorieën (kcal) invullen, plus een
korte notitie. Zodra de grammen en kilocalorieën er staan, bepaalt de app "Eiwitdoel
behaald" en "Caloriedoel behaald" zelf aan de hand van je doelen; handmatig aanklikken
heeft altijd voorrang. Die twee getallen kunnen ook automatisch binnenkomen uit
MyFitnessPal — zie [Voeding uit Apple Health](#voeding-uit-apple-health). Alle gewichten zijn aanpasbaar in **Instellingen**; op 0 telt een
doel helemaal niet mee.

## Hoe de score werkt

Je score is **behaalde punten ÷ haalbare punten**, uitgedrukt in procenten.

- _Ja (eiwitrijk)_ = 100% van de punten, _Ja_ = 60%, _Nee_ = 0%.
- Bij progressive overload telt _Deels_ voor de helft. Die waarde bepaalt de app zelf uit je
  ingevulde oefeningen; zie [Oefeningen en progressive overload](#oefeningen-en-progressive-overload).
- **Rustdag** haalt "gesport" uit de berekening — een rustdag verpest je score dus niet.
- **Blessure** werkt precies zo: met een blessure kun je niet sporten, dus dat telt niet als
  misser. Progressive overload en de post-workout maaltijd vallen ook weg, je reeks goede
  dagen loopt gewoon door, en **Neem gisteren over** neemt hem mee, handig als je een paar
  dagen uit de roulatie bent. In het week- en maandoverzicht staan blessuredagen apart naast
  je rustdagen, en de maandafsluiting zegt erbij hoeveel dagen je door een blessure niet kon
  trainen. Ben je terug, dan oordelen je eerste sessies mild; zie
  [Na een blessure](#na-een-blessure).
- **Progressive overload** en de **post-workout maaltijd** tellen alleen mee op dagen dat
  je écht getraind hebt.
- Zolang **vandaag** loopt zie je een **tussenstand**: de punten die je al binnen hebt,
  gedeeld door alle punten die vandaag te halen waren. De vage ring eromheen is waar je nog
  op uit kunt komen, en de chip *"… % raak tot nu toe"* zegt hoe goed je de ingevulde doelen
  deed. De ring staat dan in één kleur — rood-naar-groen is een oordeel, en een halve dag
  verdient dat nog niet. Bij **afgelopen dagen** telt niet-ingevuld als niet gedaan en komt
  het oordeel (*Prima*, *Uitstekend*, …) terug.
- Lege dagen in het verleden tellen als 0% (uit te zetten in Instellingen). Dagen van
  vóór je allereerste invoer tellen nooit mee — toen gebruikte je het dashboard nog niet.
- **Gewicht** telt niet mee in je dagscore — het is een uitkomst, geen gedrag dat je op
  één dag kunt halen. Het krijgt een eigen percentage, zie hieronder.

## Oefeningen en progressive overload

Op de dagweergave kies je één **trainingsschema** (Push, Pull, …) en vul je per oefening je
**beste set** in: gewicht en reps. Klein eronder staat waar je begon en wat je vorige keer
deed, zodat je meteen weet wat je moet verslaan.

```
Incline bench press
  [40] kg × [10] reps                          ↑ vooruit
  Start 40 kg × 6  ·  Vorige 40 kg × 8  12 aug
```

De "vorige keer" is de laatste sessie waarin díe oefening voorkomt — niet gisteren. Train je
maandag push en woensdag pull, dan vergelijkt hij je bankdrukken gewoon met vorige maandag.

**Wanneer telt het als vooruit?** Als gewicht én reps gelijk of hoger zijn en er minstens
één omhoog gaat. Gaat de één omhoog en de ander omlaag (40 kg × 10 → 45 kg × 6), dan beslist
**gewicht × reps**.

Daaruit volgt automatisch het doel *Progressive overload*:

- **Ja** zodra **meer dan de helft** van je vergeleken oefeningen vooruitging. Vier van de
  zes vooruit is dus een volle score, ook als de andere twee tegenzaten. Op álles vooruitgaan,
  elke sessie, kan na de eerste maanden nu eenmaal niet.
- **Deels** bij de helft of minder: dan telt het naar rato. Vooruit telt vol, gelijk blijven
  voor 0,4, terug voor niets, en het geheel wordt afgezet tegen 0,8. Drie van de zes vooruit
  en de rest gelijk is zo 88%; één van de vier vooruit en de rest terug 31%.
- **Nee** als er niets vooruitging en niets gelijk bleef.

De knoppen bij dat doel staan daarom op slot zodra je oefeningen hebt ingevuld. Een oefening
per arm telt hierin als twee: rechts en links. Een oefening die je voor het eerst doet
valt nergens mee te vergelijken en telt die dag niet mee — je startpunt kan geen misser zijn.
Na een blessure oordeelt de app een paar sessies milder; zie [Na een blessure](#na-een-blessure).

Twee soorten oefeningen, in te stellen per oefening:

- **Alleen reps** voor pull-ups, leg raises en alles zonder extra gewicht.
- **Per arm** voor lateral raises en tricep overhead: rechts en links krijgen elk hun eigen
  invulvelden, eigen historie en eigen oordeel. Blijft links achter, dan zie je dat.

### Grafiek per oefening

Naast elke oefening staat een **📈**-knop. Die klapt het hele verloop van díe oefening uit:
elke ingevulde sessie als punt, je beste sessie met een ring eromheen, en eronder in het
kort hoeveel sessies je hebt, hoeveel procent je sinds je startpunt bent opgeschoven en wat
je record is.

De lijn volgt je **geschatte 1RM** — `gewicht × (1 + reps ÷ 30)` — zodat 40 kg × 10 boven
40 kg × 8 uitkomt en je niet twee lijnen naast elkaar hoeft te lezen. Bij oefeningen zonder
gewicht (pull-ups, leg raises) volgt de lijn gewoon je herhalingen. Houd je een oefening per
arm bij, dan krijgen rechts en links elk hun eigen lijn.

In **Instellingen → Trainingsschema's** beheer je je schema's: oefeningen toevoegen, van
volgorde wisselen, uit een schema halen (je ingevulde sessies blijven staan) en met **↺**
opnieuw beginnen met tellen, bijvoorbeeld na een deload. Staat er nog niets, dan zet één knop
**Push** en **Pull** voor je klaar.

### Na een blessure

Kom je terug na een of meer dagen **Blessure**, dan begin je lichter dan je was, en dat
hoort ook zo. De app noemt dat geen terugval. Je **eerste sessies van elke oefening** na je laatste
blessuredag zijn herstelsessies. Hoeveel dat er zijn, hangt af van hoe lang je niet trainde,
gerekend van je laatste training vóór de blessure tot je eerste erna: **één per week**, minstens
drie en hoogstens zes. Na een week eruit zijn het er dus drie, na vier weken vier en na zes
weken of meer zes.

- Gaat zo'n sessie **vooruit**, dan telt dat gewoon mee.

- Zo niet, dan staat er **herstel** bij de oefening, met welke sessie het is, en telt hij
  niet mee voor *Progressive overload*. Zijn al je oefeningen die dag herstelsessies, dan
  valt het doel weg, net als op een rustdag.
- Een **plateau** telt pas vanaf daarna. Wat er vóór je blessure stilstond, laat de app los
  zodra je een blessuredag invult.

Dit geldt alleen voor oefeningen die je vóór de blessure al deed. Je hoeft er niets voor in
te stellen en ook niet met **↺** opnieuw te beginnen: zet je de blessuredagen terug op iets
anders, dan oordeelt de app weer zoals altijd.

**Een hele periode in één keer.** Was je weken geblesseerd, dan hoef je niet elke dag apart op
Blessure te zetten. Zet één dag op Blessure; onder **Oefeningen** biedt de app dan aan om alle
dagen sinds je laatste training mee te nemen, met een begin- en einddatum die je nog kunt
aanpassen. Dagen waarop je trainde blijven staan, en de app maakt eerst een kopie, die je
terugvindt onder **Automatische kopieën**.

Vul je niets in en begin je gewoon weer met trainen, na twee weken of langer zonder training
en zonder één blessuredag, dan vraagt de app het zelf: *was je geblesseerd?* Met **Op Blessure
zetten** wordt die pauze een blessure en beginnen je oefeningen mild. Met **Nee, gewoon een
pauze** vraagt hij het voor die pauze niet meer.

### Rusttimer

Op de dagpagina van **vandaag** staat bij elke oefening een klokje met zijn rusttijd. Tik
erop na je set, dan telt onderin een balk af, met de oefening erbij:

```
⏱ RUST · INCLINE BENCH PRESS
2:12                                   [−15] [+15] [✕]
▬▬▬▬▬▬▬▬▬▬▬▬────────────────────────────────────────────
```

Met **−15** en **+15** schuif je deze ene rust een kwart minuut op; **✕** stopt hem. Is de
tijd om, dan wordt de balk groen met *Volgende set!* en klinken er drie korte piepjes. Met
**Nog een keer** start dezelfde rust opnieuw. Naast de oefening telt hij bij hoe lang je rust
al voorbij is (*+0:45*), zodat je ook na een blik op een andere pagina nog ziet waar je bent.
Na vijf minuten verdwijnt de balk vanzelf.

De rusttijd stel je in bij **Instellingen → Trainingsschema's**: bovenaan een **standaard
rusttijd** (begint op 2:00) en bij elke oefening een eigen tijd, van 0:30 tot 5:00, of
*Rust: standaard*. Zo rust je drie minuten na bankdrukken en anderhalve na curls. Het
piepje zet je daar ook uit.

Goed om te weten:

- De timer telt vanaf een eindtijd, dus hij klopt nog steeds als je even een ander scherm
  opent, de app herlaadt of je telefoon wegstopt.
- De balk blijft staan als je scrolt of naar Week, Maand of Instellingen gaat. Hij heeft een
  eigen laag, zodat een iPhone hem niet onder kaarten tekent die net bewegen.
- **Het seintje komt alleen in de app zelf.** Een iPhone laat een website niet trillen, en
  zodra je scherm op slot gaat ligt de app stil: een melding op je vergrendelscherm kan dus
  niet. Daarom houdt de app je scherm aan zolang de timer loopt. Staat je iPhone op stil,
  dan hoor je het piepje ook niet; de balk wordt wel groen. (Op een Android-telefoon trilt
  hij wel.)
- De timer hoort bij dit apparaat. Hij synchroniseert niet en zit niet in je back-up. De
  rusttijden zelf wel, want die horen bij je oefeningen.

## Waterteller

Op de dagweergave staat een aparte kaart met drie knoppen: **+25 cl**, **+50 cl** en
**+1 L**. Elke tik telt op bij je totaal van die dag, met een balk die verkleurt naar je
doel toe (standaard 3 liter, aan te passen in Instellingen). Vertikt: met **−25 cl** en
**−50 cl** corrigeer je een misklik, in het kleine veld typ je desnoods het exacte aantal
milliliters, en **Wissen** zet de dag terug op nul.

Water scoort naar rato: 2,25 van de 3 liter is 75%. Eén bijzonderheid: **zolang de dag
loopt telt de teller pas mee zodra je je doel haalt.** Anders zou je dagscore om negen uur
's ochtends kelderen door een doel waar je de hele dag nog aan werkt. Bij afgelopen dagen
telt gewoon het deel dat je haalde, dus je week- en maandcijfers blijven eerlijk.

*Neem gisteren over* kopieert je waterstand bewust niet — een teller begint elke dag op nul.

## Gewichtstrend

In de week- en maandweergave staat een aparte kaart die je **weekgemiddelde vergelijkt met
dat van de week ervoor** (in de maandweergave: maand tegen maand), met dezelfde kleurschaal
van donkerrood naar donkergroen.

Stel in **Instellingen → Gewichtsdoel** in wat je wilt:

| Richting | 100% (donkergroen) bij | 0% (donkerrood) bij |
| --- | --- | --- |
| Aankomen | toename ≥ je tempo | gelijk gebleven of gezakt |
| Afvallen | afname ≥ je tempo | gelijk gebleven of gestegen |
| Op gewicht blijven | verschil van 0 | verschil groter dan je marge |
| Niet bijhouden | kaart wordt verborgen | — |

Het **tempo** is hoeveel kg per week je wilt opschuiven; daartussenin loopt de score
evenredig (de helft van je tempo = 50%). Voor een rustige bulk is 0,25 tot 0,5 kg per week
gebruikelijk — kom je ruim sneller aan, dan blijft de score 100% maar krijg je een
opmerking dat dat meestal extra vetaanzet betekent.

Weeg bij voorkeur elke dag: het gemiddelde vangt dagschommelingen op die per losse meting
zomaar een kilo kunnen schelen. Bij minder dan drie metingen in een periode waarschuwt de
kaart dat de vergelijking gevoelig is voor toeval.

Week- en maandpercentages tellen punten over alle dagen bij elkaar op. Een week met veel
rustdagen wordt dus niet afgestraft, omdat op zo'n dag ook minder punten haalbaar waren.

### Eén regel op de dagkaart

Onder je meetwaarden staat de korte versie van hetzelfde verhaal, met de getallen
eronder waar hij op steunt:

```
⚖️ +0,44 kg per week over 21 dagen — sneller dan je tempo van +0,25 per week.
   Zo komt er vooral vet bij.
   Trendlijn: +0,44 kg per week, uit 20 wegingen in 21 dagen.
   Deze 7 dagen 73,37 kg tegen 73,39 kg de 7 ervóór, uit 6 en 7 wegingen.
```

Het oordeel komt van een **lijn door al je wegingen van de laatste drie weken**, waarbij
recente dagen zwaarder wegen — dezelfde lijn die [Verbruik](#eten-tegenover-gewicht)
gebruikt. Nooit je laatste weging, want één ochtend kan er door vocht of darminhoud
makkelijk een kilo naast zitten. Een halve tot anderhalve keer je tempo telt als *op
schema*; daaronder is het *trager dan je tempo*, daarboven *sneller*.

Waarom een lijn en niet week-tegen-week: bouw je gestaag op, dan valt er altijd wel een
week vlak uit omdat de wéék ervóór al hoog lag. Daar stond dan *je komt niet aan* terwijl
er een kilo per drie weken bij kwam. Een lijn door twintig punten heeft dat probleem niet,
en hoeft ook niet nog een week bevestigd te worden — die bevestiging ís hij al.

De weekvergelijking staat er nog wel, als tweede regel: het **gemiddelde van de laatste
zeven dagen tegen dat van de zeven dagen daarvóór**, met hoeveel keer je in allebei op de
weegschaal stond. Zo kun je zelf nalopen waar het oordeel vandaan komt, en zie je meteen
waarom een vlakke week binnen een stijgende lijn geen slecht nieuws is.

**Heb je nog te weinig gewogen** voor een trendlijn (minder dan tien keer in die drie
weken), dan draagt die weekvergelijking het oordeel, en dan geldt de oude terughoudendheid:
een afwijking wordt pas als waarschuwing gebracht als dezelfde vergelijking een week eerder
hetzelfde zei (dag −13 t/m −7 tegen −20 t/m −14). Anders blijft de regel grijs staan als
kale constatering, met waarom erbij. Op schema is meteen groen.

### Hoeveel calorieën dat scheelt

Wijkt die trendlijn van je tempo af, dan volgt daar meteen uit hoeveel je per dag naast je
tempo eet:

```
🔥 Eet ongeveer 200 kcal per dag minder om op +0,25 kg per week uit te komen.
   Je doel staat op 2800 kcal.
```

De rekensom is de vuistregel dat één kilo lichaamsgewicht ongeveer **7700 kcal** is: ga je
0,19 kg per week harder omhoog dan de bedoeling, dan is dat 0,19 × 7700 ÷ 7 ≈ 200 kcal per
dag. Daar zijn geen caloriegegevens voor nodig — het verschil met je tempo is genoeg. Het
advies is afgerond op 10 kcal en gaat nooit verder dan 300 kcal per dag; wie groot springt,
springt terug.

Staan er genoeg dagen met calorieën voor een echte verbruikschatting, dan noemt de regel
ook meteen het **caloriedoel** dat daarbij hoort, met een knop om het over te nemen. Dat
getal komt van [Verbruik](#eten-tegenover-gewicht), zodat de dagkaart en de weekafsluiting
niet twee verschillende dingen kunnen beweren.

Staat je doel al op wat je verbruik aangeeft, dan zit het verschil in wat je at en niet in
het doel. Dan zegt de regel dat je doel al klopt en hoeveel je gemiddeld at, en komt er
geen knop die je doel op hetzelfde getal zet.

### Na een nieuw caloriedoel

Je gewicht reageert pas na een week of twee op ander eten: eerst schuift er wat vocht en
darminhoud, pas daarna de trend. Zonder rekening daarmee bleef de regel na een aanpassing
nog twee à drie weken zeggen dat je minder moest eten, terwijl je dat al deed. Wie dat
opvolgt, remt twee keer af.

Daarom onthoudt de app wanneer je je caloriedoel verzet — met de knop of bij Instellingen —
en van welk getal naar welk. Een stap van minder dan 50 kcal telt niet, en twee keer op één
dag telt als één aanpassing. Daarna:

- **De eerste twee weken** geen nieuw getal en geen knop. In plaats daarvan staat er wanneer
  je het doel verzette, of je het nieuwe doel sindsdien haalt, en vanaf een week (en vijf
  wegingen) **hoe snel je gewicht sinds de aanpassing loopt**. De trendlijn over drie weken
  blijft erboven staan, maar niet meer als waarschuwing: daar heb je al wat aan gedaan.
- **Daarna** rekenen de trendlijn en Verbruik alleen met de dagen sinds de aanpassing, tot
  dat weer drie weken zijn. De weken daarvoor horen bij je oude doel en zouden het nieuwe
  advies de verkeerde kant op trekken. Er staat dan bij dat de lijn begint op de dag van je
  nieuwe doel.

```
🔥 Op 29 sep zette je je caloriedoel van 2530 op 2350 kcal. Sindsdien at je gemiddeld
   2350 kcal per dag, dus je nieuwe doel lukt. Je gewicht sinds de aanpassing: +0,25 kg
   per week, uit 8 wegingen in 8 dagen. … pas op 13 okt kijk ik opnieuw of je doel klopt.
```

De weekafsluiting volgt dezelfde regel, met dezelfde tekst. Kijk je terug naar een week van
vóór je aanpassing, dan krijg je gewoon het advies van toen.

Verbruik telt de calorieën van **vandaag** pas mee als de dag voorbij is. Midden op de dag
staan er alleen je ontbijt en lunch, en juist vandaag weegt het zwaarst: zo'n halve dag
haalde de schatting ruim 150 kcal omlaag. Je gewicht van vanochtend telt wel gewoon mee.

## Weekafsluiting

Bovenaan de **weekweergave** staat een rapport van je werkweek, en op **zaterdag de hele dag
en zondag tot 12:00** verschijnt datzelfde rapport ook bovenaan je dagpagina. Daar kun je het
wegklikken met *Verbergen tot volgende week*; in het weekoverzicht blijft het gewoon staan.

De afsluiting gaat over **maandag tot en met vrijdag**. Het weekend blijft er bewust buiten:
dat is de vrije ruimte, en die hoort niet in een rapportcijfer. Hij verschijnt pas op
zaterdag en niet op vrijdagavond, omdat de voeding van vrijdag 's avonds laat uit Apple
Health binnenkomt — op vrijdagavond zou het rapport over een onvolledige week gaan.

Je krijgt vier cijfers (weekscore, goede dagen, keer getraind, en op hoeveel dagen je je
calorieën écht hebt ingevuld) en daaronder een paar blokken met een oordeel: eten tegenover
gewicht, je gewichtstrend, je eiwitten, en je sterkste en zwakste doel van die week.

### Eten tegenover gewicht

Dit is het blok waar het om draait. Losse cijfers zeggen weinig — 2300 kcal is pas een
probleem als je ook niet aankomt, en +0,8 kg pas als je dat niet wilde. De app legt ze naast
elkaar en trekt er één conclusie uit:

| Wat de weegschaal doet | Wat je at | Wat je te horen krijgt |
| --- | --- | --- |
| Op tempo | maakt niet uit | Niets veranderen. Haalde je je caloriedoel daarbij níet, dan is dat doel te streng afgesteld en krijg je een passender getal. |
| Te weinig aangekomen | onder je doel | Er ging simpelweg te weinig in: haal eerst je eigen doel, en hoeveel kcal per dag dat scheelt. |
| Te weinig aangekomen | doel gehaald | Dan is je doel zelf te laag voor je verbruik — met een voorstel voor een nieuw doel. |
| Te snel aangekomen | boven je doel | Dat is vooral vetaanzet; terug naar je doel is genoeg. |
| Te snel aangekomen | rond je doel | Je doel staat te hoog — met een voorstel voor een nieuw doel. |

Bij **afvallen** en **op gewicht blijven** werkt hetzelfde blok, met de richting omgedraaid.

**Wat de weegschaal doet** komt van dezelfde plek als de regel op de dagkaart: de lijn door
je wegingen van de afgelopen drie weken, zodra je daarin minstens tien keer woog. Hij rekent
op dezelfde peildatum — de zondag van die week, of vandaag als die nog niet voorbij is — dus
op zaterdag staan de dagkaart en de afsluiting onder elkaar met hetzelfde oordeel en
hetzelfde getal. De gemiddelden van deze en vorige werkweek staan er als informatie bij.
Ook de kaart *Gewichtstrend* in het weekoverzicht gebruikt die lijn.

Met minder wegingen valt de afsluiting terug op week tegen week, en dan komen de conclusies
er pas als de weegschaal **twee weken op rij** hetzelfde zegt. Daarvoor wordt je werkweek niet
alleen met de vorige vergeleken, maar die vorige ook nog met de week dáárvoor. Zeggen ze iets
verschillends, dan krijg je *Eén week — nog even aankijken*: wat je at, wat de weegschaal
deed, en welk advies eruit zou komen als het volgende week weer zo is. Je caloriedoel blijft
dan staan. Anders verzet je het op een halve kilo vocht en zet je het een week later weer
terug.

Het bijstelladvies rekent met de vuistregel dat één kilo lichaamsgewicht ongeveer **7700
kcal** is: goed genoeg om te zien of je moet bijsturen, te grof om op de kilo nauwkeurig te
rekenen. Het is afgerond op 10 kcal en gaat nooit verder dan 300 kcal per dag, net als op de
dagkaart. Staan er genoeg dagen met calorieën voor een verbruikschatting, dan komt het
voorgestelde doel daarvandaan, en is het hetzelfde getal als op de dagkaart.

Twee dingen kan de app niet: **met minder dan drie ingevulde caloriedagen** zegt hij dat, in
plaats van een advies te verzinnen op basis van gokwerk. En zonder gewicht in deze én de
vorige week is er niets te vergelijken; dan vraagt hij je een paar ochtenden te wegen.

## Maandafsluiting

Bovenaan de **maandweergave** staat een afsluiting van die maand, en de **eerste drie dagen
van een nieuwe maand** staat die van de vorige maand ook bovenaan je dagpagina. Daar kun je
hem wegklikken met *Verbergen tot volgende maand*, of met *Hele maand bekijken* naar het
maandoverzicht springen. Met de pijltjes bovenin blader je terug naar oudere maanden.

Bovenin vier cijfers — maandscore, keer getraind, gemiddeld gegeten en hoeveel je gewicht
veranderde — met eronder het verschil met de maand ervoor (*↑ 9 vs aug*). Trainingen staan
daar per week, zodat een maand van 28 dagen eerlijk naast een van 31 staat. Daaronder:

- **Gewicht**: hoe vaak je woog, je gemiddelde in de eerste en laatste week van de maand, en
  de lijn door al je wegingen in kilo per week naast je tempo.
- **Eten en caloriedoel**: wat je gemiddeld at en op hoeveel dagen je je doel haalde. Zette
  je je caloriedoel deze maand of vorige maand om, dan staat erbij wat je at en wat je
  gewicht deed in de vier weken **vóór** die aanpassing en **sindsdien**. Zo zie je wat
  minder of meer eten echt met je weekgewicht deed. De lijn sinds de aanpassing komt er pas
  na een week en vijf wegingen.
- **Wat je aanpaste**: elk doel dat je die maand veranderde, met datum en van-naar.
- **Training**: hoe vaak, je nieuwe records (de drie grootste stappen bij naam) en hoeveel
  oefeningen sterker staan dan aan het begin van de maand, op je geschatte 1RM.
- **Doelen**: goede dagen, je sterkste en zwakste doel, eiwit en water.

Lopende maand? Dan gaan de cijfers tot en met vandaag en je eten tot en met gisteren.

### Je doelen hebben een geschiedenis

Vanaf nu onthoudt de app wanneer je je caloriedoel, eiwitdoel, waterdoel, streefgewicht,
gewichtsdoel of tempo aanpast. Twee keer op één dag telt als één aanpassing; zet je het
dezelfde dag terug, dan is er niets aangepast. Wat je vóór deze versie aanpaste kent de app
niet, behalve je laatste aanpassing van het caloriedoel.

Daardoor telt een dag ook op het caloriedoel dat **die dag** gold, net als het eiwitdoel al
deed. Zet je je doel van 2530 op 2360, dan worden je dagen op 2530 van vorige maand niet
alsnog rood.

### Een aanpassing achteraf invullen

Verzette je je caloriedoel zonder dat de app het weet, bijvoorbeeld vóór hij dat bijhield?
Dan rekent het advies met weken waarin je nog op je oude doel at, en kent het geen rust na
de aanpassing. Vul hem daarom alsnog in bij **Instellingen → Voedingsdoelen → Aanpassingen
van je caloriedoel**: de datum, van welk doel en naar welk doel (*Naar* staat al op je
huidige doel).

```
Datum  23-09-2026     Van  2800 kcal     Naar  2530 kcal     [Aanpassing toevoegen]
```

Vanaf dan telt hij als elke andere aanpassing:

- Het advies en Verbruik rekenen vanaf die dag. Ligt hij nog geen twee weken terug, dan wacht
  het advies tot die twee weken om zijn.
- De dagen ervóór worden weer gemeten aan het doel dat toen gold.
- De maandafsluiting en het gewichtscherm noemen hem bij wat je aanpaste.

Het kan alleen voor dagen vóór vandaag, want vandaag pas je gewoon je doel aan. Je huidige
doel verandert er niet door. In de lijst staan al je aanpassingen, nieuwste eerst. Wat je
achteraf invulde kun je weer weghalen; wat de app zelf onthield niet, want dat is echt zo
gebeurd.

## Gewicht over een periode

Het tabblad **Gewicht** laat je gewicht zien over een periode die je zelf kiest. Vul bij
*Van* en *Tot en met* twee datums in, of kies een snelkeuze: *4 weken*, *3 maanden*,
*6 maanden*, *1 jaar*, *Alles* (vanaf je eerste weging) of *Sinds caloriedoel* (vanaf je
laatste aanpassing). Een snelkeuze schuift elke dag mee; zelf gekozen datums blijven staan.
Wat je koos onthoudt dit apparaat, los van je gegevens — het synchroniseert niet en zit niet
in je back-up. In het week- en maandoverzicht brengt *Zelf een periode kiezen* onder de
gewichtsgrafiek je hier ook.

Bovenin vier cijfers: **begin**, **eind**, het **verschil** en de lijn door al je wegingen
in **kilo per week**, naast je tempo. Begin en eind zijn het gemiddelde van je eerste en
laatste week aan wegingen zodra die minstens twee weken uit elkaar liggen; korter dan dat
zijn het je eerste en laatste weging zelf. Een lijn komt er vanaf een week en vijf wegingen.

In de grafiek is die lijn gestippeld, en een verticale streep markeert elke dag waarop je
je caloriedoel aanpaste. Daaronder je laagste en hoogste weging, hoe vaak je woog en wat je
gemiddeld at, en onder de grafiek elk doel dat je in die periode veranderde.

## Mijlpalen

Drie soorten, die de app uit je eigen gegevens haalt:

| Soort | Wanneer |
| --- | --- |
| **Kracht** | Voor het eerst een rond gewicht op een oefening: per 5 kg tot 50 kg, daarboven per 10 kg. Bij oefeningen zonder gewicht een rond aantal herhalingen (5, 10, 15, 20, 25, 30, 40, 50). En je geschatte 1RM 10, 25, 50 of 100% boven je startpunt. |
| **Lichaamsgewicht** | Elke hele kilo erbij sinds je begon (bij afvallen eraf), en je streefgewicht. |
| **Reeksen** | 7, 14, 30, 50, 100, 200 en 365 dagen op rij: goede dagen, creatine en je waterdoel. |

Een paar regels, zodat een mijlpaal ook echt iets zegt:

- **Je startpunt telt niet.** Begon je op 40 kg, dan zijn 5 t/m 40 kg geen mijlpaal; 45 kg
  wel.
- **Per arm telt de zwakste kant.** Een mijlpaal met één arm is er nog geen.
- **Lichaamsgewicht gaat op je weekgemiddelde**, met minstens drie wegingen in die week, en
  begint bij het gemiddelde van je eerste week. Eén zware ochtend is geen kilo erbij.
- **Elke mijlpaal telt één keer**, op de eerste dag dat je hem haalde. Haal je na een
  onderbreking opnieuw zeven dagen op rij, dan is dat geen nieuwe mijlpaal; de volgende is
  veertien.

Waar je ze ziet:

- **Op de dag zelf** staat bovenaan een gouden kaart. Haal je hem terwijl je invult,
  bijvoorbeeld met een set bij je oefeningen, dan meldt de app het meteen onderin.
- **In het maandscherm** staat een kaart **Mijlpalen**: wat je die maand haalde (nieuwste
  eerst), in de lopende maand ook wat er **bijna** is, met hoe ver je bent, en ingeklapt
  **alle mijlpalen** die je ooit haalde.
- **In de maandafsluiting** staan ze op één regel.

Mijlpalen worden nergens opgeslagen: de app rekent ze steeds opnieuw uit je dagen uit. Daarom
tellen ook je trainingen van vóór deze versie mee, en verdwijnt een mijlpaal vanzelf als je
een verkeerd ingetikte set verbetert.

## Synchroniseren tussen telefoon en laptop

Standaard staat je data alleen in de browser waarin je hem invult. Wil je op allebei je
apparaten kunnen invullen, koppel het dashboard dan aan een gratis **Supabase**-project.
Je logt in met een e-mailadres en een zelfgekozen wachtwoord.

### Eenmalig klaarzetten

1. Maak een gratis account op [supabase.com](https://supabase.com) en daarna een nieuw
   project. Regio **Frankfurt** ligt het dichtstbij.
2. Open in het project de **SQL Editor**, plak het blok hieronder en klik op **Run**.
   Verwacht *"Success. No rows returned"*.
3. Kopieer de **project-URL** (te vinden onder *Settings → Data API*, of achter de knop
   *Connect*) en de **publishable key** (*Settings → API Keys*; in oudere projecten heet
   die *anon public*) naar *Instellingen → Synchroniseren* in het dashboard, en klik op
   *Verbinding opslaan*. Nooit de *secret*- of *service_role*-sleutel gebruiken.
4. Ga naar **Authentication → Sign In / Providers → Email** en zet **Confirm email uit**.
   Anders wacht Supabase op een bevestigingsmail voordat je kunt inloggen.
5. Maak in het dashboard één keer een account aan met je e-mailadres en een zelfgekozen
   wachtwoord. Zet daarna in datzelfde Supabase-scherm *Allow new users to sign up* uit,
   dan kan niemand anders zich nog bij jouw project aanmelden.

Op je tweede apparaat herhaal je alleen stap 3 en log je in met datzelfde adres en
wachtwoord.

**Waarom een wachtwoord en geen code per e-mail?** De app kan ook met een eenmalige code
overweg, maar die zit alleen in de mail als je de sjabloon *Magic link or OTP* aanpast met
`{{ .Token }}` — en dat kan Supabase alleen als je een eigen mailserver (SMTP) hebt
ingesteld. De magic link zelf werkt wel, maar opent op een telefoon vaak een ander venster
dan de app op je beginscherm, waardoor je daar alsnog niet ingelogd bent. Een wachtwoord
omzeilt dat allebei. De code-route zit nog wel in de app, onder *Liever een code per
e-mail?*, voor als je later SMTP instelt.

```sql
create table if not exists public.dagen (
  user_id uuid not null references auth.users on delete cascade,
  datum date not null,
  data jsonb,
  verwijderd boolean not null default false,
  bijgewerkt timestamptz not null default now(),
  primary key (user_id, datum)
);

create table if not exists public.instellingen (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  bijgewerkt timestamptz not null default now()
);

alter table public.dagen enable row level security;
alter table public.instellingen enable row level security;

create policy "eigen dagen" on public.dagen
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "eigen instellingen" on public.instellingen
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.dagen to authenticated;
grant select, insert, update, delete on public.instellingen to authenticated;
```

Die laatste twee regels zijn er vanaf **30 oktober 2026** nodig: Supabase geeft een nieuwe
tabel in `public` dan niet meer automatisch door aan de Data API. Zonder die regels bestaat
de tabel wel, maar krijgt de app *permission denied*. Tabellen die je vóór die datum al had
aangemaakt houden hun toegang; de regels erbij zetten kan geen kwaad. Alleen `authenticated`
staat er, niet `anon`: uitgelogd hoort er niets te lezen zijn.

### Hoe het werkt

- Je browser blijft de plek waar de app mee werkt, dus **invullen zonder bereik werkt
  gewoon**. Zodra je weer online bent loopt het vanzelf gelijk.
- Er wordt gesynchroniseerd bij het openen van de app, een paar seconden na een wijziging,
  bij terugkeren naar het tabblad, en met de knop *Nu synchroniseren*.
- **Per dag wint de laatste wijziging.** Vul je 's ochtends op je telefoon je water in en
  's avonds op je laptop je gewicht, dan blijft allebei staan, omdat je laptop die dag
  eerst ophaalt en daarna aanvult.
- Pas je dezelfde dag op beide apparaten aan **zonder er tussendoor te synchroniseren**,
  dan overschrijft de laatste de hele dag — ook de velden die het andere apparaat had
  ingevuld. Dat is de prijs van deze eenvoudige regel.
- Wissen synchroniseert mee: een dag die je hier weghaalt, verdwijnt ook op je andere
  apparaat.
- Verander je iets terwijl er nog een synchronisatie loopt, dan volgt er direct daarna nog
  een, zodat die wijziging niet blijft liggen.
- Per datum gaat er hooguit één rij naar Supabase. Staat een dag er ooit tegelijk als dag
  en als gewist, dan gaat de nieuwste mee in plaats van dat de hele synchronisatie
  weigert.

### Goed om te weten

- De **anon key is bedoeld om openbaar te zijn**; je gegevens zijn beschermd doordat het
  SQL-blok row level security aanzet, zodat alleen jouw ingelogde account bij jouw rijen
  kan. Sla hem gerust op in je browser.
- Gratis Supabase-projecten **pauzeren na ongeveer een week zonder gebruik**. Bij dagelijks
  gebruik merk je dat niet, maar na een lange vakantie moet je het project in het
  Supabase-dashboard weer starten. Je lokale data blijft in de tussentijd gewoon werken.
- Welke wijziging "de laatste" is, wordt bepaald door de **klok van je apparaten**. Staat er
  ergens een klok flink verkeerd, dan kan een oudere wijziging winnen.
- **De cloud is een tweede kopie, geen back-up.** Wat hier per ongeluk verdwijnt,
  verdwijnt daar ook. Download dus af en toe een back-up (zie *Je data* hieronder).

### Veiligheid

- **Alleen de publishable/anon key hoort in de app.** De *secret*- of *service_role*-sleutel
  negeert row level security volledig: wie hem heeft, leest en wist alles in het project.
  Die hoort nergens in een browser, in deze repo, of in een gesprek. Is er ooit een
  weggelekt, trek hem dan in onder *Settings → API Keys* en reset het databasewachtwoord
  onder *Settings → Database*.
- **Zet *Allow new users to sign up* uit** zodra je eigen account bestaat (stap 5). Omdat
  *Confirm email* uit staat, is aanmelden anders vrij: bij jouw gegevens komt niemand — dat
  blokkeert row level security — maar een vreemde kan je gratis project wel vol laten lopen.
- **Kies een lang, uniek wachtwoord.** Supabase eist er maar zes tekens, en dit wachtwoord
  is het enige slot op je gewichts- en voedingsgegevens.
- De app **laadt niets van buiten** — geen CDN, geen fonts, geen statistieken — en praat
  alleen met jouw eigen Supabase-project. Dat staat vastgelegd in de
  `Content-Security-Policy` in `index.html`. Draai je Supabase op een eigen domein in plaats
  van `*.supabase.co`, vul dat adres dan aan bij `connect-src`.
- **Uitloggen trekt de sessie ook bij Supabase in**, dus een token dat ooit van je apparaat
  is gehaald werkt daarna niet meer. Je andere apparaat blijft wel ingelogd.
- Publiceer je via GitHub Pages, dan **delen al je Pages-projecten één adres**
  (`gebruikersnaam.github.io`). Alles wat daar staat kan bij de opgeslagen gegevens van deze
  app. Zet er dus geen code van anderen naast, of geef het dashboard een eigen (sub)domein.

## Voeding uit Apple Health

Je calorieën en eiwitten kunnen ook vanzelf binnenkomen, zodat je ze niet meer overtypt.
De keten is:

```
MyFitnessPal  ──▶  Apple Health  ──▶  Shortcut  ──▶  Supabase  ──▶  dit dashboard
  (of Lifesum)       (op je iPhone)    (23:30)      (tabel voeding)
```

Een webpagina kan niet bij Apple Health — HealthKit is een native iOS-framework. Maar de
Shortcuts-app kan dat wél, en die kan ook een webverzoek doen. Daarmee heb je geen eigen
iOS-app, geen Xcode en geen developer-account nodig.

**Waarom een aparte tabel?** Bij het synchroniseren wordt een dagrij in zijn geheel
vervangen — dat is hoe "de laatste wijziging wint" werkt. Zou de koppeling rechtstreeks in
`dagen` schrijven, dan wist een rij met alleen calorieën je water, je vinkjes en je
oefeningen van die dag. De tabel `voeding` staat daarom los, wordt alleen door de Shortcut
gevuld en alleen door het dashboard gelezen.

Zet de koppeling aan onder **Instellingen → Voeding uit Apple Health**. Daar staat ook het
SQL-blok voor de tabel en de complete stappenlijst voor de Shortcut, met jouw eigen
project-URL er al in ingevuld.

Zet in de Shortcut bij *Zoek gezondheidswaarden* de **Eenheid** op `kcal` (en op `g` voor
eiwitten). Doe je dat niet, dan kan Health kilojoules teruggeven en staat je caloriedoel er
een factor 4,184 naast zonder dat het opvalt. Controleer na de eerste keer dus of er rond
de 2.000 à 3.000 staat, niet 10.000.

Drie dingen waar het bij het bouwen misgaat:

- Beide somacties heten in de variabelenbalk *Statistieken*, dus zet achter elke som een
  *Stel variabele in* met een eigen naam (`kcal`, `eiwit`). Anders pak je de verkeerde.
- Bij *Formatteer datum* is de notatie letterlijk `yyyy-MM-dd`. Dat is een vaste code, geen
  Nederlands — hij wordt niet vertaald.
- In de JSON-hoofdtekst moet bij `datum`, `kcal` en `eiwit` een variabeleblokje staan, geen
  getypte tekst, en er mag geen los cijfer voor blijven staan.

### Wie wint bij verschil?

| Situatie | Wat er gebeurt |
| --- | --- |
| Veld leeg | Health vult het in, met het label *↻ uit Apple Health* |
| Kwam uit Health en Health werkt bij | Volgt vanzelf mee (je middagstand wordt je eindstand) |
| Jij tikt zelf een getal in | Jouw getal blijft staan, ook na synchroniseren |
| Jij maakt het veld leeg | Health mag het weer invullen, en doet dat meteen als er een waarde klaarstaat |
| Jij tikt iets in en Health zegt iets anders | Je ziet *Health: 2437 kcal · overnemen* en kiest zelf |
| Stond er al iets vóór de koppeling | Blijft met rust gelaten |
| Health geeft **0** door | Genegeerd: dat is geen meting maar een lege dag |

Die laatste regel is er omdat Health een 0 doorgeeft als er die dag niets gelogd is —
MyFitnessPal schrijft dan geen dagtotaal weg en de Shortcut leest een lege waarde uit.
Niemand eet nul calorieën. Namen we hem over, dan scoorde die dag nul op eiwit én
calorieën, en zakte je [verbruikschatting](#eten-tegenover-gewicht) mee: één zo'n dag in
drie weken scheelde daarin al ruim tweehonderd kcal. Stond er van een eerdere
synchronisatie nog zo'n nul, dan ruimt de koppeling die zelf op. Tik je **zelf** een 0 in,
dan is dat wél een uitspraak, en die blijft staan.

Dat onthouden we per veld in `kcalBron` en `eiwitGramBron`. Wis je het veld weer, dan blijft
het leeg — tenzij die dag verder helemaal leeg is, want dan verdwijnt de hele dag en daarmee
ook de herinnering dat je het weghaalde.

Omdat `autoMacro` de vinkjes *Eiwitdoel behaald* en *Caloriedoel behaald* uit deze getallen
afleidt, vinken die zichzelf aan zodra de cijfers binnen zijn. En de
[weekafsluiting](#weekafsluiting) weigert advies te geven onder drie ingevulde caloriedagen —
met deze koppeling staat die teller vanzelf vol.

Gaat er iets mis met de tabel (bijvoorbeeld: het SQL-blok is nog niet gedraaid), dan blijft
de rest van het synchroniseren gewoon werken. Je dagen zijn belangrijker dan deze extra's.

## Je data

Alles staat in `localStorage` van de browser waarin je het gebruikt, en met synchroniseren
aan ook in je eigen Supabase-project. Zonder die koppeling gaat er niets naar een server,
maar synchroniseert het ook niet vanzelf tussen apparaten — en het verdwijnt als je je
browsergegevens wist.

Er zijn drie lagen die ervoor zorgen dat je niets kwijtraakt:

1. **Back-up downloaden** — schrijft alles naar één JSON-bestand: je dagen, trainingen,
   gewicht, voeding en instellingen. Zet hem buiten je telefoon, bijvoorbeeld in iCloud
   Drive. Bij *Je data* staat wanneer je dat op dit apparaat voor het laatst deed, en na
   twee weken zonder back-up verschijnt er onderaan de dag een herinnering.
2. **Automatische kopieën** — elke dag bij het openen, en vlak voor wissen of
   terugzetten, legt de app zelf een volledige kopie weg. De laatste 14 dagelijkse en 5
   andere blijven bewaard; je kunt ze downloaden of terugzetten. Ze staan in IndexedDB,
   een aparte opslag van de browser, zodat ze de gewone opslag nooit vol laten lopen.
   Ze staan wel op dit apparaat: tegen een kwijtgeraakte telefoon helpt alleen laag 1.
3. **Synchroniseren** — met Supabase staat alles ook in de cloud.

**Terugzetten overschrijft niets.** Per dag geldt: ontbreekt hij hier of is hij gewist, dan
komt hij terug uit de back-up; staat hier een nieuwere versie, dan blijft die staan. Je
instellingen blijven zoals ze zijn, behalve op een leeg apparaat; oefeningen en schema's
die ontbreken komen er wel altijd bij, anders hangen de sets die ernaar verwijzen los.
Vóór het terugzetten synchroniseert de app eerst, zodat een oude back-up niet wint van een
nieuwere versie die alleen nog in de cloud stond.

**Twee tabbladen tegelijk** kan veilig: elk tabblad neemt wijzigingen uit het andere
meteen over, en bij het wegschrijven wordt per dag samengevoegd in plaats van
overschreven. Een tabblad waarin je niets veranderde, schrijft ook niets weg.

**Alles van dit apparaat wissen** vraagt je het woord *wissen* te typen en maakt eerst
een kopie. Het raakt alleen dit apparaat: ben je ingelogd, dan blijft alles in Supabase
staan en word je uitgelogd, zodat het niet meteen weer terugkomt.

## Bediening

- Tabs bovenaan: **Dag**, **Week**, **Maand**, **Gewicht**, **Instellingen** (op een telefoon
  alleen het tandwiel).
- In de instellingen klapt elk blok open en dicht met een tik op het kopje. Alles begint
  dicht, zodat je eerst ziet wat er te regelen valt; wat je openzet onthoudt dit apparaat.
  Het blok **Back-up en je data** blijft altijd open, alleen de lijst met automatische
  kopieën daarin klapt in.
- `‹` en `›` (of pijltjestoetsen) om een dag, week of maand op te schuiven; `T` springt
  terug naar vandaag.
- Klik in de week- of maandweergave op een dag om hem meteen in te vullen.
- **Neem gisteren over** kopieert je vinkjes van gisteren, handig op vaste dagen. Metingen
  (gewicht, calorieën, eiwit), water, oefeningen en progressive overload gaan niet mee, en
  eiwit- en caloriedoel behaald ook niet zolang de app die zelf uit je getallen afleidt.
- **📈** naast een oefening klapt de grafiek van díe oefening uit; het **klokje** ernaast
  start de rusttimer.
- Het icoon rechtsboven wisselt tussen donker en licht.
- Ben je ingelogd voor synchronisatie, dan staat er een **⟳** naast: die synchroniseert
  vanaf elke pagina, zonder eerst naar de instellingen te gaan. Hij draait terwijl hij
  bezig is, en de tooltip vertelt wanneer er voor het laatst is bijgewerkt.

## Structuur

```
index.html          pagina en scriptvolgorde
css/style.css       stijl, donker en licht thema
js/config.js        doeldefinities, standaardinstellingen, kleurschaal 0 -> 100
js/store.js         opslag (localStorage), samenvoegen, terugzetten, datum-helpers
js/vangnet.js       automatische kopieën (IndexedDB) en de back-upherinnering
js/lifts.js         oefeningen, trainingsschema's en de progressive-overload-regel
js/score.js         scoreberekening per dag en per periode, streaks, gewichtstrend
js/mijlpalen.js     mijlpalen: kracht, lichaamsgewicht en reeksen
js/charts.js        SVG-ring, balken, kalender, gewichts- en oefeninggrafiek
js/review.js        week- en maandafsluiting, gewicht over een periode
js/voeding.js       calorieën en eiwitten uit Apple Health toepassen
js/sync.js          synchronisatie via de REST-API van Supabase
js/rust.js          de rusttimer tussen sets
js/app.js           weergave en interactie

icons/apple-touch-icon.png  het icoon voor je beginscherm

tools/build-standalone.py       bouwt het losse bestand hieronder
goal-dashboard-standalone.html  gegenereerd: alles in één bestand

test/               de testsuites (zie Testen)
```

Geen build-stap, geen dependencies — aanpassen en verversen is genoeg. Wil je een doel
toevoegen of andere puntentelling? Dat regel je in `js/config.js`.

## Testen

De app zelf heeft geen dependencies; alleen de tests gebruiken
[Playwright](https://playwright.dev), dat de app in een echte browser opent.

```
npm ci
npx playwright install chromium
npm test                # alle suites
npm test -- advies      # alleen suites met "advies" in de naam
npm audit               # bekende kwetsbaarheden in Playwright
```

`npm ci` installeert precies de versie uit `package-lock.json` en controleert elk pakket
tegen de vingerafdruk die daarin staat; een pakket dat onderweg veranderd is, wordt
geweigerd. `.npmrc` zet installatiescripts van pakketten uit, zodat een installatie alleen
bestanden neerzet en niets uitvoert. Geen van beide raakt de app zelf: die gebruikt geen
npm-pakketten en GitHub Pages serveert alleen je eigen bestanden.

`npm test` start zelf een kleine webserver en draait twintig suites achter elkaar: de dagscore,
de voedingsdoelen, het eiwitdoel, progressive overload, verbruik, gewicht,
gegevensveiligheid (synchroniseren met een nagebootste Supabase, twee tabbladen,
terugzetten, het vangnet), het advies van de weekafsluiting, de kleinere punten, de twee
weken na een nieuw caloriedoel, de maandafsluiting, gewicht over een zelfgekozen periode,
het inklappen van de instellingen, een aanpassing van je caloriedoel achteraf, de rusttimer,
de mijlpalen, de blessure-optie, het herstel na een blessure, terugkomen na een lange
blessure en alle schermen op telefoonbreedte.

Een paar stukken rekenen met je eigen gegevens na, bijvoorbeeld of de weekafsluiting op
je echte wegingen hetzelfde zegt als de dagkaart. **Die gegevens staan niet in deze repo**
— hij is openbaar. Zet daarvoor een back-up als `test/prive/backup-23.json` en
`test/prive/backup-24.json` neer; die map staat in `.gitignore`. Zonder die bestanden
worden die stukken overgeslagen en draait de rest gewoon.
