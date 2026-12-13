# Code Review – Dorfschmiede (village-generator-3)

Stand: 13.12.2026 · Commit `b14245e` (v0.1.2) · Umfang: alle Dateien unter `js/`, `tools/`, `index.html`, README

Grundlage ist nur der Code, ohne weitere Infos zum Projekt. Ich habe alle Dateien gelesen und
`node tools/smoke.js` laufen lassen (Node 24, Ergebnis: **ALLE PRUEFUNGEN BESTANDEN**).
Die meisten Funde unten habe ich mit einem eigenen Prüfskript gegen den Kern bestätigt. Wo das
der Fall ist, steht „**geprüft**“ mit dem gemessenen Ergebnis dabei. Funde ohne diesen Vermerk
stammen nur aus dem Lesen des Codes.

## Zusammenfassung

Die Architektur ist sauber: Daten, Kern ohne DOM und UI sind getrennt, der RNG läuft über einen
Seed, und es gibt Smoke-Tests, die ohne Browser laufen. Die Probleme liegen woanders:

1. **Datenverlust ist möglich**: beim Laden eines beschädigten Speicherstands und beim Import.
2. **Die Simulation hält ihre eigenen Zusagen nicht ein**: Die Stufe „Aus“ schaltet nichts ab,
   Texte widersprechen den Werten, Tote handeln weiter, und niemand altert.
3. **Die Sprache ist globaler, versteckter Zustand.** Sie verändert generierte Dörfer und mischt
   Deutsch und Englisch in gespeicherten Inhalten.

| Schwere | Anzahl |
|---|---|
| Hoch | 6 |
| Mittel | 11 |
| Niedrig | 12 |
| Doku | 6 |

---

## Hoch

### H1 – Ein beschädigter Speicherstand löscht alle Dörfer
`js/core/storage.js:40-43`, `js/ui/app.js:179-196`

- `renameSpeciesFields` prüft `n &&` nur in der Bedingung, `delete n.race` läuft aber auch für
  `null`-Einträge. Das wirft einen Fehler.
- `load()` fängt **jeden** Fehler ab (auch kaputtes JSON) und gibt ein leeres Dokument zurück.
- `App` startet mit diesem leeren Dokument, und der `useEffect` speichert direkt nach dem ersten
  Render. Damit wird der echte Speicherstand in `localStorage` überschrieben.

**Geprüft:** Ein gespeichertes Dorf mit einem einzigen `null` in `npcs` lädt als `villages: 0`.

**Vorschlag:** Null-Guard in `renameSpeciesFields`. Wenn `load()` scheitert, den Rohstring unter
einem Backup-Schlüssel sichern und nicht automatisch speichern, solange der Ladevorgang
fehlgeschlagen ist (z. B. ein Flag `loadFailed`).

> **Status: behoben.** Kaputte Einträge kosten nur sich selbst. Ein unlesbarer Stand wird nach
> `dorfschmiede.villages.v1.unreadable` kopiert und nicht überschrieben. Die App zeigt einen
> Hinweis mit Download-Button. Wenn keine Kopie angelegt werden konnte, speichert sie erst nach
> dem Download wieder.

### H2 – Import ersetzt alle Dörfer ohne Rückfrage
`js/ui/app.js:250-257`

`setVillages(doc.villages)` wirft alle bestehenden Dörfer weg, und der nächste Effekt speichert das
sofort. Ein versehentlicher Import einer alten Exportdatei ist nicht rückgängig zu machen.
**Vorschlag:** zusammenführen (nach `id`) oder vorher bestätigen lassen und automatisch ein Backup
exportieren.

> **Status: behoben.** Der Import ergänzt die Liste (`DD.storage.mergeVillages`). Identische
> Dörfer werden übersprungen. Abweichende Dörfer mit gleicher id kommen als „… (Import)“ mit
> neuer id dazu.

### H3 – Simulationsstufe „Aus“ (0) verändert das Dorf trotzdem
`js/core/simulation.js:296-299`, `:129-134`

