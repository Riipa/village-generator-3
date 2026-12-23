# Übersetzungs-Aktionsplan – Dorfschmiede

Zweck: Bestehende deutsche und englische Texte **prüfen** statt blind neu schreiben.
Dieses Dokument ist ein Arbeitsplan, keine Umsetzung. Erst nach Freigabe der
Entscheidungen in Abschnitt 7 wird textlich geändert – in den dort definierten Pässen.

Stand der Technik (Ausgangspunkt, damit alle vom Gleichen reden):

| Ebene | Wo | Wie übersetzt |
|---|---|---|
| UI-Chrome (Buttons, Tabnamen, Spaltenköpfe) | `js/core/locale.js` (`DD.locale.t`) | Schlüssel je Sprache, Fallback Deutsch |
| Generierter Inhalt (Namen, Gerichte, Gerüchte, Regeln) | `js/data/*.js`, Paare mit `bi(de, en)` | `DD.locale.text` / `U.L`, Sprache ist zur Laufzeit umschaltbar |
| Feste Zeichenketten in `js/ui/*.js` | – | **Fehlerquelle**, sollte nicht vorkommen |

Bewusst **nicht** übersetzt: Namens- und Ortsnamen-Töpfe (`js/data/names.js`),
Berufsbezeichnungen, die kulturell gemeint sind, und D&D-Begriffe. Die bleiben,
wie sie sind, und bekommen den Marker `/* i18n-ok: kulturell gemischt */`.

---

## 1. Leitplanken

1. Keine Massenumbenennung. Pro Durchgang werden maximal 10–15 Einträge geändert,
   jeweils mit Begründung in der Fundliste (Abschnitt 6, Spalte „Problem“).
2. Deutsch zuerst natürlich, dann Englisch. Ein Satz, der im Deutschen holprig ist,
   wird nicht durch eine wörtliche Übersetzung repariert.
3. Keine Satzbausteine in `js/ui/*.js`. Alles, was der Nutzer liest, liegt in
   `locale.js` (Labels) oder in den Datendateien (Inhalte).
4. Bestehende Seeds dürfen ihre Ergebnisse ändern – Texte sind Teil des Generators.
   Vor einem Text-Pass eine Referenz-Runde exportieren (`Export JSON`), damit
   Vergleiche möglich sind.

## 2. Marker-Konvention

In den Datendateien direkt über dem Eintrag:

- `/* i18n-review: wörtlich, klingt im Deutschen nach Technik */`
  → Kandidat für den nächsten Pass (Kommentar nennt den konkreten Grund).
- `/* i18n-ok: Name, bleibt unübersetzt */`
  → bewusst so entschieden, Scanner meldet den Eintrag nicht mehr.
- In `locale.js`: `// i18n-review: Begriff offen, siehe Glossar Abschnitt 3`.

Kommentare weiterhin ausschließlich Englisch im Code; die Marker sind Teil des Codes,
also Englisch (`i18n-review:` / `i18n-ok:`), die Begründung darf Deutsch sein, weil sie
nur Reviewer liest.

## 3. Glossar (verbindlich, vor jedem Pass abgleichen)

Offene Begriffe, bei denen DE/EN bisher uneinheitlich oder unentschieden sind.
„Status“: ✓ = bereits konsistent benutzt, ? = Entscheidung nötig.

| DE | EN | Status | Anmerkung |
|---|---|---|---|
| Kneipe / Wirtshaus | Tavern / Inn | ? | Tab heißt „Kneipe“, Daten sagen „Wirtshaus“ |
| Schultheiß | Reeves / Bailiff | ✓ (Reeve) | In `names.js` steckt „Reeve“ als Namensstamm |
| Hauswart/-wartin | Steward / Household keeper | ? | Beruf in Listen, bitte festlegen |
| Pächter | Tenant farmer | ✓ | |
| Krug | Jug / Tankard | ? | Getreide- und Preistexte hängen daran |
| Kreuzer | Crown / Cp / penny | ? | Währung, siehe Belohnungen |
| Fehde | Feud | ✓ | |
| Gönner | Patronage | ✓ | |
| Stammgäste | Regulars | ✓ | |
| Kammer | Room / chamber | ✓ | Zimmerpreise in der Kneipe |
| Flecken (Siedlungsgröße) | Hamlet / village | ? | Größenliste: Weiler/Dorf/Größeres Dorf/Flecken |
| Marktag / Markttag | Market day | ✓ | Chronik-Ereignis |
| Seelen | souls | ✓ | Bevölkerungsangabe, bewusst altmodisch |

