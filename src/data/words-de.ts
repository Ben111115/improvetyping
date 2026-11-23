const split = (s: string) => s.trim().split(/\s+/)

// All lowercase; case is applied by the case mode setting.
// No words with the sharp s, since it is not on the user's key mapping.
export const de = {
  easy: split(`
    der die das und ist ich du er sie es wir ihr mit von zu auf aus bei ein eine nicht noch nur
    so wie was wer wo hat bin bist sind war gut neu alt tag weg mal oft hier dort ja nein dann
    wenn aber oder auch schon sehr viel mehr kalt warm haus baum hund katze auto bahn buch kind
    mann frau zeit jahr welt land see berg tal tür für über öl ära übel öde ähre bär kühl müde
    früh böse schön grün rund hell dunkel klein lang kurz hoch tief rot blau gelb weiß
    fisch tisch rad ast gras nase hand fuß arm bein kopf ohr mund zahn bett sofa uhr
    licht feld wald wind regen sonne mond stern meer fluss brot milch käse obst ei salz zucker
  `).filter((w) => !w.includes('ß')),
  medium: split(`
    arbeit abend antwort apfel bahnhof beispiel bruder fenster frage freund garten gesicht
    geschichte himmel hunger kirche kuchen lehrer leben mädchen mittag morgen mutter nachbar
    nummer papier person problem schule schwester sprache stadt strasse stunde tasche vater
    wasser wetter woche wohnung zimmer zukunft ändern ärger äpfel ärmel öffnen östlich ölig
    über übung übrigens müssen können dürfen mögen würde wäre hätte möchte fühlen grüssen
    früher später schöner größer länger kürzer wärmer kälter jünger älter höflich fröhlich
    glücklich natürlich plötzlich nämlich gemütlich ungefähr schwierig wichtig richtig
    fertig zusammen vielleicht manchmal deshalb trotzdem während zwischen gegenüber
    brücke hütte mütze küche bücher häuser bäume hände füße zähne söhne töchter vögel
    lösung prüfung führung erklärung erfahrung meinung bedeutung entscheidung
  `).filter((w) => !w.includes('ß')),
  hard: split(`
    angelegenheit aufmerksamkeit ausschließlich bedauerlicherweise begründung beschäftigung
    bewährungshelfer donaudampfschifffahrt eichhörnchen eigentümlichkeit entschuldigung
    erdbeerkonfitüre fahrradschlüssel feuerwehrübung flüchtigkeitsfehler fortschrittlich
    gebührenpflichtig gegenüberstellung geschwindigkeit gesellschaftsfähig gewährleistung
    glühwürmchen grundstücksübertragung handschuhfach haushaltsführung herausforderung
    höchstwahrscheinlich kühlschrank lebensmittelgeschäft löwenzahn möglichkeit nachhaltigkeit
    öffentlichkeitsarbeit ölverschmutzung persönlichkeit quadratmeter qualitätsprüfung
    rechtsschutzversicherung rückwärtsgang schifffahrt schlüsselbund schmetterling
    schwärmerisch selbstständigkeit sprachübungen streichholzschächtelchen tschüss
    überraschung übersetzung überwachungskamera unabhängigkeit ungewöhnlich unverzüglich
    verantwortung vergnügungspark verkehrsmittel verschlüsselung völkerverständigung
    wahrscheinlichkeit wörterbuch zahnärztin zuckerwürfel zufälligerweise zusammenhängend
    zwiebelkuchen jugendherberge xylofon yachthafen quietschvergnügt bürokratie
  `).filter((w) => !w.includes('ß')),
}