`seatTables`, `relationEvent` und `weatherEvent` laufen unabhängig von `level`. Der Kommentar zu
`advanceDays` („0 = nothing changes but the date“) und das Label „Aus“ versprechen etwas anderes.
`relationEvent` würfelt zudem zu 18 % eine neue Quest, auch auf Stufe 0.

**Geprüft:** 60 Tage auf Stufe 0 erzeugen 160 Chronikeinträge, Beziehungen und Messwerte ändern
sich, 21 neue Quests entstehen, und die 4 Startquests verfallen.

### H4 – Text und Richtung bei Beziehungsereignissen sind unabhängig gewürfelt
`js/core/simulation.js:110-111`

```js
bucket = rng.chance(0.7) ? 'friendUp' : 'friendDown'; dir = rng.chance(0.7) ? 1 : -1;
```

Die Wahl des Textes und die Richtung der Stärkeänderung sind zwei getrennte Würfe. Bei
Freundschaften steht dadurch in **~42 %** der Fälle in der Chronik „sie kommen sich näher“, während
die Stärke sinkt (oder umgekehrt). Für Fehden gilt dasselbe (Zeile 111). **Vorschlag:** `dir` aus
`bucket` ableiten.

### H5 – Die zweisprachige Chronik mischt Sprachen, neue Bewohner übernehmen die UI-Sprache
`js/core/simulation.js:115-116, 140, 157, 235`, `:172, 190-191, 211-214`

- Für ein Ereignis wird **eine** `map` gefüllt (Ort, Gebäude in `lang`) und dann in den deutschen
  und den englischen Text eingesetzt.
- Geburten und Zuzüge ziehen Namen, Haltung, Marotte, Geheimnis und Ziel aus der Sprache, die
  gerade in der UI eingestellt ist, nicht aus der Sprache des Dorfes.

**Geprüft:** Ein deutsches Dorf, das mit englischer UI simuliert wird, enthält deutsche
Chronikzeilen wie *„Am council house wurde gefeiert …“* (20 von ~100 Einträgen) und neue Bewohner
wie *„Ambrose Wicker / wants the temple strengthened“*.

**Vorschlag:** Für jede Sprache eine eigene `map` aus `S.places.de` und `S.places.en` mit
demselben Index bauen. Neue Inhalte konsequent über `bi()` speichern (siehe auch
TRANSLATION-PLAN, Fund 4/5).

### H6 – Verstorbene und Weggezogene sind weiter an Beziehungsereignissen beteiligt
`js/core/simulation.js:107`

`rng.pick(v.relations)` filtert nicht nach `alive`. Tote streiten, versöhnen und verlieben sich
weiter, und daraus entstehen auch Quests.
**Geprüft:** Nach 720 Tagen (Stufe 2) gibt es 11 Verstorbene und 47 Beziehungseinträge, die sie
*nach* ihrem Tod nennen.

---

## Mittel

### M1 – Niemand altert
`js/core/simulation.js` (`advanceDays`)

Die Tage laufen, aber `age` wird nie erhöht. Neugeborene bleiben ewig 0, Kinder werden nie
erwachsen, und die Schwelle „elder“ für Todesfälle verschiebt sich nicht. **Geprüft:** Nach 720
Tagen sind alle Alter unverändert. Vorschlag: am Jahreswechsel (`day % 360 === 0`) alle Lebenden
altern lassen, Lebensstufe und Haushaltsrolle nachziehen.

### M2 – Die Sprache ist ein versteckter Teil des Seeds, und der Generator stellt die UI-Sprache global um
`js/core/generator.js:247`, `:34, 47-52, 154-157`

- `generateVillage` ruft `DD.locale.setLang(o.lang)` auf. Eine reine Kernfunktion verändert damit
  globalen UI-Zustand (auch `resetSimulation` → `lang: v.lang`).
- Die Namenstöpfe sind je Sprache unterschiedlich lang (z. B. 39 vs. 30 Vornamen, 28 vs. 24
  Nachnamen). `pickSurname` würfelt bis zu 25-mal nach, und ab da laufen die RNG-Ströme
  auseinander.

