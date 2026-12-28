import { extras } from "./extra";
export type Q = {
  id: string;
  c: string;
  q: string;
  a: string;
  v: number;
  type: string;
  options?: string;
  mode?: string;
  unit?: string;
  tolerance?: number;
  seconds?: number;
  notes?: string;
  alternatives?: string;
  fact?: string;
  source?: string;
  off?: boolean;
};
export const types = [
  "Buzzer",
  "Fritext",
  "Närmast",
  "Flerval",
  "Sant eller falskt",
  "Majoritet",
  "Rangordna",
  "Bild",
  "Ljud",
  "Video",
  "Vad händer sen?",
  "Duell",
  "Reaktion",
  "Bluff",
  "Rita",
  "Karta",
];
export const seed: Q[] = [];
const add = (
  c: string,
  q: string,
  a: string,
  i: number,
  type = "Buzzer",
  options = "",
) =>
  seed.push({
    id: "s" + seed.length,
    c,
    q,
    a,
    type,
    options,
    v: 100 * ((i % 5) + 1),
  });
const groups = [
  [
    "Förklara katastrofalt",
    "Ett kylskåp fast för hela lägenheten|Luftkonditionering",
    "Personlig regnskog med avlopp|Dusch",
    "En mycket långsam hiss som du får gå i själv|Trappa",
    "En horisontell hiss för resväskor på flygplatsen|Bagageband",
    "En kyrkogård för idéer med spiralrygg och linjer|Anteckningsblock",
    "Handhållen miniatyrstorm för blött hår|Hårtork",
    "Träpinne med tusentals dåliga hårdagar som städar golv|Kvast",
    "Uppblåsbar räddningsring för bilens ansikte vid krock|Krockkudde",
    "En mekanisk mygga som syr ihop papper med metall|Häftapparat",
    "Ett fängelse för bröd med automatisk katapult|Brödrost",
  ],
  [
    "Saker pappa säger",
    "Det finns inget dåligt väder, bara …|Dåliga kläder",
    "Finns det hjärterum så finns det …|Stjärterum",
    "Man ska inte ropa hej förrän …|Man är över bäcken",
    "Den som spar …|Han har",
    "Det som göms i snö …|Kommer fram i tö",
    "Borta bra men …|Hemma bäst",
    "Efter regn kommer …|Solsken",
    "Många bäckar små …|Gör en stor å",
    "Som man bäddar …|Får man ligga",
    "Man ska inte sälja skinnet förrän …|Björnen är skjuten",
  ],
  [
    "En ska bort",
    "Röd, blå, stol, gul|Stol – ingen färg",
    "Maj, juni, tisdag, april|Tisdag – ingen månad",
    "4, 9, 15, 25. Leta kvadrattal.|15",
    "Radar, rotor, kajak, motor. Läs baklänges.|Motor",
    "3, 5, 7, 9, 11. Leta primtal.|9",
    "Katt, hund, bil, häst|Bil – inget djur",
    "Mars, maj, måndag, april|Måndag – ingen månad",
    "2, 4, 8, 14, 16. Leta tvåpotenser.|14",
    "12, 21, 33, 42. Leta siffersumma.|33",
    "1, 8, 27, 49, 64. Leta kubiktal.|49",
  ],
  [
    "Högst oklart",
    "Vad blir blötare ju mer det torkar?|En handduk",
    "Vilken månad har minst 28 dagar?|Alla",
    "Du kör om tvåan. Vilken plats har du?|Andra",
    "Två pappor och två söner delar på tre bullar och får en var. Hur?|Farfar, pappa och son",
    "Fem maskiner gör fem prylar på fem minuter. Hur lång tid tar 100 prylar med 100 likadana maskiner?|Fem minuter",
    "Vad har tänder men kan inte tugga och reder ut hår?|Kam",
    "Hur många ägg kan du lägga i en tom korg innan den inte är tom?|Ett",
    "En bonde har 17 får. Alla utom nio springer bort. Hur många är kvar?|9",
    "Ett slagträ och en boll kostar 110 kr. Träet kostar 100 kr mer. Bollen?|5 kr",
    "En damm täcks på 30 dagar av näckrosor som fördubblas dagligen. När är halva täckt?|Dag 29",
  ],
  [
    "Julkaos",
    "Vad heter tomtens rödnästa ren?|Rudolf",
    "Vad gömmer man traditionellt i julgröten?|En mandel",
    "Vilken dag kommer direkt efter juldagen?|Annandag jul",
    "Tomte minus sista bokstaven. Vilket ord beskriver ett glas efter sista klunken?|Tomt",
    "Tomten delar ut 1, 2, 4, 8 paket och fortsätter dubbla. Totalt efter sju stopp?|127",
    "Vad brukar man klä med kulor och glitter till jul?|Granen",
    "Vad heter dagen före julafton i uttrycket ”dagen före …”?|Dopparedagen",
    "Tre nissar slår in fyra paket var. Var tredje får rosett. Hur många rosetter?|4",
    "Fyra adventsljus brinner ett i taget i 45 minuter var. Hur många timmar totalt?|3",
    "Sex gäster skålar en gång med varje annan gäst. Antal klirr?|15",
  ],
  [
    "Pinsamt lätt",
    "Vilket tal kommer efter 99?|100",
    "Hur många minuter är en och en halv timme?|90",
    "Vilken bokstav kommer efter Å i svenska alfabetet?|Ä",
    "Hur många hörn har tre separata kuber totalt?|24",
    "Vad är hälften av en fjärdedel av 200?|25",
    "Vilken färg har en mogen citron normalt?|Gul",
    "Vilken veckodag kommer två dagar efter fredag?|Söndag",
    "Vad är en tredjedel av 81?|27",
    "Hur många månader har exakt 30 dagar?|4",
    "Hur många gånger förekommer siffran 9 i talen 1 till 100?|20",
  ],
];
for (const [c, ...items] of groups)
  items.forEach((s, i) => {
    const [q, a] = s.split("|");
    add(c, q, a, i);
  });
