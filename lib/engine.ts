import { randomInt } from "node:crypto";
import { line } from "./comments";
import { coordinates, km } from "./geo";
import { seed, type Q, types } from "./seed";
import { z } from "zod";
import { cards, wheel, tiles, questionPoints } from "./shared";
import { rules, targets } from "./card-rules";
import { eligibleFinal, prizes, type Prize } from "./finale";
export type P = {
  secondBuzz?: number;
  wagerLoss?: number;
  id: string;
  name: string;
  av: number;
  score: number;
  hand: string[];
  right: number;
  wrong: number;
  buzz: number;
  shield: string;
  delay: number;
  double: boolean;
  team: string;
  bot: boolean;
  locked: boolean;
  last: number;
  win: number;
  won: number;
  lost: number;
  played: number;
  sabotage: number;
  hit: number;
  best: number;
  slow: number;
  high: number;
  low: number;
  duels: number;
  stake: number;
  comeback: number;
  percentage: number;
  idle: number;
  quiet: number;
  decline: number;
};
type Answer = {
  text: string;
  bet: number;
  strategy: string;
  ok?: boolean;
  vote?: string;
  target?: string;
  guess?: number;
  change?: number;
};
export const initial = () => ({
  id: "",
  name: "",
  phase: "idle",
  buzzWindow: null as null | {
    turn: string;
    opened: number;
    until: number;
    first: string;
    second?: string;
  },
  prizes: [] as Prize[],
  prizeIndex: 0,
  revealed: [] as string[],
  betsLocked: [] as string[],
  answersLocked: [] as string[],
  players: [] as P[],
  board: [] as Q[],
  used: [] as string[],
  index: 0,
  turn: "",
  winner: "",
  out: [] as string[],
  answers: {} as Record<string, Answer>,
  seconds: 15,
  deadline: 0,
  open: 0,
  paused: 0,
  negative: true,
  penalty: true,
  late: true,
  teams: false,
  teamList: [
    { name: "Röd", color: "#ff7666" },
    { name: "Blå", color: "#69afff" },
  ],
  sharedCards: false,
  captains: false,
  hidden: false,
  notice: "",
  showQR: false,
  sound: "",
  cue: "",
  volume: 0.7,
  boardVolume: 0.7,
  manual: false,
  pot: 0,
  bonus: 1,
  inflation: 0,
  free: false,
  spin: -1,
  classic: false,
  count: 0,
  final: false,
  order: [] as string[],
  effects: {} as Record<string, string>,
  drawer: "",
  lines: [] as number[][],
  duel: [] as string[],
  choices: [] as string[],
  media: "",
  mediaCue: "",
  frequency: 0,
  humor: true,
  roast: "",
  level: 1,
  phrases: [] as string[],
  allowedCards: [...cards],
  allowedTiles: [...tiles],
  allowedWheel: [...wheel],
  round: 1,
  rounds: 1,
  size: 30,
  delay: 0,
  chooser: "",
  chooserId: "",
  spinUntil: 0,
  doubleIndex: -1,
  doubleStake: 0,
  doubleLimit: 0,
  approval: false,
  requests: [] as {
    owner: string;
    target: string;
    hand: string;
    value: string;
  }[],
  king: "",
  kingLeft: 0,
  freeze: "",
  buddy: "",
  forced: "",
  wheelVotes: {} as Record<string, string>,
  wheelPlayer: "",
  wheelBet: false,
  wheelDuel: [] as string[],
  stakeRound: false,
  gift: 0,
  appeal: "",
  minBet: 0,
  maxBet: 100000,
  zeroBet: 500,
  answerTime: 0,
  changedAt: 0,
  metrics: {} as Record<
    string,
    {
      lead: number;
      times: number[];
      ranks: number[];
      scores: number[];
      negative: number;
    }
  >,

  log: [] as string[],
});
export type Game = ReturnType<typeof initial>;
export type Category = {
  id: string;
  name: string;
  description: string;
  custom: boolean;
};
function catalog(bank: Q[], saved: Category[] = []): Category[] {
  const known = new Map(saved.map((c) => [c.name, c]));
  const originals = new Set(seed.map((x) => x.id));
  for (const x of bank) {
    if (!known.has(x.c))
      known.set(x.c, {
        id: "legacy-" + x.id,
        name: x.c,
        description: "",
        custom: true,
      });
    const category = known.get(x.c)!;
    if (originals.has(x.id) && !saved.includes(category))
      category.custom = false;
  }
  return [...known.values()];
}
export const fresh = () => ({
  g: initial(),
  categories: catalog(seed),
  seeded: seed.map((x) => x.id),
  bank: structuredClone(seed),
  undo: [] as Game[],
  history: [] as Game[],
  parked: [] as { game: Game; undo: Game[]; keys: Record<string, string> }[],
  keys: {} as Record<string, string>,
  recovery: {} as Record<string, { id: string; expires: number }>,
  templates: {} as Record<string, string>,
  rev: 0,
});
export type DB = ReturnType<typeof fresh>;
export const shuffle = <T>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const uid = () => crypto.randomUUID();
const pick = <T>(a: T[]) => shuffle(a)[0];
const check = (x: unknown, msg = "Handlingen är inte längre möjlig") => {
  if (!x) throw Error(msg);
};
const str = z.string().trim().min(1);
const question = z.object({
  id: str,
  c: str.max(80),
  q: str.max(600),
  a: str.max(500),
  v: z.number().int().positive().max(100000),
  type: z.enum(types),
  notes: z.string().optional(),
  alternatives: z.string().optional(),
  fact: z.string().optional(),
  options: z.string().optional(),
  mode: z.string().optional(),
  unit: z.string().max(20).optional(),
  tolerance: z.number().min(0).optional(),
  seconds: z.number().int().min(3).max(600).optional(),
  source: z.string().optional(),
  off: z.boolean().optional(),
});
export function valid(q: Q) {
  return (
    !q.off &&
    (q.type !== "Karta" || !!coordinates(q.a)) &&
    (!["Bild", "Video", "Ljud", "Vad händer sen?"].includes(q.type) ||
      /^(https?:\/\/|\/api\?asset=)/.test(q.options || "")) &&
    (!["Rangordna", "Flerval"].includes(q.type) ||
      !!q.options?.includes("|")) &&
    (q.type !== "Närmast" || Number.isFinite(Number(q.a)))
  );
}
export function run(
  target: DB,
  b: Record<string, any>,
  admin: boolean,
  key: string,
  now = Date.now(),
) {
  const state = {
    ...target,
    categories: target.categories ?? catalog(target.bank),
    g: structuredClone(target.g),
    undo: target.undo.slice(),
    history: target.history.slice(),
    parked: (target.parked ?? []).slice(),
  };
  const library = [
    "category",
    "save",
    "import",
    "bulk",
    "rename",
    "delete",
  ].includes(b.action);
  if (library) {
    state.bank = structuredClone(target.bank);
    state.categories = structuredClone(catalog(state.bank, state.categories));
    state.templates = { ...target.templates };
  }
  apply(state, b, admin, key, now);
  if (library) {
    for (const name of new Set(state.bank.map((x) => x.c))) {
      if (!state.categories.some((x) => x.name === name))
        state.categories.unshift({
          id: uid(),
          name,
          custom: true,
          description: "",
        });
    }
  }
  Object.assign(target, state);
}
function apply(
  d: DB,
  b: Record<string, any>,
  admin: boolean,
  key: string,
  now = Date.now(),
) {
  let g = d.g;
  // Older saves could keep the pause timestamp after the host ended the game.
  if (g.phase === "finished") g.paused = 0;
  const a = b.action,
    s = String(b.value ?? "")
      .trim()
      .slice(0, 500),
    p = g.players.find((x) => x.id === d.keys[key])!,
    t = g.players.find((x) => x.id === b.target)!,
    ps = g.players;
  let q = g.board[g.index];
  const teams = g.teamList || initial().teamList;
  function bindHands() {
    if (!g.sharedCards) return;
    const hands = new Map<string, string[]>();
    for (const player of ps) {
      const hand = hands.get(player.team);
      if (hand) player.hand = hand;
      else hands.set(player.team, player.hand);
    }
  }
  bindHands();
  const representatives = () =>
    g.sharedCards
      ? ps.filter((x, i) => ps.findIndex((y) => y.team === x.team) === i)
      : ps;
  const ranked = [...ps].sort((x, y) => y.score - x.score);
  g.metrics ??= {};
  const metric = (x: P) =>
    (g.metrics[x.id] ??= {
      lead: 0,
      times: [],
      ranks: [],
      scores: [],
      negative: 0,
    });
  if (
    g.changedAt &&
    !g.paused &&
    ranked.length &&
    ranked[0].score > 0 &&
    !["lobby", "finished", "awards"].includes(g.phase)
  )
    for (const x of ranked.filter((x) => x.score === ranked[0].score))
      metric(x).lead += Math.max(0, now - g.changedAt);
  g.changedAt = now;
  const record = () => {
    for (const x of ps) {
      const row = metric(x);
      row.ranks.push(1 + ps.filter((y) => y.score > x.score).length);
      row.scores.push(x.score);
      if (x.score < 0) row.negative++;
    }
  };
  const at = (...phases: string[]) => check(phases.includes(g.phase));
  const choosePlayer = (x?: P) => {
    g.chooserId = x?.id || "";
    g.chooser = x?.name || "";
  };
  const score = (x: P, n: number, exact = false) => {
    check(x && Number.isSafeInteger(n));
    const delta = exact || g.negative ? n : Math.max(-x.score, n);
    for (const y of ps)
      if (x === y || (g.teams && x.team === y.team)) y.score += delta;
    x.last = delta;
    x.high = Math.max(x.score, x.high);
    x.low = Math.min(x.score, x.low);
    x.comeback = Math.max(x.comeback, x.score - x.low);
    x.decline = Math.max(x.decline, x.high - x.score);
    x.won += Math.max(0, delta);
    x.lost += Math.max(-delta, 0);
    g.log.push(x.name + " " + (delta >= 0 ? "+" : "") + delta);
  };
  const sound = (v: string) => {
    g.manual = a === "sound";
    g.sound = v;
    g.cue = uid();
  };
  const phase = (v: string) => {
    g.phase = v;
    if (v === "answering") g.answerTime = now;
    g.showQR = false;
    g.turn = uid();
    g.deadline = 0;
    g.open = 0;
  };
  const start = () => {
    phase("open");
    g.open =
      now +
      g.delay * 1000 +
      (q.type === "Reaktion" ? 1500 + Math.random() * 3500 : 0);
    g.deadline = g.open + (q.seconds || g.seconds) * 1000;
  };
  const board = () => {
    phase("board");
    g.notice = "";
    g.winner = "";
    g.roast = "";
    g.answers = {};
    g.final = false;
    g.spin = -1;
    g.buzzWindow = null;
    g.doubleStake = 0;
    g.doubleLimit = 0;
    g.spinUntil = 0;
    g.stakeRound = false;
    g.gift = 0;
    g.forced = "";
    g.buddy = "";
    g.requests = [];
    g.appeal = "";
    g.media = "";
    g.out = [];
  };
  const give = (x: P) => {
    check(g.allowedCards.length, "Inga kort aktiverade");
    x.hand.push(pick(g.allowedCards));
  };
  const privateActions = [
    "join",
    "recover",
    "nominate",
    "startAwards",
    "doubleBet",
    "buzz",
    "answer",
    "card",
    "draw",
    "vote",
  ];
  check(admin || privateActions.includes(a), "Logga in igen");
  const window = g.buzzWindow;
  const runnerUp =
    a === "buzz" &&
    window &&
    b.turn === window.turn &&
    ["answering", "choose"].includes(g.phase) &&
    now <= window.until &&
    !window.second &&
    window.first !== p?.id;
  if (g.final)
    check(
      ![
        "round",
        "restart",
        "select",
        "board",
        "adjust",
        "team",
        "shuffle",
        "remove",
        "give",
        "grant",
        "player",
        "wheel",
        "card",
        "replace",
        "reopen",
        "block",
        "hidden",
        "qrToggle",
      ].includes(a),
    );
  if (
    ![
      "join",
      "recover",
      "new",
      "restore",
      "category",
      "save",
      "delete",
      "rename",
      "bulk",
      "template",
      "import",
    ].includes(a)
  )
    check(g.id && (b.turn === g.turn || runnerUp), "Spelvyn har ändrats");
  if (g.phase === "finished")
    check(
      [
        "new",
        "restore",
        "category",
        "save",
        "delete",
        "rename",
        "bulk",
        "template",
        "import",
      ].includes(a),
    );
  if (g.paused)
    check(
      [
        "new",
        "restore",
        "pause",
        "qrToggle",
        "undo",
        "finish",
        "category",
        "bulk",
        "save",
        "rename",
        "delete",
        "import",
        "template",
      ].includes(a),
      "Spelet är pausat",
    );
  if (
    !privateActions.includes(a) &&
    ![
      "new",
      "category",
      "save",
      "delete",
      "rename",
      "bulk",
      "template",
      "import",
      "undo",
      "sound",
      "pause",
    ].includes(a)
  )
    check(b.rev === d.rev, "Spelet uppdaterades. Försök igen.");
  if (["buzz", "answer", "card", "draw", "vote"].includes(a))
    check(p && !p.locked && g.phase !== "finished");
  if (
    ![
      "new",
      "join",
      "restore",
      "recover",
      "code",
      "volume",
      "category",
      "save",
      "delete",
      "rename",
      "bulk",
      "template",
      "import",
      "undo",
      "sound",
      "startAwards",
      "draw",
      "answer",
      "vote",
      "pause",
    ].includes(a)
  ) {
    d.undo.push(structuredClone(g));
    if (d.undo.length > 25) d.undo.shift();
  }
  switch (a) {
    case "category":
    case "rename": {
      const current = d.categories.find((x) =>
        a === "rename" ? x.name === b.old : x.id === b.id,
      );
      const remove = a === "category" && b.remove === true;
      if (a === "rename" || b.id || remove)
        check(current, "Kategorin finns inte längre");
      const name = remove ? "" : str.max(80).parse(s);
      if (!remove)
        check(
          !d.categories.some(
            (x) =>
              x !== current &&
              x.name.localeCompare(name, "sv", { sensitivity: "accent" }) === 0,
          ),
          "Kategorin finns redan",
        );
      const description = z
        .string()
        .trim()
        .max(250)
        .parse(b.description ?? current?.description ?? "");
      if (!current) {
        d.categories.unshift({ id: uid(), name, description, custom: true });
        break;
      }
      const old = current.name;
      if (remove) {
        const questions = d.bank.filter((x) => x.c === old);
        check(
          b.old === old &&
            Array.isArray(b.ids) &&
            b.ids.length === questions.length &&
            questions.every((x) => b.ids.includes(x.id)),
          "Kategorin har ändrats. Kontrollera frågorna igen.",
        );
        d.bank = d.bank.filter((x) => x.c !== old);
        d.categories = d.categories.filter((x) => x !== current);
      } else {
        current.name = name;
        current.description = description;
        for (const x of d.bank) if (x.c === old) x.c = name;
      }
      if (name !== old)
        for (const [key, raw] of Object.entries(d.templates)) {
          const cfg = JSON.parse(raw);
          if (!Array.isArray(cfg?.categories) || !cfg.categories.includes(old))
            continue;
          cfg.categories = remove
            ? cfg.categories.filter((c: string) => c !== old)
            : cfg.categories.map((c: string) => (c === old ? name : c));
          d.templates[key] = JSON.stringify(cfg);
        }
      break;
    }
    case "save":
    case "import": {
      for (const item of a === "save" ? [b.item] : b.items) {
        check(
          questionPoints.includes(item?.v),
          "Välj 100, 200, 300, 400 eller 500 poäng",
        );
        const x = question.parse(item);
        const i = d.bank.findIndex((y) => y.id === x.id);
        if (i >= 0 && a === "save") d.bank[i] = x;
        else if (
          !d.bank.some(
            (y) => y.q.toLowerCase() === x.q.toLowerCase() && y.a === x.a,
          )
        )
          d.bank.push({ ...x, id: uid() });
        else check(a === "import", "Frågan finns redan");
      }
      break;
    }
    case "bulk": {
      check(Array.isArray(b.ids) && b.ids.length);
      if (s === "delete") d.bank = d.bank.filter((x) => !b.ids.includes(x.id));
      else
        for (const x of d.bank.filter((x) => b.ids.includes(x.id))) {
          if (s === "copy")
            d.bank.push({ ...x, id: uid(), c: str.parse(b.category) });
          if (s === "move") x.c = str.parse(b.category);
          if (s === "archive" || s === "restore") x.off = s === "archive";
        }
      break;
    }
    case "delete":
      d.bank = d.bank.filter((x) => x.id !== s);
      break;
    case "template":
      check(s && s !== "__proto__");
      d.templates[s] = JSON.stringify(b.config);
      break;
    case "restore":
    case "new": {
      check(
        ["idle", "finished"].includes(g.phase) ||
          (g.paused && b.parkId === g.id && b.turn === g.turn),
        "Pausa eller avsluta pågående spel först",
      );
      if (g.paused) d.parked.unshift({ game: g, undo: d.undo, keys: d.keys });
      if (a === "restore") {
        const index = d.parked.findIndex(
          (x) => x.game.id === s && x.game.id !== g.id,
        );
        check(index >= 0, "Det pausade spelet finns inte kvar");
        const [saved] = d.parked.splice(index, 1);
        d.g = { ...saved.game, turn: uid() };
        d.undo = saved.undo;
        d.keys = saved.keys;
        d.recovery = {};
        break;
      }
      const n = z.number().int().min(1).max(10);
      const size = n.parse(b.cols) * n.parse(b.rows),
        rounds = n.parse(b.rounds);
      const list: Q[] = b.ids.map((id: string) =>
        d.bank.find((x) => x.id === id),
      );
      check(
        list.length === size * rounds &&
          new Set(list).size === list.length &&
          list.every((x) => x && valid(x)),
        "Kontrollera antal frågor och dubbletter",
      );
      d.undo = [];
      d.keys = {};
      d.recovery = {};
      g = d.g = {
        ...initial(),
        name: s || "Spelkväll",
        id: uid(),
        board: structuredClone(list),
        seconds: z.number().min(3).max(600).parse(b.seconds),
        negative: !!b.negative,
        penalty: !!b.penalty,
        late: !!b.late,
        teams: !!b.teams,
        sharedCards: !b.classic && !!b.teams && !!b.sharedCards,
        teamList:
          b.teams && b.teamList
            ? z
                .array(
                  z.object({
                    name: str.max(20),
                    color: z.string().regex(/^#[0-9a-f]{6}$/i),
                  }),
                )
                .min(2)
                .max(10)
                .refine(
                  (rows) =>
                    new Set(rows.map((y) => y.name.toLowerCase())).size ===
                    rows.length,
                )
                .parse(b.teamList)
            : initial().teamList,
        captains: !!b.captains,
        hidden: !!b.hidden,
        classic: !!b.classic,
        frequency: b.classic ? 0 : Number(b.frequency) || 0,
        approval: !!b.approval,
        humor: !!b.humor,
        size,
        rounds,
        delay: Number(b.delay) || 0,
      };
      g.level = Number(b.level) || 1;
      g.phrases = String(b.phrases || "")
        .split("\n")
        .filter(Boolean);
      g.allowedCards = b.classic
        ? []
        : cards.filter((x) => !b.excluded?.includes(x));
      g.allowedTiles = b.classic
        ? []
        : tiles.filter((x) => !b.excluded?.includes(x));
      g.allowedWheel = b.classic
        ? []
        : wheel.filter((x) => !b.excluded?.includes(x));
      for (const x of g.board) {
        if (
          g.allowedTiles.length &&
          Math.random() * 100 < b.chance &&
          ["Buzzer", "Bild", "Ljud", "Video", "Duell"].includes(x.type)
        )
          g.effects[x.id] = pick(g.allowedTiles);
        if (b.manual?.[x.id] && g.allowedTiles.includes(b.manual[x.id]))
          g.effects[x.id] = b.manual[x.id];
      }
      g.minBet = Math.max(0, Number(b.minBet) || 0);
      g.maxBet = Math.max(g.minBet, Number(b.maxBet) || 100000);
      g.zeroBet = Math.max(0, Number(b.zeroBet ?? 500));
      g.count = b.classic ? 0 : z.number().int().min(0).max(10).parse(b.count);
      phase("lobby");
      break;
    }
    case "code":
      check(t);
      d.recovery[t.id] = {
        id: String(randomInt(10000000, 100000000)),
        expires: now + 120000,
      };
      break;
    case "recover": {
      const pair = Object.entries(d.recovery || {}).find(
        ([, x]) => x.id === s && x.expires > now,
      );
      check(pair, "Koden är ogiltig eller har gått ut");
      const id = pair![0];
      for (const k in d.keys) if (d.keys[k] === id) delete d.keys[k];
      d.keys[key] = id;
      delete d.recovery[id];
      break;
    }
    case "team": {
      check(g.teams && t);
      t.team =
        teams.find((y) => y.name === s)?.name ||
        teams[(teams.findIndex((y) => y.name === t.team) + 1) % teams.length]
          .name;
      if (g.sharedCards)
        t.hand = ps.find((x) => x !== t && x.team === t.team)?.hand || [];
      t.score = ps.find((x) => x !== t && x.team === t.team)?.score || 0;
      break;
    }
    case "shuffle": {
      at("lobby");
      check(g.teams);
      const original = new Map(ps.map((x) => [x.team, x.hand]));
      shuffle(ps).forEach((x, i) => {
        x.team = teams[i % teams.length].name;
        if (g.sharedCards) {
          if (!original.has(x.team))
            original.set(x.team, shuffle(g.allowedCards).slice(0, g.count));
          x.hand = original.get(x.team)!;
        }
      });
      break;
    }
    case "join":
    case "bot": {
      check(
        g.phase === "lobby" ||
          (g.late && !["finished", "idle"].includes(g.phase) && !g.final),
        "Anslutningen är stängd",
      );
      check(
        ps.length < 20 &&
          !ps.some((x) => x.name.toLowerCase() === s.toLowerCase()) &&
          s &&
          s.length <= 24,
        "Välj ett annat namn eller kontrollera antal spelare",
      );
      if (a === "join") check(!p);
      const team = teams.find((y) => y.name === b.team)?.name || teams[0].name;
      const x: P = {
        name: s,
        av: z.number().int().min(0).max(29).parse(b.av),
        id: uid(),
        score: g.teams ? ps.find((y) => y.team === team)?.score || 0 : 0,
        team,
        hand: shuffle(g.allowedCards).slice(0, g.count),
        right: 0,
        wrong: 0,
        buzz: 0,
        shield: "",
        delay: 0,
        double: false,
        bot: a === "bot",
        locked: false,
        last: 0,
        win: 0,
        won: 0,
        lost: 0,
        played: 0,
        sabotage: 0,
        hit: 0,
        best: 0,
        slow: 0,
        high: 0,
        low: 0,
        duels: 0,
        stake: 0,
        comeback: 0,
        percentage: 0,
        idle: 0,
        quiet: 0,
        decline: 0,
      };
      ps.push(x);
      if (a === "join") d.keys[key] = x.id;
      for (const old of d.undo) old.players.push(structuredClone(x));
      break;
    }
    case "undo":
      check(d.undo.length);
      d.g = d.undo.pop()!;
      d.g.turn = uid();
      d.g.paused = 0;
      d.g.changedAt = now;
      if (d.g.deadline)
        d.g.deadline =
          now +
          (d.g.phase === "finalResult"
            ? 8
            : d.g.phase === "bet"
              ? 60
              : d.g.seconds) *
            1000;
      d.history = d.history.filter((h) => h.id !== g.id);
      break;
    case "pause":
      if (g.paused) {
        if (g.deadline) g.deadline += now - g.paused;
        if (g.open) g.open += now - g.paused;
        if (g.answerTime) g.answerTime += now - g.paused;
        g.paused = 0;
      } else g.paused = now;
      g.turn = uid();
      break;
    case "board":
      check(!g.final || g.phase === "awards");
      if (g.phase === "lobby") {
        check(ps.length, "Lägg till minst en deltagare");
        choosePlayer(pick(ps));
        const category = pick([...new Set(g.board.map((x) => x.c))]);
        g.doubleIndex = pick(
          g.board.map((_, i) => i).filter((i) => g.board[i].c === category),
        );
        board();
        g.spinUntil = now + 4500;
      } else board();
      break;
    case "round":
      check(g.round < g.rounds);
      g.round++;
      board();
      break;
    case "select":
      at("board");
      check(g.board[b.index] && !g.used.includes(g.board[b.index].id));
      if (!g.chooserId && ps.length) choosePlayer(pick(ps));
      if (b.index === g.doubleIndex) {
        const owner = ps.find((x) => x.id === g.chooserId);
        check(owner, "Ingen deltagare");
        g.index = b.index;
        g.winner = owner!.id;
        g.doubleLimit = Math.max(500, owner!.score);
        g.notice = "";
        g.lines = [];
        g.choices = [];
        phase("doubleBet");
        break;
      }
      g.forced = g.kingLeft ? t?.id || "" : "";
      if (g.kingLeft) check(t, "Kungen väljer en deltagare först");
      check(g.board[b.index] && !g.used.includes(g.board[b.index].id));
      g.index = b.index;
      g.out = [];
      g.lines = [];
      g.choices = [];
      g.duel = g.wheelDuel.length ? g.wheelDuel : b.duel || [];
      if (g.wheelDuel.length) {
        check(
          g.board[g.index].type === "Buzzer",
          "Välj en buzzerfråga till duellen",
        );
        g.board[g.index].type = "Duell";
        g.wheelDuel = [];
      }
      g.drawer = (t || pick(ps))?.id || "";
      phase("preview");
      q = g.board[g.index];
      if (
        !b.display ||
        ["Julklappen", "Hemliga lådan", "Miljonären"].includes(
          g.effects[q.id],
        ) ||
        ((q.type === "Duell" || g.effects[q.id] === "Duellen") &&
          (!g.duel[0] || !g.duel[1] || g.duel[0] === g.duel[1])) ||
        (g.effects[q.id] === "Under bordet" && !t)
      )
        break;
    // Fall through to display the selected question in the same transaction.
    case "show":
      at("preview", "stake");
      if (
        b.duel &&
        !g.wheelDuel.length &&
        b.duel[0] &&
        b.duel[1] &&
        q.type !== "Duell"
      )
        g.duel = b.duel;
      if (g.phase === "preview" && g.effects[q.id] === "Miljonären") {
        g.stakeRound = true;
        phase("stake");
        g.deadline = now + 30000;
        break;
      }
      if (g.effects[q.id] === "Duellen") {
        q.type = "Duell";
        if (b.duel) g.duel = b.duel;
      }
      if (g.effects[q.id] === "Under bordet") {
        check(t, "Välj lagkamrat först");
        g.buddy = t.id;
      }
      if (["Julklappen", "Hemliga lådan"].includes(g.effects[q.id])) {
        const values = shuffle([100, 300, 500]);
        g.gift =
          g.effects[q.id] === "Hemliga lådan"
            ? s === "1"
              ? 100
              : pick([-300, 700])
            : values[Math.max(0, Number(s) - 1)];
      }
      check(
        q.type !== "Duell" ||
          (g.duel[0] && g.duel[1] && g.duel[0] !== g.duel[1]),
        "Välj två deltagare före frågan",
      );
      start();
      g.notice = g.effects[q.id] || "";
      g.media = q.type === "Ljud" ? "Spela" : "";
      g.mediaCue = uid();
      if (g.effects[q.id] === "Identitetskris" && !g.teams && ps.length > 1) {
        const [x, y] = shuffle(ps);
        [x.score, y.score] = [y.score, x.score];
      }
      break;
    case "open":
      at("shown", "locked");
      start();
      break;
    case "lock":
      at("open");
      phase("locked");
      break;
    case "buzz":
    case "simulate": {
      if (!runnerUp) at("open");
      const x = a === "buzz" ? p : t;
      check(
        x &&
          (!g.forced || g.forced === x.id) &&
          x.id !== g.buddy &&
          (!g.teams ||
            !g.captains ||
            ps.find((y) => y.team === x.team) === x) &&
          !x.locked &&
          !g.out.includes(x.id) &&
          x.id !== (q.type === "Rita" ? g.drawer : "") &&
          (q.type !== "Duell" || g.duel.includes(x.id)) &&
          [
            "Buzzer",
            "Bild",
            "Video",
            "Ljud",
            "Vad händer sen?",
            "Duell",
            "Rita",
            "Reaktion",
          ].includes(q.type) &&
          (runnerUp || now < g.deadline),
      );
      if (runnerUp) {
        check(now >= window.opened + x.delay * 1000);
        window.second = x.id;
        x.secondBuzz = (x.secondBuzz ?? 0) + 1;
        break;
      }
      if (now < g.open + x.delay * 1000) {
        check(q.type === "Reaktion");
        g.out.push(x.id);
        score(x, -100);
        break;
      }
      g.buzzWindow = {
        first: x.id,
        turn: g.turn,
        opened: g.open,
        until: Math.min(g.deadline - 1, now + 500),
      };
      x.buzz++;
      const elapsed = Math.round(now - g.open);
      x.best = x.buzz > 1 ? Math.min(elapsed, x.best) : elapsed;
      x.slow = Math.max(elapsed, x.slow);
      g.answerTime = now;
      g.winner = x.id;
      phase(g.effects[q.id] === "Ombytta roller" ? "choose" : "answering");
      g.deadline = now + (q?.seconds || g.seconds) * 1000;
      if (q.type === "Ljud") g.media = "Paus";
      sound("Buzzer");
      break;
    }
    case "choose":
      at("choose");
      check(t && t.id !== g.winner);
      g.winner = t.id;
      phase("answering");
      g.deadline = now + (q?.seconds || g.seconds) * 1000;
      break;
    case "doubleBet": {
      at("doubleBet");
      check(
        admin || (p && !p.locked && p.id === g.winner),
        "Bara den som valt frågan får satsa",
      );
      g.doubleStake = z.number().int().min(1).max(g.doubleLimit).parse(+s);
      phase("doubleAnswer");
      g.answerTime = now;
      g.deadline = now + (q.seconds || g.seconds) * 1000;
      g.media = q.type === "Ljud" ? "Spela" : "";
      g.mediaCue = uid();
      break;
    }
    case "judge": {
      at("answering", "doubleAnswer");
      const x = ps.find((y) => y.id === g.winner)!;
      if (g.answerTime) metric(x).times.push(Math.max(0, now - g.answerTime));
      if (b.ok) choosePlayer(x);
      if (g.phase === "doubleAnswer") {
        x.stake = g.doubleStake;
        if (b.ok) {
          x.right++;
          x.win = g.doubleStake;
        } else x.wrong++;
        score(x, b.ok ? g.doubleStake : -g.doubleStake, true);
        if (!b.ok) x.wagerLoss = (x.wagerLoss ?? 0) + g.doubleStake;
        phase(b.ok ? "right" : "wrong");
        sound(b.ok ? "Rätt" : "Fel");
        break;
      }
      const v =
        (g.wheelBet ? 300 : g.stakeRound ? g.answers[x.id]?.bet || 0 : q.v) *
        g.bonus *
        (g.inflation ? 2 : 1) *
        (x.double ? 2 : 1);
      if (b.ok) {
        if (g.effects[q.id] === "Istiden" && t && t !== x) g.freeze = t.id;
        if (g.effects[q.id] === "Kung för en dag") {
          g.king = x.name;
          g.kingLeft = 4;
        }
        x.right++;
        x.win = v;
        if (q.type === "Duell") x.duels++;
        score(x, v + (g.effects[q.id] === "Jackpott" ? g.pot : 0) + g.gift);
        if (g.effects[q.id] === "Jackpott") g.pot = 0;
        if (g.effects[q.id] === "Robin Hood" && ranked[0] !== x) {
          const m = Math.max(0, Math.min(300, ranked[0].score));
          score(ranked[0], -m);
          score(x, m);
        }
        phase("right");
        sound("Rätt");
      } else {
        x.wrong++;
        g.out.push(x.id);
        score(
          x,
          g.free || !g.penalty
            ? 0
            : g.effects[q.id] === "Kärnvapnet"
              ? -Math.floor(Math.max(x.score, 0) / 2)
              : -v * (g.effects[q.id] === "Bomben" ? 2 : 1),
        );
        if (g.stakeRound || g.wheelBet)
          x.wagerLoss = (x.wagerLoss ?? 0) + Math.max(0, -x.last);
        g.pot -= x.last;
        phase("wrong");
        sound("Fel");
      }
      if (g.buddy) {
        const buddy = ps.find((y) => y.id === g.buddy);
        if (buddy) {
          const n = Math.trunc(x.last / 2);
          score(x, -n);
          score(buddy, n);
        }
      }
      if (g.humor)
        g.roast = x.name + " • " + line(!!b.ok, g.level, g.roast, g.phrases);
      break;
    }
    case "draw":
      check(g.lines.length < 500 || s === "clear");
      check(
        q.type === "Rita" &&
          p.id === g.drawer &&
          ["shown", "open", "answering"].includes(g.phase),
      );
      if (s === "clear") g.lines = [];
      else if (s === "undo") g.lines.pop();
      else
        g.lines.push([
          ...(s === "erase" ? [-1] : []),
          ...z.array(z.number().min(0).max(1000)).max(5000).parse(b.line),
        ]);
      break;
    case "answer": {
      at("open", "bet", "final", "stake");
      check(now < g.deadline && now >= g.open && s);
      if (g.phase === "stake") {
        check(
          !g.answers[p.id] &&
            Number.isInteger(+s) &&
            +s >= 0 &&
            +s <= Math.max(500, p.score),
        );
        g.answers[p.id] = { bet: +s, strategy: "Klassikern", text: "" };
      } else if (g.phase === "bet") {
        const limit = Math.min(g.maxBet, p.score > 0 ? p.score : g.zeroBet);
        check(
          !g.answers[p.id] &&
            Number.isInteger(+s) &&
            +s >= Math.min(limit, g.minBet) &&
            +s <= limit,
          "Ogiltig insats",
        );
        const strategy = z
          .enum(["Klassikern", "Fegisen", "Galningen", "Parasiten", "Oraklet"])
          .parse(b.strategy);
        if (strategy === "Parasiten") {
          check(t && t !== p, "Välj en annan spelare");
          let ptr: string | undefined = t.id;
          while (ptr) {
            check(ptr !== p.id, "Cirkulär kopiering");
            ptr = g.answers[ptr]?.target;
          }
        }
        g.betsLocked ??= [];
        g.betsLocked.push(p.id);
        p.stake = +s;
        g.answers[p.id] = {
          bet: +s,
          strategy,
          text: "",
          target: strategy === "Parasiten" ? t.id : undefined,
          guess:
            strategy === "Oraklet"
              ? z
                  .number()
                  .int()
                  .min(0)
                  .max(ps.length - 1)
                  .parse(b.guess)
              : undefined,
        };
      } else {
        check(
          !g.answers[p.id]?.text &&
            (g.final ||
              [
                "Flerval",
                "Fritext",
                "Sant eller falskt",
                "Närmast",
                "Majoritet",
                "Bluff",
                "Rangordna",
                "Karta",
              ].includes(q.type)),
        );
        if (!g.final && q.type === "Rangordna")
          check(
            JSON.stringify(s.split("|").sort()) ===
              JSON.stringify(q.options?.split("|").sort()),
            "Använd alla alternativ exakt en gång",
          );
        if (!g.final && q.type === "Flerval")
          check(q.options?.split("|").includes(s));
        if (!g.final && q.type === "Sant eller falskt")
          check(["Sant", "Falskt"].includes(s));
        if (!g.final && q.type === "Majoritet")
          check(ps.some((y) => y.name === s));
        if (g.final) {
          g.answersLocked ??= [];
          g.answersLocked.push(p.id);
        }
        if (g.open) metric(p).times.push(Math.max(0, now - g.open));
        if (q.type === "Karta" && !g.final) check(coordinates(s));
        if (q.type === "Närmast" && !g.final)
          check(Number.isFinite(+s.replace(",", ".")));
        g.answers[p.id] = {
          ...(g.answers[p.id] || { bet: 0, strategy: "" }),
          text: s,
        };
      }
      break;
    }
    case "vote":
      at("vote");
      check(
        now < g.deadline &&
          g.choices.includes(s) &&
          g.answers[p.id] &&
          !g.answers[p.id].vote &&
          (g.answers[p.id].text !== s || s === q.a),
      );
      g.answers[p.id].vote = s;
      break;
    case "review": {
      at("open", "locked", "final", "vote");
      if (g.final) {
        check(
          now >= g.deadline || ps.every((x) => g.answers[x.id]?.text),
          "Alla har inte svarat",
        );
        g.media = "";
      }
      const answers = Object.values(g.answers);
      if (!g.final && q.type === "Bluff" && g.phase !== "vote") {
        for (const x of answers) {
          const duplicate = [q.a, ...answers.map((y) => y.text)].find(
            (v) => v.toLowerCase() === x.text.toLowerCase(),
          );
          if (duplicate) x.text = duplicate;
        }
        g.choices = shuffle([...new Set([q.a, ...answers.map((x) => x.text)])]);
        phase("vote");
        g.deadline = now + (q?.seconds || g.seconds) * 1000;
        break;
      }
      phase("review");
      const dist = (x: Answer) =>
          q.type === "Karta"
            ? km(x.text, q.a)
            : Math.abs(+x.text.replace(",", ".") - Number(q.a)),
        votes = (x: Answer) => answers.filter((y) => y.text === x.text).length;
      const matches = (x: Answer) =>
        [q.a, ...(q.alternatives || "").split("|")].some(
          (s) => s.trim().toLowerCase() === x.text.toLowerCase(),
        );
      for (const x of answers)
        x.ok =
          !!x.text &&
          (g.final
            ? matches(x)
            : q.type === "Bluff"
              ? x.vote === q.a
              : q.type === "Majoritet"
                ? votes(x) === Math.max(...answers.map(votes))
                : ["Närmast", "Karta"].includes(q.type)
                  ? dist(x) <=
                    Math.min(...answers.map(dist)) + (q.tolerance || 0)
                  : matches(x));
      break;
    }
    case "mark":
      at("review");
      if (g.final) check(g.answers[t.id]?.text, "Inget svar");
      g.answers[t.id].ok = !!b.ok;
      break;
    case "reveal": {
      at("review", "right", "wrong", "shown", "locked", "answering");
      if (g.final) {
        at("review");
        for (const r of Object.values(g.answers)) {
          let copy = r;
          while (copy.target && g.answers[copy.target])
            copy = g.answers[copy.target];
          if (r.target) r.ok = !!copy.ok && !copy.target;
        }
        g.revealed = [];
        g.winner = "";
        phase("reveal");
        break;
      }
      if (g.phase === "review")
        for (const x of ps) {
          const r = g.answers[x.id];
          if (r) {
            if (r.ok) {
              x.right++;
              x.win = q.v * g.bonus;
            } else x.wrong++;
            score(
              x,
              (r.ok ? 1 : g.penalty && !g.free ? -1 : 0) *
                (g.wheelBet ? 300 : q.v) *
                g.bonus *
                (g.inflation ? 2 : 1) *
                (x.double ? 2 : 1),
            );
            if (g.wheelBet)
              x.wagerLoss = (x.wagerLoss ?? 0) + Math.max(0, -x.last);
            if (q.type === "Bluff" && r.text !== q.a)
              score(
                x,
                Object.values(g.answers).filter((y) => y.vote === r.text)
                  .length * 100,
              );
          }
        }
      phase("solution");
      break;
    }
    case "nominate":
      at("wheel");
      check(p && t && !g.wheelVotes[p.id]);
      if (g.spin === 13) {
        check(p.id === g.wheelPlayer);
        score(t, 500);
        g.notice = t.name + " får 500 poäng";
        g.wheelPlayer = "";
      } else check(g.spin === 15);
      g.wheelVotes[p.id] = t.id;
      break;
    case "tax": {
      at("wheel");
      check(g.spin === 15);
      const votes = Object.values(g.wheelVotes);
      check(votes.length);
      const id = votes.sort(
        (x, y) =>
          votes.filter((n) => n === y).length -
          votes.filter((n) => n === x).length,
      )[0];
      const victim = ps.find((x) => x.id === id)!;
      const tax = Math.floor(Math.max(0, victim.score) * 0.2);
      score(victim, -tax);
      g.notice = victim.name + " betalar " + tax + " i skatt";
      g.spin = -1;
      break;
    }
    case "end":
      check(!g.appeal, "Avgör överklagan först");
      check(q && !g.final && !g.used.includes(q.id));
      if (g.index === g.doubleIndex) g.doubleIndex = -1;
      g.used.push(q.id);
      record();
      for (const x of ps) {
        x.quiet = x.buzz === 0 ? x.right : 0;
        x.idle = Math.max(0, g.used.length - x.buzz - x.right - x.wrong);
        x.percentage =
          x.wrong >= 2 ? Math.round((100 * x.wrong) / (x.right + x.wrong)) : 0;
      }
      g.inflation = Math.max(0, g.inflation - 1);
      g.free = false;
      g.wheelBet = false;
      g.bonus = 1;
      for (const x of ps) {
        x.delay = g.freeze === x.id ? 999 : 0;
        x.double = false;
      }
      g.freeze = "";
      g.kingLeft = Math.max(0, g.kingLeft - 1);
      board();
      if (g.kingLeft) g.notice = g.king + " väljer vem som får svara";
      if (!g.frequency || g.used.length % g.frequency) break;
    case "wheel": {
      at("board");
      check(ps.length);
      const options = g.allowedWheel.filter((x) => {
        const i = wheel.indexOf(x);
        return (
          (ps.length > 1 || ![6, 8, 11, 13, 14, 15].includes(i)) &&
          (i !== 14 ||
            g.board.some(
              (x) => x.type === "Buzzer" && !g.used.includes(x.id),
            )) &&
          (i !== 15 || ps.some((x) => x.score > 0)) &&
          (i !== 3 || g.allowedCards.length) &&
          (i !== 4 || ps.some((y) => y.hand.length))
        );
      });
      if (!options.length) {
        check(a === "end", "Inga giltiga utfall");
        break;
      }
      g.spin = wheel.indexOf(pick(options));
      phase("wheel");
      g.wheelVotes = {};
      g.wheelPlayer = "";
      g.notice = wheel[g.spin];
      sound("Hjul");
      const last = ranked.at(-1)!,
        first = ranked[0];
      switch (g.spin) {
        case 0:
          for (const x of g.teams
            ? [...new Map(ps.map((y) => [y.team, y])).values()]
            : ps)
            score(x, 200);
          break;
        case 1:
          score(last, 500);
          break;
        case 2:
          g.bonus = 5;
          break;
        case 3:
          representatives().forEach(give);
          break;
        case 4:
          ps.forEach((x) => (x.hand = []));
          break;
        case 5:
          g.free = true;
          break;
        case 6: {
          const players = representatives();
          const h = players.map((x) => x.hand);
          players.forEach((x, i) =>
            ps
              .filter((y) => y === x || (g.sharedCards && y.team === x.team))
              .forEach((y) => (y.hand = h[(i + 1) % h.length])),
          );
          break;
        }
        case 8:
          first.delay = 999;
          break;
        case 9:
          ps.forEach((x) => (x.delay = pick([1, 2, 3])));
          break;
        case 10:
          pick(ps).shield = "Immun";
          break;
        case 11:
          {
            const top = first.hand,
              bottom = last.hand;
            for (const x of ps) {
              if (x === first || (g.sharedCards && x.team === first.team))
                x.hand = bottom;
              else if (x === last || (g.sharedCards && x.team === last.team))
                x.hand = top;
            }
          }
          break;
        case 12:
          g.wheelBet = true;
          break;
        case 13: {
          const chosen = pick(ps);
          g.wheelPlayer = chosen.id;
          g.notice = chosen.name + " delar ut 500";
          break;
        }
        case 14:
          g.wheelDuel = ranked.slice(-2).map((x) => x.id);
          g.notice = ranked
            .slice(-2)
            .map((x) => x.name)
            .join(" mot ");
          break;
      }
      break;
    }
    case "approve": {
      const item = g.requests.shift()!;
      check(item);
      if (b.ok) {
        const actor = Object.keys(d.keys).find(
          (k) => d.keys[k] === item.owner,
        )!;
        check(actor);
        g.approval = false;
        const restore = g.requests;
        apply(d, { action: "card", turn: g.turn, ...item }, false, actor, now);
        d.undo.pop();
        g.requests = restore;
        g.approval = true;
      }
      break;
    }
    case "card": {
      at("board", "shown", "answering", "wrong", "right");
      check(p.hand.includes(s) && b.hand === p.hand.join("|"));
      if (rules[s]?.target)
        check(
          targets(g, p, rules[s]).some((x) => x.id === t?.id),
          "Välj en giltig deltagare",
        );
      if (g.approval) {
        check(
          !g.requests.some((x) => x.owner === p.id),
          "Inväntar godkännande",
        );
        g.requests.push({
          owner: p.id,
          target: t?.id || "",
          value: s,
          hand: b.hand,
        });
        break;
      }
      let victim = t;
      p.hand.splice(p.hand.indexOf(s), 1);
      p.played++;
      g.notice = p.name + " • " + s;
      sound("Kort");
      if ([1, 7, 9, 16, 17].includes(cards.indexOf(s))) {
        p.sabotage++;
        t.hit++;
      }
      if ([1, 7, 9, 16, 17].includes(cards.indexOf(s)) && t.shield) {
        const back = t.shield === "Retur";
        t.shield = "";
        if (!back) {
          g.notice = "Sabotaget stoppades";
          break;
        }
        victim = p;
      }
      switch (cards.indexOf(s)) {
        case 0:
          check(g.winner === p.id && g.deadline > now);
          g.deadline += 10000;
          break;
        case 1: {
          check(victim.win > 0, "Inga frågevinster ännu");
          const take = Math.min(
            Math.floor(victim.win * 0.2),
            g.negative ? Infinity : Math.max(0, victim.score),
          );
          score(victim, -take);
          score(p, take);
          break;
        }
        case 2:
          p.shield = "Immun";
          break;
        case 3:
          score(t, 500);
          score(p, 750);
          break;
        case 4: {
          const players = g.teams
            ? ps.filter((x, i) => ps.findIndex((y) => y.team === x.team) === i)
            : ps;
          const sum = players.reduce((a, x) => a + x.score, 0),
            m = Math.floor(sum / players.length);
          players.forEach((x, i) =>
            score(x, m + (i < sum - m * players.length ? 1 : 0) - x.score),
          );
          break;
        }
        case 5:
          g.inflation = 3;
          break;
        case 6:
          p.double = true;
          break;
        case 7:
          check(
            victim.hand.length,
            "Den spelaren har inga kort kvar. Välj någon annan.",
          );
          p.hand.push(
            victim.hand.splice(
              Math.floor(Math.random() * victim.hand.length),
              1,
            )[0],
          );
          break;
        case 8:
          ps.filter((x) => x !== p).forEach((x) => (x.delay = pick([1, 2, 3])));
          break;
        case 9:
          victim.delay = 5;
          break;
        case 10:
          at("wrong");
          check(p.id === g.winner && p.last < 0);
          g.pot += p.last;
          score(p, -p.last);
          break;
        case 11:
          at("answering");
          check(g.winner !== p.id && !g.out.includes(p.id));
          g.winner = p.id;
          g.turn = uid();
          break;
        case 12:
          p.shield = "Retur";
          break;
        case 13:
          at("board");
          choosePlayer(p);
          break;
        case 14:
          at("shown");
          if (g.index === g.doubleIndex) g.doubleIndex = -1;
          g.used.push(q.id);
          board();
          break;
        case 15:
          at("answering");
          check(g.winner === p.id);
          g.notice = p.name + " får hjälp av " + t.name;
          break;
        case 16:
          at("board", "shown");
          victim.delay = 999;
          break;
        case 17:
          at("right");
          check(t.id === g.winner && !g.appeal);
          g.appeal = victim.id;
          break;
      }
      break;
    }
    case "appeal": {
      check(g.appeal);
      const x = ps.find((y) => y.id === g.appeal)!;
      if (!b.ok) score(x, -x.win);
      g.appeal = "";
      break;
    }
    case "replace": {
      check(
        !g.used.includes(g.board[b.index].id) &&
          !g.final &&
          (g.index !== b.index || g.phase === "board" || g.phase === "lobby"),
      );
      const x = question.parse(b.item);
      check(valid(x));
      g.board[b.index] = x;
      break;
    }
    case "reopen":
      g.used = g.used.filter((x) => x !== s);
      break;
    case "restart":
      check(g.index !== g.doubleIndex, "Dubbeln kan inte startas om");
      g.out = [];
      g.winner = "";
      g.answers = {};
      phase("preview");
      break;
    case "timer":
      g.seconds = z.number().int().min(3).max(600).parse(+s);
      if (q && g.phase !== "board" && g.phase !== "lobby")
        q.seconds = g.seconds;
      if (g.deadline) g.deadline = now + (q?.seconds || g.seconds) * 1000;
      break;
    case "grant":
      at("shown", "locked", "open", "answering");
      check(t);
      g.winner = t.id;
      phase("answering");
      g.deadline = now + (q?.seconds || g.seconds) * 1000;
      break;
    case "player":
      check(t && s && s.length <= 24);
      t.name = s;
      if (t.id === g.chooserId) choosePlayer(t);
      break;
    case "take":
      t.hand.splice(+s, 1);
      break;
    case "clear":
      t.shield = "";
      t.locked = false;
      t.double = false;
      t.delay = 0;
      break;
    case "adjust":
      score(t, Number(s));
      break;
    case "block":
      t.locked = !t.locked;
      break;
    case "give":
      give(t);
      break;
    case "remove":
      check(!g.final && g.winner !== t.id);
      g.players = ps.filter((x) => x !== t);
      if (t.id === g.chooserId) choosePlayer(pick(g.players));
      break;
    case "qrToggle":
      g.showQR = !g.showQR;
      break;
    case "message":
      g.notice = s;
      break;
    case "volume":
      if (b.target === "manual")
        g.boardVolume = z.number().min(0).max(1).parse(+s);
      else g.volume = z.number().min(0).max(1).parse(+s);
      break;
    case "sound":
      if (s === "Stopp") g.media = "Paus";
      sound(s);
      break;
    case "media":
      g.media = s;
      g.mediaCue = uid();
      g.cue = uid();
      g.sound = "";
      break;
    case "hidden":
      g.hidden = !g.hidden;
      break;
    case "final": {
      check(!g.final);
      const f = d.bank.find((x) => x.id === s)!;
      at("board", "wheel");
      check(
        f && ps.length && eligibleFinal(f, g),
        "Välj en fråga från en kategori utanför brädet",
      );
      g.requests = [];
      g.buzzWindow = null;
      g.betsLocked = [];
      g.answersLocked = [];
      g.revealed = [];
      g.media = "";
      g.prizes = [];
      g.prizeIndex = 0;
      g.board.push(structuredClone(f));
      g.index = g.board.length - 1;
      g.final = true;
      g.answers = {};
      g.winner = "";
      g.notice = "";
      g.order = ranked.reverse().map((x) => x.id);
      phase("finalIntro");
      break;
    }
    case "startBets": {
      at("finalIntro");
      phase("bet");
      g.deadline = now + 60000;
      break;
    }
    case "ask":
      at("bet");
      check(
        now >= g.deadline || ps.every((x) => g.answers[x.id]),
        "Alla har inte satsat",
      );
      for (const x of ps)
        g.answers[x.id] ??= { text: "", strategy: "Klassikern", bet: 0 };
      g.media = q.type === "Ljud" ? "Spela" : "";
      g.mediaCue = uid();
      phase("final");
      g.deadline = now + (q?.seconds || g.seconds) * 1000;
      break;
    case "showGuess":
      at("reveal");
      check(t && g.order.includes(t.id));
      g.winner = t.id;
      phase("guess");
      break;
    case "showBet":
      at("guess");
      g.revealed ??= [];
      g.revealed.push(g.winner);
      g.order = g.order.filter((id) => id !== g.winner);
      phase("reveal");
      break;
    case "finalResult": {
      at("reveal");
      check(!g.order.length);
      const correct = Object.values(g.answers).filter((r) => r.ok).length;
      for (const x of ps) {
        const r = g.answers[x.id];
        if (!r || r.change !== undefined) continue;
        const bonus =
          r.strategy === "Oraklet" && r.guess === correct - Number(!!r.ok)
            ? 500
            : 0;
        const multiplier =
          r.strategy === "Galningen" ? 2 : r.strategy === "Fegisen" ? 0.5 : 1;
        score(x, bonus + Math.round(r.bet * (r.ok ? 1 : -1) * multiplier));
        r.change = x.last;
        if (!r.ok) {
          x.wagerLoss = (x.wagerLoss ?? 0) + Math.max(0, -x.last);
          if (r.text) x.wrong++;
        } else x.right++;
      }
      g.hidden = false;
      g.winner = "";
      g.prizes = prizes(g);
      g.prizeIndex = 0;
      phase("finalResult");
      g.deadline = now + 8000;
      break;
    }
    case "startAwards":
      at("finalResult");
      check(now >= g.deadline);
      phase("awards");
      sound("Seger");
      break;
    case "nextPrize":
      at("awards");
      check(g.prizes?.length);
      g.prizeIndex++;
      phase(g.prizeIndex >= g.prizes.length ? "podium" : "awards");
      sound("Seger");
      break;
    case "finish":
      check(g.phase !== "finished");
      phase("finished");
      g.paused = 0;
      if (g.final) record();
      g.hidden = false;
      g.notice = "";
      d.history.unshift(structuredClone(g));
      sound("Seger");
      break;
    default:
      throw Error("Okänt kommando");
  }
  bindHands();
  d.rev++;
}
export function view(d: DB, admin: boolean, key: string) {
  const g =
      d.g.phase === "finished" && d.g.paused ? { ...d.g, paused: 0 } : d.g,
    id = d.keys[key],
    q = g.board[g.index],
    show = ["solution", "finalResult", "awards", "podium", "finished"].includes(
      g.phase,
    ),
    hidden = g.hidden && !admin;
  const visible = ![
    "board",
    "lobby",
    "preview",
    "doubleBet",
    "finalIntro",
    "bet",
    "stake",
    "idle",
    "wheel",
  ].includes(g.phase);
  return {
    admin,
    recovery: admin ? d.recovery : {},
    rev: d.rev,
    id,
    bank: admin ? d.bank : [],
    categories: admin
      ? catalog(d.bank, d.categories).sort(
          (a, b) =>
            Number(b.custom) - Number(a.custom) ||
            a.name.localeCompare(b.name, "sv"),
        )
      : [],
    templates: admin ? d.templates : {},
    history: admin ? d.history : [],
    parked: admin
      ? (d.parked ?? []).map(({ game }) => ({
          id: game.id,
          name: game.name,
          paused: game.paused,
          count: game.used.length,
        }))
      : [],
    undo: admin && !!d.undo.length,
    now: Date.now(),
    g: admin
      ? g
      : {
          ...g,
          prizes: ["finished", "podium"].includes(g.phase)
            ? (g.prizes ?? [])
            : g.phase === "awards"
              ? (g.prizes?.slice(0, g.prizeIndex + 1) ?? [])
              : [],
          buzzWindow:
            g.buzzWindow &&
            id &&
            id !== g.buzzWindow.first &&
            !g.buzzWindow.second &&
            ["choose", "answering"].includes(g.phase)
              ? g.buzzWindow
              : null,
          doubleIndex: -1,
          doubleLimit: id === g.winner ? g.doubleLimit : 0,
          metrics: {},
          changedAt: 0,
          wheelVotes: id && g.wheelVotes[id] ? { [id]: g.wheelVotes[id] } : {},
          requests: g.requests.filter((request) => request.owner === id),
          gift: 0,
          phrases: [],
          log: [],
          effects: {},
          players: g.players.map((x) => ({
            ...x,
            stake: 0,
            comeback: 0,
            decline: 0,
            win: 0,
            high: 0,
            low: 0,
            won: 0,
            lost: 0,
            hand: x.id === id ? x.hand : [],
            score: hidden ? 0 : x.score,
            last: hidden ? (x.id === id ? Math.sign(x.last) : 0) : x.last,
          })),
          board: g.board.map((x, i) => ({
            id: x.id,
            c: x.c,
            v: x.v,
            ...(i === g.index && visible
              ? {
                  q: x.q,
                  type: x.type,
                  options: x.options,
                  mode: x.mode,
                  unit: x.unit,
                  seconds: x.seconds,
                  fact: show ? x.fact : "",
                  a:
                    show ||
                    ["right", "wrong"].includes(g.phase) ||
                    (q.type === "Rita" && id === g.drawer)
                      ? x.a
                      : "",
                }
              : {}),
          })),
          answers: Object.fromEntries(
            Object.entries(g.answers)
              .filter(
                ([k]) =>
                  k === id ||
                  (!g.final && show && q?.type !== "Majoritet") ||
                  (g.final &&
                    (show ||
                      g.revealed?.includes(k) ||
                      (["reveal", "guess"].includes(g.phase) &&
                        k === g.winner))),
              )
              .map(([k, r]) => [
                k,
                show
                  ? { ...r, vote: undefined }
                  : {
                      text: r.text,
                      ...(k === id || g.revealed?.includes(k)
                        ? { bet: r.bet, strategy: r.strategy }
                        : {}),
                      vote: r.vote,
                    },
              ]),
          ),
        },
  };
}