**Geprüft:** Gleicher Seed und gleiche Optionen, aber DE vs. EN: Berufe, Alter und Völker der
Bewohner sind **nicht** gleich. Nach `generateVillage({lang:'en'})` steht `getLang()` auf `en`.
Die README verspricht „gleiche Einstellungen und derselbe Seed ergeben auf die Person genau
dasselbe Dorf“. Vorschlag: die Sprache explizit durchreichen statt global zu setzen, und Inhalte
zweisprachig würfeln (gleicher Index für beide Sprachen).

### M3 – Die Bürgerliste zeigt nach dem Simulieren veraltete Daten
`js/ui/tabs.js:105-118`, Ursache `js/ui/app.js:201`

Dörfer werden an Ort und Stelle verändert, und `touch()` kopiert nur das äußere Array. Das
`village`-Objekt bleibt dieselbe Referenz, deshalb liefert `useMemo([village, …])` nach „+30 Tage“
die alte Liste. Neugeborene und Zugezogene erscheinen erst, wenn sich ein Filter ändert.
Vorschlag: einen Versionszähler (`village.rev++` bei jeder Änderung) als Abhängigkeit nutzen oder
unveränderlich aktualisieren.

### M4 – Die angegebene Bevölkerung wird deutlich überschritten
`js/core/generator.js:323-339`

Familienoberhäupter und Partner werden ohne Prüfung gegen `o.pop` angelegt, nur Kinder und
Ledige brechen ab. **Geprüft:** Bei 30 Häusern und 30 Einwohnern entstehen **61** Bewohner. Der
Smoke-Test prüft die genaue Zahl nur für die Standardwerte des Weilers.

### M5 – `sizeProfiles.essential` wird falsch verwendet, Weiler bekommen zu viele Gebäude
`js/core/generator.js:388-389`

Alle 7 Pflichtgebäude werden immer gebaut, **zusätzlich** kommen `extra + essential` optionale
dazu. Der Wert `essential` aus dem Profil zählt also als „weitere optionale Gebäude“.
**Geprüft:** Ein Weiler mit 6 Häusern hat 13 öffentliche Gebäude (Profil: 4 + 2).

### M6 – „Duplizieren“ ändert den Seed, und „Zurücksetzen“ fragt nicht nach
`js/ui/app.js:233`, `:286`

Die Kopie bekommt `seed + '-kopie'`, behält aber den Inhalt des Originals. Ein Reset der Kopie
erzeugt dadurch ein völlig anderes Dorf, und auch das Weitersimulieren weicht vom Original ab.
Außerdem verwirft „Zurücksetzen“ (als unauffälliger Link gestaltet) mit einem Klick die ganze
Chronik und alle Quest-Stände.

### M7 – Die Kneipe wird in der Zukunft gegründet
`js/core/generator.js:438`

`founded: rng.int(6, 40) * 30` ergibt Tag 180–1200, das Dorf beginnt aber an Tag 0. **Geprüft:**
„Gegründet: 1. Rauchmond 1502“ bei einem Dorf, das 1501 startet. Vorschlag: negative Tage
erlauben, oder die Gründung als „vor N Jahren“ speichern.

### M8 – Der Offline-Hinweis kann nie erscheinen, und die CDN-Skripte haben kein SRI
`js/ui/app.js:300-305`, `js/ui/common.js:326`, `js/ui/tabs.js:8`, `index.html:19-21`

`const { useState } = React;` steht direkt im IIFE jeder UI-Datei. Fehlt React, wirft das schon
beim Laden einen `ReferenceError`. `DD.mount` wird dann nie definiert, und `DD.mount()` wirft
erneut. Die Meldung `needNet` erscheint nie, die Seite bleibt weiß. Außerdem werden die drei
unpkg-Skripte ohne `integrity`/`crossorigin` geladen. Vorschlag: die Prüfung auf React in ein
eigenes kleines Skript vor den UI-Dateien ziehen und SRI-Hashes ergänzen (oder die Bibliotheken
lokal mitliefern).

### M9 – Ein Import mit unbekannter Größe, Region oder Ton bringt die App zum Absturz
`js/core/storage.js:80-109`, `js/ui/tabs.js:24-26`, `js/core/quests.js:81`