const people = [
  "glömmer sin egen födelsedag",
  "skulle köpa en luftgitarr",
  "klarar sig längst utan internet",
  "äter efterrätten först",
  "skulle starta en sekt av misstag",
  "tar längst tid på sig att välja pizza",
  "skulle överleva på en öde ö",
  "vinner en diskussion med en GPS",
  "somnar under finalen",
  "kan prata sig ur en parkeringsbot",
];
people.forEach((s, i) =>
  add(
    "Majoriteten bestämmer",
    "Vem " + s + "?",
    "Flest röster",
    i,
    "Majoritet",
  ),
);
for (let i = 0; i < 10; i++) {
  const n = i + 3,
    m = i + 7;
  add(
    "Närmast vinner",
    "Hur många sekunder är " + n + " timmar och " + m + " minuter?",
    String(3600 * n + 60 * m),
    i,
    "Närmast",
  );
  add(
    "Vad kostar skiten?",
    "På vår låtsasrea kostar " +
      n +
      " pizzor " +
      n * m * 10 +
      " kr. Vad kostar " +
      (m + 1) +
      " pizzor i samma takt?",
    String(m * 10 * (m + 1)),
    i,
    "Närmast",
  );
  add(
    "Sant eller rent påhitt?",
    n + " gånger " + m + " är " + (n * m + (i % 3 === 0 ? 1 : 0)) + ".",
    i % 3 === 0 ? "Falskt" : "Sant",
    i,
    "Sant eller falskt",
  );
  add(
    "Rita och gissa",
    "Vad föreställer bilden?",
    [
      "Robot",
      "Ubåt",
      "Kanelbulle",
      "Tandläkare",
      "Semesterångest",
      "Gran",
      "Vulkan",
      "Paraply",
      "Baksmälla",
      "Tidsmaskin",
    ][i],
    i,
    "Rita",
  );
}

extras(seed);