## 4. Prüfpässe (Reihenfolge ist Absicht)

**Pass A – Technik (½ Stunde, ohne Stilfragen).**
Ziel: alles finden, das gar nicht übersetzbar ist.
Suchmuster:
- `Select-String -Path js\ui\*.js -Pattern "'[A-ZÄÖÜÄÖÜ]`" ` → deutsche Strings in UI-Dateien.
- `Select-String -Path js\data\*.js -Pattern "de: \[" -Context 0,6` → Längen von de/en vergleichen.
Gefunden (siehe Abschnitt 6): ein harter Label-String im Grundriss.

**Pass B – Unsinn-Check (der „gezinkte Knochen“-Pass).**
Für jeden Eintrag drei Fragen, Reihenfolge fest:
1. Würde das ein deutschsprachiger Wirt so sagen?
2. Ist das Bild ohne Erklärung verständlich?
3. Passt es zur Technologie von D&D (Kanne, Schanklöffel, offenes Feuer – kein Zapfhahn)?
Einträge, die Frage 3 nicht bestehen, werden **bildlich neu gefasst**, nicht wörtlich
übersetzt. Pro Eintrag zwei Vorschläge zur Auswahl, keine Direktentscheidung.

**Pass C – Grammatik und Geschlecht in Templates.**
Templates mit `{a}` / `{b}` ersetzen Namen; Generativ-Konstruktionen wie
„im Feld des {b}“ sind mit Frauennamen falsch (im Browser getestet:
„Die Ernte im Feld des Barbara“). Empfohlene Regel: **Besitz über „von“**
(„im Feld von {b}“, „die Scheune von {b}“) statt Deklination. Alternative,
teurer: Geschlecht der Person speichern und gebeugte Varianten liefern.
Diese Entscheidung (Abschnitt 7, Punkt 3) vor Pass C klären.

**Pass D – UI-Labels nachziehen.**
Fehlt ein Label, kommt der Schlüssel in `locale.js` (de und en), nie ein
hartkodierter String in `js/ui/*.js`. Reihenfolge: Grundriss, Legenden, Tab-Untertitel.

**Pass E – Redewendungen und Ton (zuletzt, weil Geschmack).**
`js/data/stories.js` und `js/data/society.js` (Haltungen, Ziele, Geheimnisse, Marotten).
Für jede Auffälligkeit: zwei Varianten, eine davon nah am Original. Ton-Profil
danach prüfen: „Gemütlich / Angekratzt / Düster“ soll man weiterhin **hören**.

## 5. Prüfmittel (klein, wiederverwendbar)

Angeboten, noch nicht gebaut – Bauauftrag nötig:

- `tools/translation-audit.js`: meldet (a) de/en-Arrays unterschiedlicher Länge,
  (b) identische Zeichenketten auf beiden Seiten (unübersetzt), (c) deutsche Wörter
  in `js/ui/*.js` außerhalb von `locale.js`, (d) Einträge ohne `bi()`, (e) alle
  `i18n-review`-Marker als To-do-Liste.
- Anhängsel an `tools/smoke.js`: de/en-Längenvergleich und der Nachweis, dass jeder
  Inhalt über `bi()` läuft. Damit rutscht kein nicht übersetzter Text mehr durch.

## 6. Fundliste (bisher geprüft, nicht geändert)