`normalize` prüft weder `size` noch `region` noch `tone`. Die Übersicht greift auf
`sizeProfiles[village.size].label` zu und stürzt ab. Ohne Error Boundary bleibt die ganze App weiß.
**Geprüft:** `resetSimulation` auf einem importierten Dorf mit `size: 'stadt'` wirft *Cannot read
properties of undefined (reading 'quests')*. Ähnlich: `load()` normalisiert gar nicht, sondern
benennt nur um, obwohl die README sagt „Unbekannte Felder bekommen ihr Standardfeld“.

### M10 – Eingabefeld innerhalb eines `<button>`
`js/ui/app.js:70-72`

`InlineEdit` (ein `<input>`) steckt in `<button className="village-name">`. Das ist ungültiges
HTML (interaktiver Inhalt in einem Button). Je nach Browser lässt sich das Feld nicht fokussieren,
oder Leertaste und Enter lösen den Button aus.

### M11 – Feste Altersgrenze von 15 statt Lebensstufen des Volks
`js/core/generator.js:430`, `js/core/quests.js:38`

Für Stammgäste gilt nur `n.age >= 15` ohne Prüfung der Haushaltsrolle. Ein Elfenkind mit 50 Jahren
(erwachsen ab 110) kann so Stammgast der Kneipe werden. Das widerspricht dem Altersmodell aus
`species.js`, das sonst überall benutzt wird.

---

## Niedrig

| # | Ort | Fund |
|---|---|---|
| N1 | `js/ui/villageMap.js:206` | `addr.replace(/\D+$/, '')` entfernt Nicht-Ziffern am **Ende**. Im Kreis steht dadurch „HausNr. 3“ statt „3“ (**geprüft**). Gemeint war `/^\D+/`. |
| N2 | `js/core/generator.js:395-397` | `rng.chance(0.3) ? b.name : null` und dann `sign \|\| b.name` ergeben immer `b.name`. Die „70 %“-Logik ist toter Code (verbraucht aber einen RNG-Wurf). |
| N3 | `js/ui/tavernPanel.js:103, 104, 119, 144`, `js/ui/tabs.js:300` | Falsche Label-Schlüssel: Kneipenname unter „Dorfname“, Wirt unter „Auftraggeber“, Tischüberschrift „Kneipe #1“, Zimmerpreis unter „Belohnung“, Gebäudespalte „Dorfname“. Zimmer kosten `gp`, Speisen `cp`. Ist das Absicht? |
| N4 | `js/core/generator.js:314`, `js/core/quests.js:57-58`, `js/core/simulation.js:123, 232`, `js/ui/tabs.js:388` | Hartkodiertes Deutsch bzw. Rohschlüssel: „HausNr.“, „Am Saumpfad“, „jemand“, „der Nachbar“, „umgeschlagen“, „im Bau seit 37“ (rohe Tageszahl), Chronikfilter zeigt `relation`/`weather` … |
| N5 | `js/data/config.js:88-93, 25-27` | Ungenutzte Konfiguration: `relationChance`, `meterDrift`, `questsPerDay`, `secretChance`. Ein Ändern dieser Werte hat keine Wirkung. |
| N6 | `js/core/simulation.js:70` | Filter `m.cat !== 'Getraenk'`: diese Kategorie gibt es nicht (Getränke liegen in `drinks`). Toter Code. |
| N7 | `js/core/generator.js:510-513`, `js/ui/app.js:149` | `villageNameForSeed` würfelt mit einem anderen RNG-Seed als `generateVillage`, die Vorschau ergibt also einen anderen Namen (**geprüft**: „Schluchtsee“ vs. „Trostenberg“). Die UI nutzt die Funktion nicht, der Button „würfeln“ leert nur das Feld. |
| N8 | `js/ui/app.js:179, 184` | `DD.storage.load()` (liest und parst localStorage) und `blankForm()` laufen bei **jedem** Render. Lazy Init nutzen: `useState(() => …)`. |
| N9 | `js/core/generator.js:369-381` | Der Kommentar in den Daten sagt „exactly one holder“, der Code stellt nur „mindestens einen“ sicher. Die README sagt „der einflussreichste Erwachsene“, der Code nimmt den besten von 3 zufällig gezogenen. |
| N10 | `js/core/generator.js:73-75` | Kinderalter hängt nicht vom Alter der Eltern ab (**geprüft**: Oberhaupt 25, Kind 15). |
| N11 | `js/ui/tabs.js:144-189, 167, 176` | React-Warnungen: `colspan`/`class` statt `colSpan`/`className`, `map` gibt Arrays ohne Key zurück. Index-Keys in umgekehrt sortierten Listen (Chronik). |
| N12 | `tools/dev-server.js:21-24` | `decodeURIComponent` wirft bei kaputtem `%`-Escape (z. B. `/%E0`), und der Server stürzt ab. `startsWith(ROOT)` lässt Geschwisterordner wie `…/village-generator-3-old/` durch. Wegen `127.0.0.1` nur lokal relevant. |

