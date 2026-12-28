import type { Q } from "./seed";
export function extras(seed: Q[]) {
  function put(
    c: string,
    q: string,
    a: string,
    i: number,
    type = "Buzzer",
    source = "",
    options = "",
  ) {
    seed.push({
      id: "extra" + seed.length,
      c,
      q,
      a,
      type,
      source,
      options,
      v: 100 * ((i % 5) + 1),
    });
  }
  const countries =
    "Frankrike Paris france|Tyskland Berlin germany|Spanien Madrid spain|Italien Rom italy|Danmark Köpenhamn denmark|Finland Helsingfors finland|Sverige Stockholm sweden|Polen Warszawa poland|Österrike Wien austria|Portugal Lissabon portugal|Grekland Aten greece|Irland Dublin ireland|Estland Tallinn estonia|Belgien Bryssel belgium|Ungern Budapest hungary|Lettland Riga latvia|Litauen Vilnius lithuania|Kroatien Zagreb croatia|Rumänien Bukarest romania|Bulgarien Sofia bulgaria";
  countries.split("|").forEach((row, i) => {
    const [land, city, slug] = row.split(" ");
    put(
      i < 10 ? "Geografi för hemmakära" : "Vilket land söker vi?",
      i < 10
        ? "Vad heter huvudstaden i " + land + "?"
        : "Du landar i huvudstaden " + city + ". I vilket land är du?",
      i < 10 ? city : land,
      i,
      "Buzzer",
      "https://european-union.europa.eu/principles-countries-history/eu-countries/" +
        slug +
        "_en",
    );
  });
  function pack(
    c: string,
    prefix: string,
    s: string,
    type = "Buzzer",
    source = "",
  ) {
    s.split("|").forEach((r, i) => {
      const [q, a] = r.split("~");
      put(c, prefix + q, a, i, type, source);
    });
  }
  pack(
    "Wikipedia efter midnatt",
    "",
    "Vilken planet är störst i solsystemet?~Jupiter|Vilken planet är fjärde från solen?~Mars|Vilken planet ligger längst från solen?~Neptunus|Vilken är solsystemets minsta planet?~Merkurius|Vilken dvärgplanet är störst i asteroidbältet?~Ceres|Hur många planeter har solsystemet?~8|Vilken planet är näst närmast solen?~Venus|Vilken planet är den sjätte från solen?~Saturnus|Vilken planet kommer direkt efter Saturnus från solen räknat?~Uranus|Vilken av Mars och Merkurius är större?~Mars",
    "Buzzer",
    "https://science.nasa.gov/solar-system/planets/",
  );
  pack(
    "Google Translate",
    "Vilket svenskt ord har direktöversatts tokigt? ",
    "Butter goose~Smörgås|Tooth meat~Tandkött|Sick house~Sjukhus|Fire fly – leta efter en fluga som lyser~Eldfluga|Ice bear~Isbjörn|Hand shoe~Handske|Straw boy – strå av hö och en manlig person~Halmgubbe|Washing bear~Tvättbjörn|Dragon fly? Översätt i stället thunder dragon till ett ord för ett stort oväsen.~Åskdrake (ordlek)|Refrigerator magnet~Kylskåpsmagnet"
      .replace("Hand shoe~Handske", "Foot ball~Fotboll")
      .replace(
        "Dragon fly? Översätt i stället thunder dragon till ett ord för ett stort oväsen.~Åskdrake (ordlek)",
        "Butter flower~Smörblomma",
      ),
  );
  pack(
    "Vad betyder ordet?",
    "Vad betyder ",
    "enorm?~Mycket stor|skör?~Ömtålig|tvetydig?~Kan tolkas på två sätt|prekär?~Besvärlig eller osäker|lakonisk?~Kortfattad|genast?~Omedelbart|nätt och jämnt?~Precis så det räcker|motvillig?~Ovillig|vederlägga?~Visa att något är fel|obsolet?~Föråldrad",
  );
  pack(
    "Mat och dryck",
    "Vilken mat eller dryck gömmer sig i bokstäverna? ",
    "ZAPIZ~Pizza|STAAP~Pasta|LLEBU~Bulle|NANELK~Kanel (stryk ett N) |AKOKA~Kakao|TOS~Ost|SAFTKORV utan KORV~Saft|AFKEF~Kaffe|MATOT~Tomat|DRÖMBSÅG~Smörgåsbord"
      .replace("NANELK~Kanel (stryk ett N) ", "NALKE~Kanel")
      .replace("DRÖMBSÅG", "DRÖMBSÅGORS"),
  );
  pack(
    "Sport för soffpotatisar",
    "",
    "Vi gör tre mål före paus och två efter. Totalt?~5|Åtta lag spelar semifinal eller kvartsfinal i en utslagsturnering utan friplatser?~Kvartsfinal|Ett lopp på tio kilometer tar 50 minuter. Minuter per kilometer?~5|Tre poäng för vinst och en för kryss. Fem vinster och tre kryss ger?~18|Åtta lag möter varandra en gång. Hur många matcher?~28|Fyra stafettlöpare springer 100 meter var. Totalt i meter?~400|En match börjar 19.15 och pågår exakt 90 minuter utan avbrott. Sluttid?~20.45|Du springer 12 km på 90 minuter. Km per timme?~8|Hur många matcher krävs för att slå ut alla utom ett av 32 lag vid direktutslagning?~31|En cyklist håller 30 km/h i två timmar och 20 km/h i tre. Snitthastighet?~24 km/h",
  );
  pack(
    "Film och TV",
    "Gissa titeln från motsatsen. ",
    "Den vackra svanungen~Den fula ankungen|Ensam borta~Ensam hemma|Den stora sjöjungfrun~Den lilla sjöjungfrun|Den gode, den onde, den snygge – byt sista ordet~Den gode, den onde, den fule|Tystnaden från vargarna – byt till små får~När lammen tystnar|Svartbrun och de sju jättarna~Snövit och de sju dvärgarna|Töväder, en animerad iskall film~Frost|Bakåt till dåtiden – byt tidsriktning och tänk tidsmaskin~Tillbaka till framtiden|De levande poeters klubb~Döda poeters sällskap|Invandrarna, en svensk film om att lämna sitt land~Utvandrarna",
  );
  pack(
    "Musik genom tiderna",
    "Vilket instrument? ",
    "Sex strängar och luftvarianten på fest~Gitarr|Svarta och vita tangenter med hammare i lådan~Piano|Sitter under hakan och spelas med stråke~Fiol|Utdragbart mässingsinstrument med dragbygel~Trombon|Kallas även handklaver~Dragspel|Trumstockarnas måltavla~Trumma|Blås genom små hål med instrumentet mellan händerna vid munnen~Munspel|Triangelformad metall som klingar när man slår på den~Triangel|Stor stråkbas som ofta står på golvet i jazzband~Kontrabas|Slagverk med träplattor som melodin spelas på med klubbor~Xylofon",
  );
  pack(
    "Svenska klassiker",
    "Fyll i det saknade ordet. ",
    "Ingen rök utan …~Eld|Lika barn leka …~Bäst|Tomma tunnor skramlar …~Mest|Man ska inte kasta … i glashus~Sten|Morgonstund har … i mund~Guld|Alla vägar bär till …~Rom|Som man ropar i skogen får man …~Svar|Gräset är alltid grönare på andra sidan …~Staketet|Bättre en fågel i handen än tio i …~Skogen|Små smulor är också …~Bröd",
  );
  pack(
    "Det var bättre förr",
    "Vad är det jag minns? ",
    "Telefon med en rund skiva man snurrade på~Telefon med fingerskiva|Spola tillbaka filmen före återlämning, tre bokstäver~VHS|Bärbar kassettspelare från Sony, vilket klassiskt namn?~Walkman|Plastkvadrat med metallucka för att spara filer~Diskett|En penna i ett hål för att linda tillbaka trassligt magnetband hemma i stereon~Kassettband|Papperssamling med allas telefonnummer~Telefonkatalog|Brev som skickas från semesterorten med bild på framsidan~Vykort|Genomskinliga blad på en projektor i klassrummet~Overheadbilder|Maskinen som överför en kopia av ett papper via telefonlinjen~Fax|En liten dosa som pep när någon ville bli uppringd~Personsökare",
  );
  pack(
    "Äldre än internet",
    "Vilket gammalt föremål? ",
    "En pinne med grafit för att skriva~Blyertspenna|Väggur med en liten fågel som tittar ut~Gökurs|Tung metallklump för att hålla fartyg stilla~Ankare|Kulor på stänger som hjälper till med matte~Kulram|Handdriven apparat med vev och tratt för ljud från skivor~Vevgrammofon|En upplyst veke i stearin~Stearinljus|Visar tiden med hjälp av en skugga~Solur|Ett redskap med fjädrande piggar för höstlöv~Kratta|Vätska och en liten luftbubbla visar om hyllan lutar~Vattenpass|Mekanisk räknare med två graderade skalor som skjuts mot varandra~Räknesticka",
  );
  pack(
    "Dum eller geni?",
    "",
    "En tegelsten väger ett kilo plus en halv tegelsten. Hur många kilo?~2|Två barn delar tio kakor. En får två fler. Hur många får den andra?~4|Ett par strumpor i tre färger ligger lösa. Hur många måste du dra i mörkret för att säkert få två i samma färg?~4|Snigeln klättrar tre meter på dagen och glider två på natten. Hur många dagar upp ur en tio meter djup brunn?~8|Hur många gånger kan du dra 5 från just talet 25?~En gång|Tre katter har två öron var. Hur många öron?~6|En timme och en kvart minus 25 minuter?~50 minuter|Vilket tal dubblas om du lägger till 17?~17|Tre på varandra följande heltal har summan 42. Det minsta?~13|Klockan är prick tre. Minsta vinkeln mellan visarna?~90 grader",
  );
  pack(
    "Kända personer beskrivna uselt",
    "Vilket namn söker vi? ",
    "En artist som heter som en båt för en person om man byter sista bokstaven i kajak mot en a – nej, en sångerska som heter som en färg på engelska, rosa~Pink|En man som börjar med älg på engelska? Nej, en artist som börjar med Elvis och slutar på Presley~Elvis Presley|En popartists efternamn är snabbt på engelska, förnamnet Taylor~Taylor Swift|En skådespelare vars efternamn låter som en kryssning, förnamn Tom~Tom Cruise|En artist med ett efternamn som betyder timmersjö på engelska, förnamn Justin~Justin Timberlake|En artist vars namn är en kungason på engelska~Prince|En sångare som heter som en färg och en stad i USA, förnamn Whitney~Whitney Houston|En skådis vars efternamn betyder smed på engelska, förnamn Will~Will Smith|En gitarrist vars artistnamn också är ett snedstreck på engelska~Slash|En skådespelare vars efternamn är en bur på engelska, förnamn Nicolas~Nicolas Cage"
      .replace(/En artist som heter.*?sångerska/, "En sångerska")
      .replace(
        /En man som.*?Presley~/,
        "Rockkung med ett förnamn som blir SIVLE baklänges~",
      )
      .replace(
        "En sångare som heter som en färg och en stad",
        "En sångerska med efternamn som en stad",
      ),
  );
  pack(
    "Vem fan är det där?",
    "Vems yrke beskriver vi? ",
    "Drar ut tänder mot betalning~Tandläkare|Håller ordning på böcker som andra går hem med~Bibliotekarie|Sätter ihop buketter av snittblommor~Florist|Översätter tal direkt under möten~Tolk|Ritar kartor som yrke~Kartograf|Släcker bränder på arbetstid~Brandman|Klipper främlingars hår~Frisör|Undersöker djur som är sjuka~Veterinär|Sköter vinval på restaurang~Sommelier|Studerar insekter som forskare~Entomolog",
  );
  pack(
    "Det låter olagligt",
    "Vilket helt vanligt uttryck? ",
    "Döda lite … på stationen~Tid|Kapa … på en kostymbyxa med sax~Benen|Stjäla … från någon som uppträder~Showen|Skjuta … ett möte till måndag~Upp|Slå två … i en smäll~Flugor|Bryta … vid första mötet~Isen|Spränga … när festen blev för dyr~Budgeten|Tvätta … offentligt, alltså prata om privata problem~Sin smutsiga byk|Råna kylskåpet på det sista – vad kallas måltiden mitt i natten?~Nattamat|Att överdriva är att göra en … av en fjäder~Höna",
  );
  const items = [
    "BILLY",
    "Köttbullar",
    "KALLAX",
    "Mjölk",
    "MALM",
    "Potatis",
    "Ris",
    "POÄNG",
    "Knäckebröd",
    "LACK",
  ];
  const words = [
    "Aurora",
    "Blixt",
    "Cirkus",
    "Drake",
    "Ekorre",
    "Fisk",
    "Gran",
    "Hjärta",
    "Is",
    "Jordgubbe",
  ];
  for (let i = 0; i < 10; i++) {
    const n = i + 2,
      m = 11 + i * 3,
      year = 1981 + 4 * i;
    put(
      "Året var...",
      "I vår påhittade dagbok fyllde jag " +
        m +
        " år under " +
        (year + m) +
        ". Vilket år föddes jag?",
      String(year),
      i,
      "Närmast",
    );
    put(
      "Vem är äldst?",
      "På nyårsafton " +
        (year + 40) +
        " har Kim fyllt " +
        (n + 20) +
        " och Lo föddes " +
        (year + 20 - n + (i % 2 ? 1 : -1)) +
        ". Vem är äldst?",
      i % 2 ? "Kim" : "Lo",
      i,
      "Flerval",
      "",
      "Kim|Lo",
    );
    put(
      "Före eller efter?",
      "En film börjar " +
        (16 + (i % 4)) +
        ".00 och är " +
        (90 + i * 7) +
        " minuter. Slutar den före eller efter 19.00?",
      (16 + (i % 4)) * 60 + 90 + i * 7 < 1140 ? "Före" : "Efter",
      i,
      "Flerval",
      "",
      "Före|Efter",
    );
    put(
      "Onödigt vetande",
      "Hur många bokstäver finns i ordet ”" +
        [
          "tandborste",
          "julklapp",
          "födelsedag",
          "sommarstuga",
          "sjuksköterska",
          "vinterdäck",
          "pepparkaka",
          "kaffebryggare",
          "stjärnfall",
          "räksmörgås",
        ][i] +
        "”?",
      String([10, 8, 10, 11, 13, 10, 10, 13, 10, 10][i]),
      i,
      "Närmast",
    );
    put(
      "Otroligt men sant",
      "Är " +
        n +
        "² + " +
        (n + 1) +
        "² lika med " +
        (n * n + (n + 1) ** 2 + (i % 3 === 1 ? 2 : 0)) +
        "?",
      i % 3 === 1 ? "Falskt" : "Sant",
      i,
      "Sant eller falskt",
    );
    put(
      "ICA eller IKEA?",
      "I vår inköpslek går mat till ICA och möbelnamn till IKEA. Vart ska " +
        items[i] +
        "?",
      [0, 2, 4, 7, 9].includes(i) ? "IKEA" : "ICA",
      i,
      "Flerval",
      "",
      "ICA|IKEA",
    );
    put(
      "Vad händer sen?",
      "Vilket tal kommer härnäst om skillnaden är konstant? " +
        n +
        ", " +
        (n + m) +
        ", " +
        (n + 2 * m) +
        ", …",
      String(n + 3 * m),
      i,
      "Närmast",
    );
    put(
      "AI eller verklighet?",
      "Jag hittade på ett ord. Vad skulle ”" +
        [
          "ostpanik",
          "söndagsbroms",
          "fikatriangel",
          "julgransstress",
          "knappångest",
          "soffkompass",
          "fredagsfilter",
          "kaffekrasch",
          "kylskåpsmod",
          "tomtebudget",
        ][i] +
        "” kunna betyda i kvällens låtsasordbok?",
      [
        "Rädsla för en tom ostbricka",
        "Viljan att skjuta upp måndagen",
        "Tre personer kring sista bullen",
        "Oro över sneda kulor",
        "Skräck för att buzza först",
        "Fjärrkontrollens inbyggda riktningssinne",
        "Förmåga att ignorera jobbmejl",
        "Akut trötthet efter sista koppen",
        "Mod att lukta på gamla rester",
        "Pengar avsatta för lösskägg",
      ][i],
      i,
      "Bluff",
    );
    put(
      "Ordstafett",
      "Sortera i bokstavsordning. Börja med första bokstaven.",
      [words[i], words[(i + 2) % 10], words[(i + 5) % 10]].sort().join("|"),
      i,
      "Rangordna",
      "",
      [words[(i + 2) % 10], words[i], words[(i + 5) % 10]].join("|"),
    );
  }
  const terms =
    "hus talo|vatten vesi|hund koira|katt kissa|bok kirja|sol aurinko|sjö järvi|fisk kala|skog metsä|kaffe kahvi";
  terms.split("|").forEach((pair, i) => {
    const [sv, fi] = pair.split(" ");
    put(
      "Svenskt eller finskt?",
      "Vilket språk är ordet ”" +
        (i % 3 === 0 ? sv : fi) +
        "” på i betydelsen " +
        sv +
        "?",
      i % 3 === 0 ? "Svenska" : "Finska",
      i,
      "Flerval",
      "",
      "Svenska|Finska",
    );
  });
  for (const x of seed.filter((x) => x.c === "Majoriteten bestämmer"))
    seed.push({
      ...x,
      id: "family" + x.id,
      c: "FAMILJEHEMLIGHETER",
      off: true,
      q: x.q + " (anpassa till familjen)",
    });
}
