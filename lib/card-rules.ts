import type { Game, P } from "./engine";

type Rule = {
  kind: "Försvar" | "Sabotage" | "Kaos";
  short: string;
  description: string;
  when: string;
  target?: "motståndare" | "spelare" | "vinnare";
  phases?: string[];
};
const before = ["board", "shown"];
const early = "När spelplanen visas eller innan buzzern öppnar.";
const general =
  "På spelplanen, när frågan visas, under ett muntligt svar eller direkt efter bedömningen.";
export const rules: Record<string, Rule> = {
  Livlina: {
    kind: "Försvar",
    short: "Få 10 sekunder extra",
    description:
      "Lägg 10 sekunder till din pågående svarstid. Har du 3 sekunder kvar får du alltså 13 sekunder på dig.",
    when: "När du har svarsrätten och klockan fortfarande går.",
    phases: ["answering"],
  },
  Skatteverket: {
    kind: "Sabotage",
    short: "Ta 20 % av en frågevinst",
    description:
      "Du får en femtedel av motståndarens senaste positiva frågevinst. Vann personen 500 poäng flyttas 100 poäng till dig. Om minuspoäng är avstängt kan du högst ta det som finns kvar.",
    when: "När en motståndare har vunnit poäng på en fråga.",
    target: "motståndare",
  },
  "Diplomatisk immunitet": {
    kind: "Försvar",
    short: "Stoppa nästa sabotage",
    description:
      "Nästa sabotage som riktas direkt mot dig stoppas automatiskt. Skyddet förbrukas då. Det gäller inte effekter som drabbar hela spelplanen och ersätter ditt tidigare skydd.",
    when: general,
  },
  Jultomten: {
    kind: "Kaos",
    short: "Ge bort 500 och få 750 poäng",
    description:
      "Välj en annan spelare. Den personen får 500 poäng och du får 750. Ingen av er behöver betala något från sin egen poängsumma.",
    when: general,
    target: "spelare",
  },
  Kommunism: {
    kind: "Kaos",
    short: "Dela alla poäng lika",
    description:
      "Alla poäng läggs ihop och fördelas så jämnt som möjligt mellan spelarna eller lagen. Leder du kan du alltså förlora poäng. Eventuella restpoäng delas ut i spelarordning.",
    when: general,
  },
  Inflation: {
    kind: "Kaos",
    short: "Dubbla värdet i tre frågor",
    description:
      "Alla spelar om dubbla frågepoäng i tre frågor. Även vanliga poängavdrag fördubblas. Om en fråga redan visas räknas den som första frågan.",
    when: early,
    phases: before,
  },
  "Dubbelt eller inget": {
    kind: "Kaos",
    short: "Dubbla din egen risk",
    description:
      "Ditt vanliga poängutfall fördubblas på nästa fråga, eller den som redan visas. En fråga värd 300 kan ge dig 600 poäng eller kosta 600 om avdrag är aktiverat.",
    when: early,
    phases: before,
  },
  Ficktjuvarna: {
    kind: "Sabotage",
    short: "Stjäl ett hemligt kort",
    description:
      "Ett slumpmässigt oanvänt kort flyttas från motståndarens hand till din. Du får se vilket kort det blev först efter bytet. Om handen är tom kan du välja någon annan.",
    when: "När en motståndare har minst ett kort kvar.",
    target: "motståndare",
  },
  "Dålig täckning": {
    kind: "Kaos",
    short: "Fördröj andras buzzers",
    description:
      "Alla andra måste vänta mellan 1 och 3 sekunder efter att buzzern öppnat. Tiden lottas för varje spelare. Din egen buzzer påverkas inte.",
    when: early,
    phases: before,
  },
  Försäkringskassan: {
    kind: "Sabotage",
    short: "Ge en motståndare 5 sekunders väntetid",
    description:
      "En motståndare får vänta 5 sekunder efter att buzzern öppnat. Övriga kan trycka som vanligt. Fördröjningen gäller bara denna fråga.",
    when: early,
    phases: before,
    target: "motståndare",
  },
  "Jag skojade bara": {
    kind: "Försvar",
    short: "Få tillbaka ditt avdrag",
    description:
      "Du får tillbaka poängen som nyss drogs för ditt felaktiga svar. Svaret räknas fortfarande som fel och du får ingen ny svarschans.",
    when: "Direkt efter ditt felaktiga svar, innan spelet går vidare.",
    phases: ["wrong"],
  },
  "Fientligt övertagande": {
    kind: "Sabotage",
    short: "Ta över svarsrätten",
    description:
      "Du tar över från den som just nu ska svara. Klockan fortsätter där den är och du ansvarar för svaret. Du kan inte ta över om du redan är utslagen ur frågan.",
    when: "Medan någon annan har svarsrätten, före bedömningen.",
    phases: ["answering"],
  },
  "Retur till avsändaren": {
    kind: "Försvar",
    short: "Skicka tillbaka ett sabotage",
    description:
      "Nästa riktade sabotage mot dig vänds mot den som spelade kortet. Därefter är skyddet förbrukat. Det ersätter ditt tidigare skydd och kan inte starta en kedja av returer.",
    when: general,
  },
  Statskupp: {
    kind: "Kaos",
    short: "Välj nästa ruta",
    description:
      "Ditt namn visas på TV:n. Säg vilken kategori och poängnivå du vill spela så öppnar spelledaren rutan åt dig. Alla kan fortfarande tävla om svaret.",
    when: "När spelplanen visas, innan en ruta väljs.",
    phases: ["board"],
  },
  Ångerrätt: {
    kind: "Försvar",
    short: "Skippa frågan utan poäng",
    description:
      "Den visade frågan räknas som använd och spelplanen kommer tillbaka. Ingen får poäng eller avdrag. Spelledaren kan sedan välja en annan ruta.",
    when: "När frågan visas, innan svaren öppnas.",
    phases: ["shown"],
  },
  "Ring en vän": {
    kind: "Försvar",
    short: "Be någon om hjälp",
    description:
      "Välj en annan spelare att rådgöra med högt i rummet. TV:n visar vem som hjälper dig. Du behåller svarsrätten, poängrisken och din återstående tid.",
    when: "När det är din tur att svara muntligt.",
    phases: ["answering"],
    target: "spelare",
  },
  "Håll käften": {
    kind: "Sabotage",
    short: "Stäng av en buzzer",
    description:
      "Den valda motståndaren kan inte buzza på den aktuella eller kommande frågan. Spärren upphör när frågan avslutas och påverkar inte andra spelare.",
    when: early,
    phases: before,
    target: "motståndare",
  },
  Överklagan: {
    kind: "Sabotage",
    short: "Kräv en följdfråga",
    description:
      "Den som just svarade rätt måste klara en muntlig följdfråga från spelledaren. Ett rätt svar räddar vinsten. Vid fel dras frågevinsten tillbaka.",
    when: "Direkt efter en motståndares rätta svar, före facit.",
    phases: ["right"],
    target: "vinnare",
  },
};