Kleinkram: BOM am Anfang von `js/ui/app.js`. `flash()`-Timer werden nicht aufgeräumt, dadurch
verschwinden schnell aufeinanderfolgende Meldungen zu früh. `weatherEvent` erkennt schlechtes
Wetter per Regex auf dem englischen Text (`/brand|storm|blacken/`). Das ist fragil, ein Flag im
Datensatz wäre robuster.

---

## Doku

1. `README.md:7` verlinkt `ANFORDERUNGEN.md`, die Datei fehlt im Repo.
2. `README.md:20`: Der Dev-Server hat „rund 60 Zeilen“, tatsächlich sind es 30.
3. `README.md:95-98`: Markdown kaputt (`**Charakter passt zu den Jahren.**züge`), außerdem
   „kein gebrochenem Treueid“.
4. `README.md:102-103`: „generierte Inhalte werden zweisprachig gespeichert“ stimmt für viele
   Felder nicht: Haltung, Marotten, Geheimnis, Ziel, Haustyp, Zustand, Notiz, Hausregeln, Zimmer,
   Gerüchte, Kneipen-Eigenart. Der TRANSLATION-PLAN kennt davon nur einen Teil.
5. `js/core/calendar.js:21` nennt „Blüemonde“, die Daten haben `Bluemonde`. Monatsnamen
   umschreiben Umlaute (`Pfluegemonde`), der Rest der Datei nutzt echte Umlaute. „Reifmond“ (reif)
   wird zu „Hoarfrostmoon“ (Raureif), und das in einem Sommermonat.
6. Die Smoke-Tests sind grün, erkennen aber keinen der Funde H3–H6 und M1–M5. Sinnvolle
   Ergänzungen: Stufe 0 ändert nichts, DE/EN mit gleichem Seed ergeben das gleiche Gerüst,
   `pop` wird eingehalten, Tote tauchen nach `leftDay` nicht mehr auf, `load()` mit `null`-Einträgen.

---

## Was gut ist

- Klare Schichten: `data` → `core` (ohne DOM, läuft unter Node) → `ui`.
- Pro Tag ein eigener RNG-Strom, so liefern Schritte von +1 und +7 Tagen dieselbe Chronik.
  Durchdacht, und der Test deckt es ab.
- Das Altersmodell je Volk und die Lebensstufen für Charakterzüge und Geheimnisse sind gut
  umgesetzt und getestet.
- `storage` als Adapter-Schnittstelle bereitet einen späteren Server-Speicher vernünftig vor.
- Kommentare erklären das *Warum*, nicht nur das *Was*.

## Empfohlene Reihenfolge

1. **H1 und H2** (Datenverlust): kleine Änderungen mit großer Wirkung.
2. **H3, H4, H6**: jeweils wenige Zeilen in `simulation.js`.
3. **M2 und H5** gemeinsam angehen: Sprache explizit durchreichen und zweisprachig würfeln.
   Das ist eine Grundsatzentscheidung und passt zu Punkt 4 in TRANSLATION-PLAN Abschnitt 7.
4. **M3** (veraltete Liste) und **M1** (Altern), danach M4–M11.
5. Für jeden behobenen Fund einen Smoke-Test ergänzen.
