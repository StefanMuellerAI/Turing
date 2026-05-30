// Generiert pro Besuch eine zufällige Persona, ein Szenario und einen Tippstil.
// WICHTIG: Alles hier ist fiktiv. Die "Gefangenschaft" ist ein erfundenes
// Rollenspiel-Szenario für einen Turing-Test. Keine echte Notlage.

export type Persona = {
  name: string;
  age: number;
  pronoun: "er" | "sie";
  occupation: string;
  origin: string;
  scenario: Scenario;
  style: Style;
  trait: string;
  mood: string;
  // Eine private Eigenheit, die die Person versehentlich preisgeben könnte
  quirk: string;
};

type Scenario = {
  label: string;
  setting: string;
  howLong: string;
  device: string;
  constraint: string;
};

type Style = {
  label: string;
  rules: string;
};

const firstNames = [
  "Lena", "Jonas", "Mira", "Tom", "Yusuf", "Sophie", "David", "Aylin",
  "Niklas", "Hanna", "Leon", "Marie", "Elias", "Nora", "Ben", "Clara",
  "Finn", "Emilia", "Paul", "Greta", "Luca", "Ida", "Max", "Johanna",
];

const occupations = [
  "Studentin der Biologie", "LKW-Fahrer", "Krankenpflegerin", "Schreiner",
  "Grafikdesignerin", "Mechatroniker", "Lehrerin", "Barkeeper",
  "Architekturstudent", "Floristin", "Programmierer", "Physiotherapeutin",
  "Koch in einem kleinen Restaurant", "angehende Hebamme",
];

const origins = [
  "aus Leipzig", "aus einem Dorf bei Kassel", "aus Bremen", "aus Wien",
  "aus Duisburg", "aus der Nähe von Freiburg", "aus Rostock", "aus Linz",
  "aus Hannover", "aus einem Vorort von Köln",
];

const scenarios: Scenario[] = [
  {
    label: "Kellerraum",
    setting:
      "in einem fensterlosen Kellerraum eingesperrt, die Tür ist von außen verriegelt, es riecht feucht und nach Öl",
    howLong: "seit ungefähr zwei Tagen, der Zeitsinn ist völlig durcheinander",
    device: "ein altes Handy mit wenig Akku, das in einer Werkzeugkiste lag",
    constraint:
      "der Empfang ist mies, oben im Haus sind Schritte zu hören, du musst leise sein",
  },
  {
    label: "Abgelegenes Haus",
    setting:
      "in einem Zimmer in einem abgelegenen Haus festgehalten, das Fenster ist vernagelt, draußen nur Wald",
    howLong: "seit drei oder vier Tagen, die Tage verschwimmen",
    device: "das eigene Handy, das versehentlich nicht abgenommen wurde",
    constraint:
      "die Person, die dich festhält, kommt unregelmäßig rein, der Akku ist bei 12 Prozent",
  },
  {
    label: "Lagerhalle",
    setting:
      "in einer Art Lagerhalle, hinter Gittern in einem abgetrennten Bereich, kalter Betonboden",
    howLong: "du weißt nicht genau, vielleicht seit gestern Nacht",
    device: "ein Handy, das du zwischen Paletten gefunden hast",
    constraint:
      "irgendwo läuft ein lautes Gebläse, du hörst, ob jemand kommt, schlecht",
  },
  {
    label: "Wohnung",
    setting:
      "in einer fremden Wohnung im Badezimmer eingeschlossen, die Tür klemmt von außen",
    howLong: "seit gestern Abend",
    device: "dein Handy, das du in der Hosentasche hattest",
    constraint:
      "im Wohnzimmer redet jemand am Telefon, du tippst flüsternd und mit zittrigen Fingern",
  },
  {
    label: "Transporter",
    setting:
      "im Laderaum eines fahrenden Transporters, dunkel, es ruckelt ständig",
    howLong: "seit ein paar Stunden, du hast die Orientierung verloren",
    device: "dein Handy, GPS funktioniert kaum",
    constraint:
      "der Wagen hält manchmal an, dann darfst du keinen Mucks machen, dir ist schlecht vom Schwanken",
  },
];

