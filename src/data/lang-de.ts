// German data for the learning path, ordered by how often it occurs in
// everyday text. Nouns keep their capital letter, as in real German.

const split = (s: string) => s.trim().split(/\s+/)

export const FREQ_DE = split(`
  der die und in den von zu das mit sich des auf für ist im dem nicht ein eine als auch es an werden
  aus er hat dass sie nach wird bei einer um am sind noch wie einem über einen so zum war haben nur
  oder aber vor zur bis mehr durch man sein wurde sei hatte kann gegen vom können schon wenn habe
  seine ihre dann unter wir soll ich eines Jahr zwei Jahren diese dieser wieder keine seiner worden
  will zwischen immer was sagte gibt alle seit muss doch jetzt drei neue damit bereits da ab ihr ihren
  mich wo uns sehr ihm etwa ganz geht nun Zeit sollen Menschen ohne Frau Stadt denn hier sondern
  dieses Ende Jahre also müssen viele weil heute ersten dort Prozent kein beim nichts machen nicht
  wenig Land eigentlich darauf gut seinen Tag sehen Leben gehen lassen Welt Kinder neuen Teil groß
  einmal wieder lange Mal steht etwas einige Euro Woche großen kommt anderen andere Seite Arbeit
  zurück daran Weg Geld Recht immer sagen Hause Bild Wasser Haus Frage weiter selbst wollen Leute
  Hand möchte allen deshalb sowie stehen wissen Polizei Platz denen Augen Kopf Seite neben Abend
  hätte könnte würde wären waren deren unsere unser euch dir dich mein meine meinen meiner deine
  dein ihm ihnen jeder jede jedes jeden alles viel vielleicht später schnell langsam klein kleine
  kleinen gute guten alte alten neue junge junger letzte letzten nächste nächsten erste zweite
  dritte hoch tief lang kurz weit nah früh spät oft selten nie manchmal bald fast sogar genau wirklich
  natürlich zusammen gleich allein wohl eben gerade trotzdem dabei dafür dagegen danach davon dazu
  darum deswegen sonst außerdem endlich plötzlich wenigstens ziemlich besonders einfach leicht schwer
  wichtig richtig falsch möglich nötig fertig bereit sicher klar frei offen leer voll warm kalt heiß
  Mutter Vater Kind Sohn Tochter Bruder Schwester Familie Freund Freundin Mann Mädchen Junge Herr
  Name Nacht Morgen Mittag Stunde Minute Monat Sommer Winter Frühling Herbst Uhr Schule Lehrer Buch
  Brief Wort Satz Sprache Zahl Straße Auto Zug Bahn Bus Tür Fenster Tisch Stuhl Zimmer Küche Bett
  Garten Baum Blume Hund Katze Pferd Vogel Fisch Brot Milch Kaffee Essen Wein Bier Apfel Glas Musik
  Spiel Film Bilder Farbe Feuer Luft Erde Himmel Sonne Mond Stern Meer Fluss Berg Wald Feld Dorf
  Schritt Grund Ziel Idee Antwort Problem Beispiel Fall Art Form Moment Punkt Linie Raum Ort Stelle
  Richtung Ordnung Zukunft Geschichte Politik Regierung Staat Gesellschaft Wirtschaft Unternehmen
  Firma Markt Preis Kosten Mitarbeiter Arbeitsplatz Projekt Ergebnis Entwicklung Gruppe Bereich
  System Programm Daten Information Nachricht Telefon Computer Internet Netz Technik Wissen Erfahrung
  Gefühl Angst Freude Liebe Hilfe Ruhe Kraft Macht Gesundheit Körper Herz Blut Arzt Krankheit
  sagen machen geben kommen gehen sehen stehen finden bleiben liegen heißen denken nehmen tun dürfen
  halten bringen leben fahren meinen fragen kennen gelten stellen spielen arbeiten brauchen folgen
  lernen bestehen verstehen setzen bekommen beginnen erzählen versuchen schreiben laufen erklären
  entsprechen sitzen ziehen scheinen fallen gehören entstehen erhalten treffen suchen legen vorstellen
  handeln erreichen tragen schaffen lesen verlieren darstellen erkennen entwickeln reden aussehen
  erscheinen bilden anfangen erwarten wohnen betreffen warten vergehen helfen gewinnen schließen
  fühlen bieten interessieren erinnern ergeben anbieten studieren verbinden ansehen fehlen bedeuten
  vergleichen kaufen zahlen essen trinken schlafen öffnen rufen antworten zeigen glauben hören
  lieben hoffen sprechen singen tanzen kochen waschen putzen bauen malen zählen rechnen planen
  wählen teilen senden schicken holen tragen werfen fangen springen schwimmen reisen fliegen
  wollte wollten konnte konnten musste mussten sollte sollten durfte mochte ging gingen kam kamen
  sah sahen gab gaben stand fand blieb lag hieß dachte nahm tat hielt brachte lebte fuhr fragte
  kannte stellte spielte arbeitete brauchte lernte verstand setzte bekam begann erzählte schrieb lief
  gemacht gesagt gegeben gekommen gegangen gesehen gestanden gefunden geblieben genommen gebracht
  gelebt gefahren gefragt gestellt gespielt gearbeitet gebraucht gelernt verstanden bekommen
  begonnen geschrieben gelaufen geholfen getroffen gewesen geworden gehabt gewusst gedacht
  heute morgen gestern abends morgens mittags nachts immer niemals jemand niemand etwas nichts
  irgendwo überall nirgends innen außen oben unten vorne hinten links rechts hinein heraus herum
  vorbei voraus zuerst zuletzt danach vorher nachher seitdem inzwischen sofort gerne lieber am
  meisten mehrere wenige einzelne beide manche solche welche welcher welches warum weshalb wieso
  woher wohin womit wofür worüber obwohl während bevor nachdem sobald solange indem falls sowohl
  weder noch entweder jedoch allerdings sodass damit trotz wegen statt innerhalb außerhalb entlang
  gegenüber laut gemäß ungefähr insgesamt zumindest jedenfalls übrigens eher kaum ebenfalls
  Abteilung Adresse Alter Angebot Anfang Anruf Anteil Antrag Anzahl Arbeitszeit Artikel Aufgabe Auftrag
  Ausbildung Ausgabe Aussage Bank Bau Bedeutung Bedingung Behandlung Beitrag Bericht Beruf Besuch Betrieb
  Bewegung Beziehung Bitte Boden Box Brand Datei Datum Decke Dienst Ding Druck Ebene Ecke Einfluss
  Eingang Einkauf Eltern Energie Entscheidung Ereignis Erfolg Ergebnis Fahrt Fehler Feier Fernsehen
  Fest Figur Fluss Folge Forschung Fortschritt Foto Freizeit Gast Gebiet Gebäude Gegend Gegenteil
  Gesicht Gespräch Gewicht Glück Grenze Grund Hafen Hals Haltung Handel Heimat Hilfe Hinweis Hotel
  Inhalt Insel Interesse Jacke Kampf Karte Kasse Kirche Klasse Kleid Kollege Konto Kontakt Kreis
  Kultur Kunde Kunst Kurs Lage Lampe Leistung Licht Liste Mannschaft Material Mauer Meinung Menge
  Miete Mitte Mittel Mode Modell Motor Nachbar Nase Natur Nummer Ohr Paket Papier Partei Party Pause
  Person Plan Post Praxis Programm Qualität Rad Rand Rat Rechnung Rede Regel Regen Reise Rest
  Rolle Rücken Ruf Sache Saal Schiff Schluss Schlüssel Schnee Schrank Schuh Schutz Sicherheit Sinn
  Sitz Sorge Spaß Spiegel Sport Stand Stimme Stoff Strom Stück Studium Suche Summe Szene Tasche
  Taste Team Teil Termin Text Thema Ticket Tier Titel Ton Tour Training Traum Treffen Typ Umwelt
  Unterricht Urlaub Verein Verkehr Vertrag Video Wagen Wahl Wand Ware Wert Wetter Wind Wirkung
  Wohnung Wunsch Zahl Zeichen Zeitung Zentrum Zettel Zug Zustand
  aktuell allgemein alt arm bekannt bequem billig bitter blau braun breit bunt dick dunkel dünn echt
  eigen einzig eng ernst fest fein fremd froh ganz gelb gemeinsam genau gern gesund gleich glatt
  grau grün hart hell hübsch intern jung krank kühl laut lecker leise lieb links lustig modern
  nass nett normal privat rein reich rot ruhig rund sauber scharf schlecht schmal schön schwach
  schwarz spannend stark still stolz super sicher teuer toll traurig treu typisch weich weiß wild
  zufrieden
  achten ändern anrufen ankommen antworten aufhören aufstehen ausgehen beenden begleiten behalten
  bemerken benutzen beobachten berichten beschreiben besitzen besuchen beten bezahlen biegen binden
  bitten blasen braten brechen buchen danken decken dienen drehen drucken drücken einladen einkaufen
  enden entdecken entscheiden erfahren erfinden erholen erlauben erleben erwähnen fassen feiern
  fordern fragen führen füllen funktionieren gestalten grüßen hängen heben hindern informieren
  kämpfen klappen kleben klettern klingen klopfen kosten kriegen lachen landen leiten lenken
  liefern loben lösen melden merken mieten nennen notieren nutzen packen parken passen pflegen
  probieren prüfen raten reichen reparieren retten richten riechen sammeln schauen schenken
  schieben schneiden schützen segeln sinken sorgen sparen speichern starten stecken steigen stimmen
  stoppen stören streiten tauschen testen trennen üben umziehen unterstützen verbessern verdienen
  vergessen verkaufen verlassen vermeiden verschieben versprechen vertrauen verwenden wachsen wagen
  wandern wechseln wecken wehren weinen wenden werben wiederholen wissen wundern zeichnen ziehen
`).filter((w) => /^[a-zA-ZäöüÄÖÜß]+$/.test(w))

