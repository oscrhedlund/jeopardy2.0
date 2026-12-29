import { test } from "node:test";
import assert from "node:assert/strict";
import { prizes } from "../lib/finale";
import { run, fresh, view } from "../lib/engine";
function game(randomDouble = false) {
  const d = fresh();
  const cmd = (action: string, data: Record<string, unknown> = {}, key = "") =>
    run(d, { action, turn: d.g.turn, rev: d.rev, ...data }, !key, key);
  cmd("new", {
    ids: ["s0", "s1"],
    cols: 1,
    rows: 2,
    rounds: 1,
    count: 3,
    seconds: 20,
    penalty: true,
    negative: true,
  });
  for (let i = 0; i < 15; i++) cmd("join", { av: i, value: "P" + i }, "k" + i);
  cmd("board");
  if (!randomDouble) d.g.doubleIndex = 1;
  return { cmd, d };
}
test("Hjulet väljer deltagare, rätt flyttar turen och fel behåller den", () => {
  for (const ok of [true, false]) {
    const { cmd, d } = game(true);
    const first = d.g.chooserId;
    assert.ok(d.g.players.some((x) => x.id === first));
    assert.ok([0, 1].includes(d.g.doubleIndex));
    assert.equal(view(d, false, "").g.doubleIndex, -1);
    const i = d.g.players.findIndex((x) => x.id !== first);
    const index = 1 - d.g.doubleIndex;
    cmd("select", { index, display: true });
    cmd("buzz", {}, "k" + i);
    cmd("judge", { ok });
    assert.equal(view(d, false, "").g.board[index].a, d.g.board[index].a);
    cmd("end");
    assert.equal(d.g.chooserId, ok ? d.g.players[i].id : first);
  }
});
test("Dubbeln döljer frågan, låser insatsen och ger exakt vinst eller förlust", () => {
  for (const score of [-200, 0, 350, 500, 1300])
    for (const ok of [true, false]) {
      const { cmd, d } = game();
      const i = d.g.players.findIndex((x) => x.id === d.g.chooserId);
      d.g.players[i].score = score;
      d.g.negative = false;
      d.g.penalty = false;
      d.g.bonus = 2;
      cmd("select", { index: 1, display: true });
      const max = Math.max(500, score);
      assert.equal(view(d, false, "k" + i).g.board[1].q, undefined);
      assert.throws(() =>
        cmd("doubleBet", { value: 100 }, "k" + ((i + 1) % 15)),
      );
      for (const value of [0, -1, 1.5, max + 1])
        assert.throws(() => cmd("doubleBet", { value }, "k" + i));
      cmd("doubleBet", { value: max }, "k" + i);
      assert.throws(() => cmd("doubleBet", { value: 1 }, "k" + i));
      assert.throws(() => cmd("buzz", {}, "k0"));
      assert.equal(view(d, false, "").g.board[1].a, "");
      cmd("judge", { ok });
      assert.equal(d.g.players[i].score, score + (ok ? max : -max));
      cmd("end");
      assert.equal(d.g.doubleIndex, -1);
      assert.equal(d.g.chooserId, d.g.players[i].id);
    }
});
test("ensam buzzvinnare, bedömning, ångra och paus", () => {
  const { cmd, d } = game();
  cmd("select", { index: 0 });
  cmd("show");
  cmd("pause");
  assert.throws(() => cmd("buzz", {}, "k0"));
  cmd("pause");
  cmd("buzz", {}, "k1");
  for (let i = 2; i < 15; i++) assert.throws(() => cmd("buzz", {}, "k" + i));
  cmd("judge", { ok: true });
  assert.equal(d.g.players[1].score, 100);
  assert.throws(() => cmd("judge", { ok: true }));
  cmd("undo");
  assert.equal(d.g.players[1].score, 0);
});
test("privata kort, försvar, hjul och historik", () => {
  const { cmd, d } = game();
  const [p, t] = d.g.players;
  p.hand = ["Skatteverket"];
  t.hand = ["Diplomatisk immunitet"];
  t.score = 500;
  cmd("card", { value: t.hand[0], hand: t.hand.join("|") }, "k1");
  cmd("card", { value: p.hand[0], hand: p.hand.join("|"), target: t.id }, "k0");
  assert.equal(d.g.players[1].score, 500);
  assert.equal(view(d, false, "k0").g.players[2].hand.length, 0);
  cmd("wheel");
  assert.equal(d.g.phase, "wheel");
  cmd("finish");
  assert.equal(d.history.length, 1);
});
test("En andra buzz inom 500 ms påverkar bara statistiken", () => {
  const { d, cmd } = game();
  cmd("select", { index: 0, display: true });
  const turn = d.g.turn;
  run(d, { action: "buzz", turn }, false, "k1", d.g.open + 50);
  const until = d.g.buzzWindow!.until;
  assert.throws(() => run(d, { action: "buzz", turn }, false, "k1", until));
  assert.throws(() => run(d, { action: "buzz", turn }, false, "k2", until + 1));
  run(d, { action: "buzz", turn }, false, "k2", until);
  assert.equal(d.g.players[2].secondBuzz, 1);
  assert.equal(d.g.winner, d.g.players[1].id);
  assert.throws(() => run(d, { action: "buzz", turn }, false, "k3", until));
});
test("Priser har unika mottagare, delad seger och prioritet", () => {
  const { d } = game();
  const ps = d.g.players;
  ps[0].score = ps[1].score = 900;
  ps[0].secondBuzz = 6;
  ps[2].secondBuzz = 3;
  ps[2].wagerLoss = 900;
  ps[3].wagerLoss = 580;
  ps[4].wrong = 10;
  ps[4].buzz = 1;
  ps[4].best = 220;
  ps[5].comeback = 1200;
  const list = prizes(d.g);
  assert.deepEqual(
    list.map((x) => x.name),
    ["P0 & P1", "P2", "P3", "P4", "P5"],
  );
  assert.match(list[2].reason, /580/);
  d.g.players = ps.slice(0, 3);
  assert.equal(prizes(d.g).length, 2);
});
test("final", () => {
  const { cmd, d } = game();
  assert.throws(() => cmd("final", { value: "s1" }));
  const question = d.bank.find(
    (x) => x.type === "Buzzer" && x.c !== d.g.board[0].c,
  )!;
  cmd("final", { value: question.id });
  cmd("startBets");
  assert.equal(view(d, false, "").g.board[d.g.index].q, undefined);
  cmd("answer", { value: "100", strategy: "Galningen" }, "k0");
  assert.throws(() => cmd("ask"));
  d.g.deadline = 1;
  cmd("ask");
  cmd("answer", { value: question.a }, "k0");
  assert.throws(() => cmd("review"));
  d.g.deadline = 1;
  cmd("review");
  cmd("reveal");
  assert.throws(() => cmd("finalResult"));
  for (const p of d.g.players) {
    cmd("showGuess", { target: p.id });
    const shown = view(d, false, "").g.answers[p.id];
    assert.equal(shown.bet, undefined);
    assert.equal("ok" in shown, false);
    cmd("showBet");
    assert.equal(view(d, false, "").g.answers[p.id].bet, d.g.answers[p.id].bet);
    assert.throws(() => cmd("showGuess", { target: p.id }));
  }
  assert.equal(d.g.players[0].score, 0);
  cmd("finalResult");
  assert.throws(() => cmd("finalResult"));
  assert.throws(() => cmd("startAwards"));
  d.g.deadline = 1;
  cmd("startAwards");
  assert.equal(d.g.prizes[0].name, "P0");
  cmd("nextPrize");
  assert.equal(d.g.phase, "podium");
  assert.equal(d.g.players[0].score, 200);
});
test("kopior och bibliotek hålls isär", () => {
  const { cmd, d } = game(),
    original = d.bank[0];
  cmd("save", { item: { ...original, a: "Annat" } });
  assert.notEqual(d.g.board[0].a, d.bank[0].a);
  cmd("rename", { old: original.c, value: "Bytt" });
  assert.notEqual(d.g.board[0].c, d.bank[0].c);
  assert.throws(() => cmd("delete", { value: "s0" }, "k1"));
});
test("hemlig final och cirkulär parasit", () => {
  const { cmd, d } = game();
  cmd("final", {
    value: d.bank.find((x) => x.type === "Buzzer" && x.c !== d.g.board[0].c)!
      .id,
  });
  cmd("startBets");
  cmd(
    "answer",
    { value: "100", strategy: "Parasiten", target: d.g.players[1].id },
    "k0",
  );
  assert.equal(Object.keys(view(d, false, "k1").g.answers).length, 0);
  assert.throws(() =>
    cmd(
      "answer",
      { value: "50", strategy: "Parasiten", target: d.g.players[0].id },
      "k1",
    ),
  );
  cmd("answer", { value: "100", strategy: "Klassikern" }, "k1");
  d.g.deadline = 1;
  cmd("ask");
  cmd("answer", { value: d.g.board[d.g.index].a }, "k1");
  d.g.deadline = 1;
  cmd("review");
  cmd("reveal");
  assert.equal(d.g.answers[d.g.players[0].id].ok, true);
});
test("lagpoäng och kapten", () => {
  const { cmd, d } = game();
  d.g.teams = true;
  d.g.captains = true;
  d.g.players[3].team = "Blå";
  cmd("select", { index: 0 });
  cmd("show");
  assert.throws(() => cmd("buzz", {}, "k1"));
  cmd("buzz", {}, "k0");
  cmd("judge", { ok: true });
  assert.equal(d.g.players[1].score, 100);
  assert.equal(d.g.players[3].score, 0);
  assert.equal(d.g.players[1].right, 0);
});
test("bomb och ångra", () => {
  const { cmd, d } = game();
  d.g.effects.s0 = "Bomben";
  cmd("select", { index: 0 });
  cmd("show");
  cmd("buzz", {}, "k2");
  cmd("judge", { ok: false });
  assert.equal(d.g.players[2].score, -200);
  cmd("undo");
  assert.equal(d.g.pot, 0);
});
test("godkänn sabotage en gång", () => {
  const { cmd, d } = game();
  d.g.approval = true;
  d.g.players[0].hand = ["Håll käften"];
  cmd(
    "card",
    { value: "Håll käften", hand: "Håll käften", target: d.g.players[2].id },
    "k0",
  );
  assert.equal(d.g.players[2].delay, 0);
  cmd("approve", { ok: true });
  assert.equal(d.g.players[2].delay, 999);
  assert.throws(() => cmd("approve", { ok: true }));
});
test("identitet följer med till ny telefon", () => {
  const { cmd, d } = game();
  const id = d.g.players[0].id;
  cmd("code", { target: id });
  const value = d.recovery[id].id;
  cmd("recover", { value }, "ny");
  assert.equal(view(d, false, "ny").id, id);
  assert.equal(view(d, false, "k0").id, undefined);
  assert.throws(() => cmd("recover", { value }, "ny2"));
});
test("pris, slut och följande spel", () => {
  const { cmd, d } = game();
  assert.throws(() =>
    cmd("awards", { target: d.g.players[0].id, value: "Favorit" }),
  );
  cmd("finish");
  assert.equal(d.history.length, 1);
  cmd("new", {
    ids: ["s1"],
    cols: 1,
    rows: 1,
    rounds: 1,
    count: 0,
    seconds: 10,
  });
  assert.equal(d.g.players.length, 0);
  assert.equal(d.history[0].players.length, 15);
});
test("startbank har minst 350 färdiga frågor och 35 kategorier", () => {
  const { bank } = fresh();
  const ready = bank.filter((x) => !x.off);
  assert.ok(ready.length >= 350);
  assert.ok(new Set(ready.map((x) => x.c)).size >= 35);
  assert.equal(new Set(ready.map((x) => x.id)).size, ready.length);
  for (const q of ready) assert.ok(q.q && q.a && q.v > 0);
});
test("kartfråga bedöms av servern och ingen kan svara efter tiden", () => {
  const { cmd, d } = game();
  Object.assign(d.g.board[0], { type: "Karta", a: "60,18" });
  cmd("select", { index: 0 });
  cmd("show");
  cmd("answer", { value: "50,15" }, "k0");
  cmd("answer", { value: "60,18" }, "k1");
  d.g.deadline = 1;
  assert.throws(() => cmd("answer", { value: "60,18" }, "k2"));
  cmd("review");
  cmd("reveal");
  assert.equal(d.g.players[1].score, 100);
  assert.equal(d.g.players[0].score, -100);
});
test("Kaoshjulet respekterar valda och avstängda utfall även vid automatisk snurr", () => {
  for (const enabled of [true, false]) {
    const { d, cmd } = game();
    d.g.allowedWheel = enabled ? ["Alla får 200"] : [];
    d.g.frequency = 1;
    cmd("select", { index: 0, display: true });
    cmd("end");
    assert.equal(d.g.phase, enabled ? "wheel" : "board");
    assert.equal(d.g.players[0].score, enabled ? 200 : 0);
  }
});
test("alla specialrutor kan öppnas och avslutas", () => {
  for (const effect of [
    "Bomben",
    "Jackpott",
    "Kärnvapnet",
    "Identitetskris",
    "Robin Hood",
    "Julklappen",
    "Miljonären",
    "Ombytta roller",
    "Duellen",
    "Istiden",
    "Under bordet",
    "Hemliga lådan",
    "Kung för en dag",
  ]) {
    const { cmd, d } = game(),
      [x, y] = d.g.players;
    d.g.effects.s0 = effect;
    cmd("select", { index: 0, duel: [x.id, y.id] });
    cmd("show", { target: y.id, value: "1", duel: [x.id, y.id] });
    if (d.g.phase === "stake") {
      cmd("answer", { value: "250" }, "k0");
      cmd("show");
    }
    assert.equal(String(d.g.phase), "open", effect);
    cmd("buzz", {}, "k0");
    if (d.g.phase === "choose") cmd("choose", { target: y.id });
    cmd("judge", { ok: true, target: y.id });
    cmd("end");
    assert.equal(d.g.phase, "board", effect);
  }
});
test("anonym omröstning och förseglat resultat", () => {
  const { cmd, d } = game();
  d.g.board[0].type = "Majoritet";
  cmd("select", { index: 0 });
  cmd("show");
  cmd("answer", { value: "P1" }, "k0");
  cmd("answer", { value: "P2" }, "k1");
  cmd("review");
  assert.equal(Object.keys(view(d, false, "").g.answers).length, 0);
  cmd("reveal");
  assert.equal(Object.keys(view(d, false, "").g.answers).length, 0);
  assert.equal(d.g.players[0].score, 100);
  assert.equal(d.g.players[1].score, 100);
});
test("bluffmakare får inte rösta på sin egen bluff", () => {
  const { cmd, d } = game();
  d.g.board[0].type = "Bluff";
  cmd("select", { index: 0 });
  cmd("show");
  cmd("answer", { value: "X" }, "k0");
  cmd("answer", { value: "Y" }, "k1");
  cmd("review");
  assert.throws(() => cmd("vote", { value: "X" }, "k0"));
  cmd("vote", { value: d.g.board[0].a }, "k0");
  cmd("vote", { value: "X" }, "k1");
  cmd("review");
  cmd("reveal");
  assert.equal(d.g.players[0].score, 200);
});
test("gemensamma kort förbrukas en gång även efter att spelet har lästs om", () => {
  const { cmd, d } = game();
  d.g.teams = true;
  d.g.sharedCards = true;
  d.g.players[0].hand = ["Diplomatisk immunitet"];
  d.g.players[1].hand = ["Diplomatisk immunitet"];
  d.g = JSON.parse(JSON.stringify(d.g));
  cmd(
    "card",
    { value: "Diplomatisk immunitet", hand: "Diplomatisk immunitet" },
    "k1",
  );
  assert.equal(d.g.players[0].hand.length, 0);
  assert.throws(() =>
    cmd(
      "card",
      { value: "Diplomatisk immunitet", hand: "Diplomatisk immunitet" },
      "k0",
    ),
  );
});
test("egen tid, delad närmastvinst, historik och privat statistik", () => {
  const { cmd, d } = game();
  Object.assign(d.g.board[0], {
    type: "Närmast",
    a: "2",
    unit: "km",
    tolerance: 0.5,
    seconds: 7,
  });
  cmd("select", { index: 0 });
  cmd("show");
  assert.equal(d.g.deadline - d.g.open, 7000);
  cmd("answer", { value: "2" }, "k1");
  cmd("answer", { value: "2,4" }, "k2");
  cmd("review");
  cmd("reveal");
  cmd("end");
  assert.equal(d.g.players[1].score, 100);
  assert.equal(d.g.players[2].score, 100);
  assert.deepEqual(d.g.metrics[d.g.players[2].id].ranks, [1]);
  assert.deepEqual(view(d, false, "k0").g.metrics, {});
});
test("suddgummi och ångra påverkar bara valt streck", () => {
  const { cmd, d } = game();
  d.g.board[0].type = "Rita";
  cmd("select", { index: 0, target: d.g.players[0].id });
  cmd("show");
  cmd("draw", { line: [12, 10, 20, 20] }, "k0");
  cmd("draw", { value: "erase", line: [10, 8, 20, 20] }, "k0");
  assert.equal(d.g.lines[1][0], -1);
  cmd("draw", { value: "undo" }, "k0");
  assert.equal(d.g.lines.length, 1);
  assert.throws(() => cmd("draw", { value: "clear" }, "k1"));
});
test("avsluta under paus och skapa nästa lobby även från äldre sparningar", () => {
  const { d, cmd } = game();
  cmd("pause");
  cmd("finish");
  assert.equal(d.g.paused, 0);
  assert.equal(d.history[0].paused, 0);
  d.g.paused = 123456;
  assert.equal(view(d, false, "").g.paused, 0);
  cmd("new", {
    ids: ["s1"],
    cols: 1,
    rows: 1,
    rounds: 1,
    count: 0,
    seconds: 10,
  });
  assert.equal(d.g.phase, "lobby");
  assert.equal(d.g.paused, 0);
  assert.equal(d.history.length, 1);
  assert.equal(d.parked.length, 0);
});
test("spara ett pausat spel och öppna det igen med rätt spelare och återstående tid", () => {
  const { d, cmd } = game();
  cmd("select", { index: 0 });
  cmd("show");
  cmd("pause");
  const saved = d.g,
    config = {
      ids: ["s1"],
      cols: 1,
      rows: 1,
      rounds: 1,
      count: 0,
      seconds: 10,
    };
  assert.throws(() => cmd("new", config));
  assert.throws(() => cmd("new", { ...config, ids: [], parkId: saved.id }));
  assert.equal(d.parked.length, 0);
  cmd("new", { ...config, parkId: saved.id });
  assert.equal(d.g.phase, "lobby");
  assert.deepEqual(view(d, false, "k0").parked, []);
  assert.equal(view(d, true, "").parked.length, 1);
  assert.equal(d.g.players.length, 0);
  assert.throws(() => cmd("restore", { value: saved.id }));
  cmd("finish");
  cmd("restore", { value: saved.id });
  assert.equal(d.g.phase, "open");
  assert.equal(d.g.paused, saved.paused);
  assert.equal(view(d, false, "k0").id, saved.players[0].id);
  assert.equal(d.parked.length, 0);
  const now = saved.paused + 60000;
  run(d, { action: "pause", turn: d.g.turn, rev: d.rev }, true, "", now);
  assert.equal(d.g.deadline - now, saved.deadline - saved.paused);
});
test("kategorier behåller ursprung och spelkopior skyddas", () => {
  const { cmd, d } = game(),
    original = d.bank[0].c,
    copy = structuredClone(d.g.board);
  const built = d.categories.find((c) => c.name === original)!;
  cmd("category", { value: "Min nya kategori" });
  const mine = d.categories.find((c) => c.name === "Min nya kategori")!;
  assert.equal(mine.custom, true);
  assert.equal(view(d, true, "").categories[0].id, mine.id);
  assert.deepEqual(view(d, false, "k0").categories, []);
  assert.throws(() => cmd("category", { value: "min nya kategori" }));
  assert.throws(() =>
    cmd("category", { id: built.id, remove: true, old: original, ids: [] }),
  );
  assert.throws(() => cmd("category", { value: "Gästkategori" }, "k0"));
  cmd("category", {
    id: built.id,
    value: "Ny rubrik",
    description: "Beskrivning",
  });
  assert.equal(d.categories.find((c) => c.id === built.id)?.custom, false);
  const ids = d.bank.filter((x) => x.c === "Ny rubrik").map((x) => x.id);
  assert.ok(ids.length);
  cmd("category", { id: built.id, remove: true, old: "Ny rubrik", ids });
  assert.equal(
    d.bank.some((x) => ids.includes(x.id)),
    false,
  );
  assert.deepEqual(d.g.board, copy);
});
test("äldre bibliotek och importerade frågor grupperas utan att egna kategorier försvinner", () => {
  const { cmd, d } = game();
  Reflect.deleteProperty(d, "categories");
  d.bank.push({ ...d.bank[0], id: "personal", c: "Min egen" });
  const category = view(d, true, "").categories[0];
  assert.equal(category.name, "Min egen");
  cmd("delete", { value: "personal" });
  assert.ok(d.categories.some((x) => x.id === category.id));
  cmd("import", {
    items: [{ ...d.bank[0], q: "Importerad fråga", c: "Importerad" }],
  });
  assert.equal(d.categories.find((x) => x.name === "Importerad")?.custom, true);
});
test("Klassiskt läge utan kort, ruteffekter eller hjul", () => {
  const { d, cmd } = game();
  cmd("finish");
  cmd("new", {
    classic: true,
    ids: ["s0"],
    rows: 1,
    cols: 1,
    rounds: 1,
    count: 5,
    chance: 100,
    frequency: 1,
    manual: { s0: "Bomben" },
    seconds: 20,
  });
  cmd("bot", { av: 0, value: "Kim" });
  assert.deepEqual(d.g.players[0].hand, []);
  assert.deepEqual(d.g.effects, {});
  assert.equal(d.g.frequency, 0);
  cmd("board");
  assert.throws(() => cmd("wheel"));
  d.g.doubleIndex = -1;
  cmd("select", { index: 0, display: true });
  assert.equal(d.g.phase, "open");
  assert.equal(d.g.deadline - d.g.open, 20000);
  cmd("lock");
  cmd("open");
  cmd("simulate", { target: d.g.players[0].id });
  assert.equal(view(d, false, "").g.board[0].a, "");
  cmd("judge", { ok: false });
  assert.equal(view(d, false, "").g.board[0].a, d.g.board[0].a);
  assert.throws(() => cmd("open"));
});