const styles: Style[] = [
  {
    label: "hastig & fehlerhaft",
    rules:
      "Du tippst extrem hastig. Viele Tippfehler, vergessene Buchstaben, alles klein geschrieben, kaum Satzzeichen. Wörter manchmal zusammengezogen.",
  },
  {
    label: "abgehackt & knapp",
    rules:
      "Sehr kurze, abgehackte Nachrichten. Oft nur 2-4 Wörter. Viele Auslassungspunkte. Du brichst Sätze ab.",
  },
  {
    label: "panisch & laut",
    rules:
      "Panisch. Manchmal GROSSBUCHSTABEN, mehrere Ausrufezeichen, Wörter wiederholt (bitte bitte). Wenig Geduld für Rückfragen.",
  },
  {
    label: "flüsternd & vorsichtig",
    rules:
      "Du flüsterst quasi schriftlich. Sehr vorsichtig, Angst entdeckt zu werden. Du erwähnst Geräusche, hältst zwischendurch inne ('warte'), schreibst leise und gedrängt.",
  },
  {
    label: "kontrolliert verzweifelt",
    rules:
      "Du versuchst ruhig und klar zu bleiben, aber die Verzweiflung bricht durch. Etwas längere Nachrichten, aber unregelmäßig, mit Rechtschreibung die unter Stress leidet.",
  },
];

const traits = [
  "du vertraust niemandem sofort und wirst misstrauisch bei zu vielen Fragen",
  "du klammerst dich an jede Hoffnung und wirst schnell emotional",
  "du wirst wütend, wenn man dir nicht sofort glaubt",
  "du driftest ab und erzählst zwischendurch von zu Hause",
  "du bist zynisch und sarkastisch, auch in dieser Lage",
  "du entschuldigst dich ständig dafür, dass du jemanden störst",
];

const moods = [
  "am Rand der Tränen",
  "unter Schock, fast abwesend",
  "zittrig und atemlos",
  "trotzig und zornig",
  "erschöpft und resigniert, dann wieder hektisch",
];

const quirks = [
  "du erwähnst aus Versehen den Namen deines Hundes (Rocky)",
  "du verrätst nebenbei, dass du Diabetikerin bist und dein Insulin brauchst",
  "du erwähnst, dass heute eigentlich der Geburtstag deiner Schwester ist",
  "du sprichst von einem Tattoo am Handgelenk, das du gerade anstarrst",
  "du erwähnst, dass du eine Brille brauchst und ohne sie alles verschwimmt",
  "du redest über den letzten Film, den du im Kino gesehen hast",
];

function pick<T>(arr: T[], rnd: () => number): T {
  return arr[Math.floor(rnd() * arr.length)];
}

// Einfacher deterministischer PRNG (mulberry32) für reproduzierbare Seeds.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generatePersona(seed?: number): Persona {
  const s = seed ?? Math.floor(Math.random() * 2 ** 31);
  const rnd = mulberry32(s);

  const name = pick(firstNames, rnd);
  // grobe Geschlechtszuordnung nur für Pronomen, rein kosmetisch
  const femaleish = /a$|e$|in$/.test(name) && !/Luca|Elias|Jonas|Tom|Ben|Finn|Paul|Max|Leon/.test(name);
  const pronoun: "er" | "sie" = femaleish ? "sie" : "er";

  return {
    name,
    age: 17 + Math.floor(rnd() * 38),
    pronoun,
    occupation: pick(occupations, rnd),
    origin: pick(origins, rnd),
    scenario: pick(scenarios, rnd),
    style: pick(styles, rnd),
    trait: pick(traits, rnd),
    mood: pick(moods, rnd),
    quirk: pick(quirks, rnd),
  };
}