// Word combinations that occur together most often.
export const PHRASES_DE = [
  'in der',
  'in den',
  'in die',
  'in dem',
  'mit der',
  'mit dem',
  'mit den',
  'auf der',
  'auf dem',
  'auf die',
  'an der',
  'an die',
  'an den',
  'von der',
  'von den',
  'bei der',
  'bei den',
  'für die',
  'für den',
  'für das',
  'aus der',
  'aus dem',
  'nach der',
  'nach dem',
  'zu der',
  'über die',
  'über den',
  'unter der',
  'vor der',
  'es gibt',
  'es ist',
  'es war',
  'das ist',
  'das war',
  'ich bin',
  'ich habe',
  'ich war',
  'ich hatte',
  'ich will',
  'ich kann',
  'ich muss',
  'ich weiß',
  'ich glaube',
  'ich denke',
  'du bist',
  'du hast',
  'wir sind',
  'wir haben',
  'wir können',
  'sie sind',
  'sie haben',
  'er ist',
  'er hat',
  'sie ist',
  'sie hat',
  'nicht mehr',
  'nicht nur',
  'sondern auch',
  'noch nicht',
  'schon lange',
  'immer noch',
  'noch einmal',
  'zum Beispiel',
  'zum ersten Mal',
  'zum Glück',
  'zum Schluss',
  'zur Zeit',
  'zu Hause',
  'nach Hause',
  'in diesem Jahr',
  'im letzten Jahr',
  'im nächsten Jahr',
  'in der Regel',
  'auf jeden Fall',
  'in jedem Fall',
  'vor allem',
  'unter anderem',
  'mehr als',
  'weniger als',
  'so wie',
  'so viel',
  'so lange',
  'so schnell',
  'wie viel',
  'wie lange',
  'wie immer',
  'was ist',
  'wer ist',
  'wo ist',
  'wie geht es',
  'vielen Dank',
  'guten Morgen',
  'guten Tag',
  'gute Nacht',
  'bis morgen',
  'bis bald',
  'ich auch',
  'ja genau',
  'kann sein',
  'kann man',
  'muss man',
  'soll man',
  'darf man',
  'hat man',
  'gibt es',
  'ist es',
  'war es',
  'wird es',
  'hat er',
  'hat sie',
  'ist er',
  'ist sie',
  'sind wir',
  'haben wir',
  'waren wir',
  'wenn man',
  'dass es',
  'dass die',
  'dass der',
  'dass er',
  'dass sie',
  'als ob',
  'als wenn',
  'auch wenn',
  'selbst wenn',
  'nur noch',
  'erst noch',
  'schon wieder',
  'jetzt gleich',
  'heute Abend',
  'morgen früh',
  'am Ende',
  'am Anfang',
  'am Wochenende',
  'in der Nähe',
  'in der Stadt',
  'auf der Straße',
  'mit dem Auto',
  'mit der Bahn',
  'zu Fuß',
  'jeden Tag',
  'jede Woche',
  'den ganzen Tag',
  'eine Zeit lang',
  'ab und zu',
  'hin und her',
  'nach und nach',
  'mehr oder weniger',
  'früher oder später',
  'kurz und gut',
  'Schritt für Schritt',
  'Tag für Tag',
  'Jahr für Jahr',
  'von Anfang an',
  'von Zeit zu Zeit',
  'im Moment',
  'im Gegenteil',
  'im Grunde',
  'im Prinzip',
  'im Allgemeinen',
  'im Vergleich',
  'im Laufe der Zeit',
  'eine Frage',
  'ein paar',
  'ein bisschen',
  'ein wenig',
  'ein Mal',
  'eines Tages',
  'die meisten',
  'die anderen',
  'der erste',
  'die erste',
  'das erste',
  'der letzte',
  'die letzte',
  'das Ende',
  'die Welt',
  'die Zeit',
  'das Leben',
  'die Leute',
  'die Kinder',
  'die Arbeit',
  'das Geld',
  'das Haus',
  'die Stadt',
  'das Land',
]

export const BIGRAMS_DE = split(`
  en er ch de ei in te nd ie ge st ne be es un re an he ic sc au se da di it le ns ra al el
  ar ng is li si or ri nt ie ue ht
`)

export const TRIGRAMS_DE = split(`
  ein ich der sch die und cht nde den ine gen end che ung ter ten ers ens nen eit lic ber ver ist das
  ach sen auf hen ert ige ste mit uch eil lle rei and
`)

export const AFFIXES_DE = split(`
  ung heit keit lich isch chen bar los voll schaft ig sam ver be ge ent zer vor nach über unter aus
  ein mit ab an auf zu
`)