| # | Fundort | Text | Problem | Vorschlag | Prio |
|---|---|---|---|---|---|
| 1 (erledigt in 0.2.0) | `js/ui/panels/tavern.js` | `<text ...>Küche</text>` | Hartkodiertes Deutsch im Grundriss; im Englischen bleibt „Küche“ stehen | Label über `U.t('kitchen')`, Schlüssel in `locale.js` (de „Küche“, en „Kitchen“) | P1 technisch |
| 2 | `js/data/stories.js:30` | „Die Ernte im Feld des {b} steht zu hoch für dieses Jahr.“ | Deklination schlägt fehl, wenn `{b}` eine Frau ist (im Browser: „des Barbara“) | „Die Ernte auf dem Feld von {b} steht zu hoch für dieses Jahr.“ | P1 Grammatik |
| 3 | `js/data/stories.js:71` | „Ein Gewitter schlägt in die Scheune des {b} ein.“ / „A storm strikes {b}’s barn.“ | Gleiches Deklinationsmuster im EN-Teil unkritisch, im DE-Teil falsch | „Ein Gewitter schlägt in die Scheune von {b} ein.“ | P1 Grammatik |
| 4 | `js/core/people.js` (`rollPerson`) + `js/ui/panels/citizens.js` | `politics: rng.pick(soc().politics[lang])`, Anzeige `n.politics` | Haltungen werden in der **Gerätesprache des Moments** gespeichert und als fester String gerendert – der Sprachumschalter wirkt bei bestehenden Bürgern nicht | Grundsatzentscheidung, Abschnitt 7 Punkt 4: (a) bilingual mit `bi()` speichern, (b) bewusst lassen und Hinweistext ergänzen | P1 Grundsatz |
| 5 | `js/core/people.js` (`rollPerson`) + `js/ui/panels/citizens.js` | `quirks: rng.pick(soc().quirks[lang])`, Anzeige `n.quirks.join(', ')` | Wie Nr. 4, nur Marotten | Wie Nr. 4 | P1 Grundsatz |
| 6 | `js/data/tavern.js:24` / `:28` | „Der Zapfhahn ist aus einem gezinkten Knochen.“ / „The tap handle is carved from a cheated bone.“ | Beides unverständlich: „gezinkt“ gehört zu gezinkten Würfeln, ein Zapfhahn passt nicht in eine mittelalterliche Kneipe | DE: „Der Schanklöffel ist aus einem Knochen geschnitzt.“ EN: „The serving spoon is carved from a bone.“ (Alternativvorschlag DE: „Der Zapfhahn – ein angesengter Knochenspan.“) | P2 |
| 7 | `js/data/tavern.js:21` / `:25` | „Zwei Katzen, eine namens Steuer.“ / „Two cats, one named Tax.“ | Der Witz trägt im Englischen nicht | EN: „Two cats, one called Taxman.“ DE lassen (funktioniert) | P3 |
| 8 | `js/data/society.js` (Haltungen, Ziele, Geheimnisse, Marotten) | Idiomatische Sätze wie „hält zum Adel“, „baut auf die Gilde“ | Kein Fehler, aber Ton ungleichmäßig zwischen de und en | Pass E, Eintrag für Eintrag mit zwei Varianten | P3 |
| 9 | `js/data/names.js` (Namenstöpfe) | „Alt-“, „Nieder-“, „Groß-“, „Klein-“ | Kein Übersetzungsbedarf; Zusammenführung war ein Technikfehler („Alt- Rehdorf“) | Bereits behoben: Bindestrich-Präfixe werden ohne Leerzeichen angehängt | erledigt |
| 10 | `js/data/tavern.js:32` | Hausregeln | „Wer zersägt, zahlt den Krug des Nachbarn.“ war unlesbar | Bereits behoben: „Wer etwas zerbricht, zahlt den Krug des Nachbarn.“ | erledigt |

## 7. Entscheidungen, die vor Pass B/C gebraucht werden

1. Kneipe oder Wirtshaus im UI? (Tab: „Kneipe“, Daten: „Wirtshaus“ – bitte einen Begriff wählen.)
2. Währung: Kreuzer (DE) und welcher EN-Gegenwert – „crown“, „cp“ oder „penny“?
3. Personenbezug in Texten: generisches Maskulinum, „der Wirt / die Wirtin“ oder
   gegenderte Form? (Berufslisten nutzen schon „Hauswart/-wartin“.)
4. Haltungen und Marotten (Fund 4/5): bilingual speichern (Sprachwechsel wirkt sofort)
   oder bewusst einfrieren (Person „ist“, wie sie gegründet wurde)?
5. Ton: darfst du derbe Sprüche („Sitzbänke, die nach alter Suppe riechen“) oder soll es
   angezogener bleiben?
6. Freigabe für `tools/translation-audit.js` (Abschnitt 5) als Prüfmittel.

## 8. Reihenfolge und Aufwand

| Schritt | Inhalt | Aufwand | Ergebnis |
|---|---|---|---|
| 1 | Pass A + Fundliste abarbeiten (Nr. 1–3) | 30 Min | Keine harten Labels, keine Grammatikfehler |
| 2 | Pass B (Nr. 6–7), maximal 15 Einträge | 1 Stunde | Lesbare Kneipentexte |
| 3 | Pass D (Labels), dann Smoke-Anhängsel | 30 Min | Sprachumschalter deckt die UI vollständig ab |
| 4 | Pass E, in mehreren kleinen Runden | je 30 Min | Gleichmäßiger Ton |

Abnahme pro Runde: `node tools/smoke.js` grün, Seite neu geladen, Sprachwechsel
DE↔EN an drei Stellen geprüft (Kneipengrundriss, Bürgerdetails, Chronik).
