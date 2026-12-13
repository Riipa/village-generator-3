# Dorfschmiede

Dorfwerkstatt für D&D-Runden: aus einem Seed werden Häuser, Einwohner, Beziehungen,
eine Kneipe mit Speisekarte und passende Miniquests. Danach läuft die Welt weiter –
der Dorfkalender zählt Tage, und die Chronik schreibt mit, was geschieht.

Verbindliche Anforderungen: [ANFORDERUNGEN.md](ANFORDERUNGEN.md).
Geplante Übersetzungsarbeit: [TRANSLATION-PLAN.md](TRANSLATION-PLAN.md).

## Ausführen

Kein Build, kein npm-Setup. Die Seite braucht nur einen Webserver und beim ersten
Aufruf Internet (React, ReactDOM und htm kommen als UMD-Build von unpkg).

```powershell
node tools/dev-server.js 8014
# dann im Browser: http://127.0.0.1:8014/index.html
```

Der Entwicklungsserver ist ein statischer Server aus rund 60 Zeilen Node – er dient
nur dazu, die Module über `http://` zu laden (über `file://` blockt der Browser das).

## Testen

Der Kern läuft ohne Browser, also auch ohne React:

```powershell
node tools/smoke.js
```

`tools/smoke.js` erzeugt mehrere Dörfer (verschiedene Größen, Regionen, Völker) und
prüft die Regeln durch, die im Alltag auffallen würden: gleicher Seed ⇒ gleiches
Ergebnis, jede Beziehung zeigt auf eine existente Person, essenzielle Berufe sind
vertreten, fremde Völker bleiben unter der gewählten Grenze, Charakterzüge und
Geheimnisse passen zum Alter, und alte Speicherstände werden korrekt umgezogen.
Ohne Framework: jede fehlgeschlagene Prüfung schreibt eine Zeile, am Ende steht
`ALLE PRUEFUNGEN BESTANDEN` oder die Zahl der Fehler (Exit-Code 1).

## Struktur

```
index.html          Einstieg, lädt Daten → Kern → Oberfläche
css/styles.css      komplettes Aussehen (Design-Tokens, Tabellen, Kneipengrundriss)
js/data/            reine Daten, kein Code außer Zuordnung
  names.js          Vornamen, Nachnamen, Dorfnamen (DE/EN)
  society.js        Berufe, Charakterzüge, Marotten, Geheimnisse, Ziele, Gebäude
  species.js        Völker: Lebensalter, Lebensspanne, Gewichtung, Berufsschwerpunkte
  tavern.js         Gerichte, Getränke, Stuben, Hausregeln, Krugnamen
  stories.js        Beziehungslinien, Gerüchte, Chronikfetzen
  config.js         Größenklassen, Werte-Würfel, Hausstände
js/core/            Logik ohne DOM – identischer Seed, identisches Dorf
  rng.js            seeded RNG (pick, chance, weighted, sample)
  locale.js         Sprachumschalter für die Oberfläche; Inhalte bleiben zweisprachig
  calendar.js       eigener Kalender mit Monatsnamen
  generator.js    → DD.generateVillage(seed, options)
  simulation.js   → DD.simulation.advanceDays(dorf, tage, intensitaet)
  quests.js         Aufhänger erzeugen und bewerten
  storage.js      StorageAdapter-Schnittstelle (jetzt: localStorage)
js/ui/              React + htm, ohne Build-Schritt
  app.js            Kopfzeile, Dorfliste, Formular, Tabs
  tabs.js           Inhalt der Tabs
  common.js         wiederverwendete Bausteine (Abschnitte, Chips, Filter)
  villageMap.js     Dorfplan (SVG, klickbar)
  relationGraph.js  Beziehungsnetz
  tavernPanel.js    Schankraum-Grundriss und Karten
tools/
  smoke.js          Prüfprogramm für den Kern
  dev-server.js     statischer Server für die Entwicklung
```

## Die sieben Tabs

- **Übersicht** – Dorfkern, Messwerte (Stimmung, Vorräte, Sicherheit, Frömmigkeit,
  Gunst des Adels), Gerüchtecke, wichtige Leute, erste Quests, Chronik.
- **Bürger** – sortierbare Liste, Suche, Klick auf einen Namen öffnet den
  Steckbrief: Charakterzüge, Marotten, Geheimnis, aktuelles Ziel, Stellung im Haus.
- **Beziehungen** – Freundschaft, Feindschaft, Verwandtschaft, Schuld, Verehrung
  samt Intensität, als Liste und als Netz.
- **Häuser & Gebäude** – Dorfplan, Häuserliste, öffentliche Gebäude und Betriebe
  inklusive Inhaber.
- **Kneipe** – Steckbrief, Speise- und Getränkekarte, Grundriss mit Tischen,
  Sitzordnung und Specials des Tages.
- **Miniquests** – Titel, Auftraggeber, Ort, Belohnung, Schwierigkeit, Status;
  zusätzlicher Aufhänger würfeln.
- **Chronik** – Zeitstrahl mit Einträgen pro Tag, questrelevante Einträge markiert.

## Regeln der Weltgenerierung

- **Seed entscheidet.** Alles läuft über eine seeded RNG; gleiche Einstellungen und
  derselbe Seed ergeben auf die Person genau dasselbe Dorf.
- **Völker statt Rassen.** Ein Volk setzt Erwachsenwerden, Alter und Lebensspanne
  fest, dazu die häufigen Berufe und die Grundzeile der Chronik. Fremde Völker bleiben unter der
  eingestellten Grenze (höchstens 10 %); ein Haushalt bleibt unter einem Volk,
  einzelne Neuankömmlinge kommen als Fremde dazu.
- **Charakter passt zu den Jahren.**züge, Geheimnisse und Ziele tragen eine Stufe:
  1 = auch für Kinder plausibel, 2 = etwas, das ein Erwachsener getan hat,
  3 = eine Vergangenheit, die Jahre braucht. Ein Fünfjähriger hat deshalb kein
  gebrochenem Treueid – und keine zwei Charakterzüge.
- **Essenzielle Berufe.** Ein Dorf ohne Schmied, Priester oder Krämer ist nicht
  spielbar: fehlt einer, übernimmt der einflussreichste Erwachsene, der nicht schon
  einen essenziellen Beruf hält.
- **Sprache.** Die Oberfläche ist DE/EN umschaltbar; generierte Inhalte werden
  zweisprachig gespeichert, damit ein Sprachwechsel nach dem Würfeln nichts umwirft.

## Daten pflegen

Neue Gerichte, Charakterzüge, Gebäude oder Namen gehören in die Dateien unter
`js/data/` – nicht in Funktionen. Die Einträge sind kurz kommentiert, und das
Sprachmuster ist überall gleich: `bi('deutscher Text', 'english text')`.
Speicherstände bleiben abwärtskompatibel: Unbekannte Felder bekommen ihr
Standardfeld, alte Schlüssel werden beim Laden umbenannt (zuletzt `race` → `species`).

## Stand 0.1.2

- „Rasse“ heißt überall **Spezies/Volk**; gespeicherte Dörfer werden beim Laden
  automatisch umgezogen.
- Charakterzüge, Geheimnisse und Ziele nach Altersstufen gefiltert.
- `styles.css` liegt jetzt in `css/`.
- Häuser- und Gebäudelisten ohne starre Spaltenbreiten: keine mitten durch
  Wörter getrennten Zellen, die beiden Tabellen stapeln, wenn es eng wird.