export function targets(g: Game, me: P, rule: Rule) {
  return g.players.filter(
    (x) =>
      x.id !== me.id &&
      (rule.target === "spelare" || !g.teams || x.team !== me.team) &&
      (rule.target !== "vinnare" || x.id === g.winner),
  );
}
export function blocked(g: Game, me: P, name: string, now: number) {
  const rule = rules[name];
  if (!rule) return "Kortet är inte tillgängligt.";
  if (g.paused) return "Spelet är pausat.";
  if (me.locked) return "Spelledaren har låst din handkontroll.";
  if (g.requests.some((x) => x.owner === me.id))
    return "Du väntar på spelledarens godkännande.";
  if (g.phase === "lobby") return "Du kan spela kort när spelet har startat.";
  if (
    !(
      rule.phases || ["board", "shown", "answering", "wrong", "right"]
    ).includes(g.phase)
  )
    return "Kortet kan inte användas i det här spelmomentet.";
  if (rule.target && !targets(g, me, rule).length)
    return "Det finns ingen att välja just nu.";
  if (["Livlina", "Ring en vän"].includes(name) && g.winner !== me.id)
    return "Du behöver ha svarsrätten.";
  if (name === "Livlina" && g.deadline <= now) return "Svarstiden är slut.";
  if (
    name === "Fientligt övertagande" &&
    (g.winner === me.id || g.out.includes(me.id))
  )
    return "Du kan inte ta över den här frågan.";
  if (name === "Överklagan" && g.appeal) return "En överklagan pågår redan.";
  if (name === "Jag skojade bara" && (g.winner !== me.id || me.last >= 0))
    return "Du har inget avdrag att få tillbaka.";
  if (name === "Dubbelt eller inget" && me.double)
    return "Din insats är redan dubblerad.";
  if (
    (name === "Diplomatisk immunitet" && me.shield === "Immun") ||
    (name === "Retur till avsändaren" && me.shield === "Retur")
  )
    return "Du har redan det här skyddet.";
  return "";
}
