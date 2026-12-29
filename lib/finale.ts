import type { Game, P } from "./engine";
import type { Q } from "./seed";
export type Prize = {
  title: string;
  ids: string[];
  name: string;
  reason: string;
};
export function eligibleFinal(q: Q, g: Game) {
  if (q.off || g.board.some((x) => x.c === q.c || x.id === q.id)) return false;
  if (["Bild", "Ljud", "Video", "Vad händer sen?"].includes(q.type))
    return !!q.options?.match(/^(https?:\/\/|\/api\?asset=)/);
  return [
    "Buzzer",
    "Fritext",
    "Närmast",
    "Sant eller falskt",
    "Flerval",
  ].includes(q.type);
}
export function prizes(g: Game): Prize[] {
  const top = Math.max(...g.players.map((p) => p.score));
  const winners = g.players.filter((p) => p.score === top);
  const result = [
    {
      title: "Vinnare",
      ids: winners.map((p) => p.id),
      name: [...new Set(winners.map((p) => (g.teams ? p.team : p.name)))].join(
        " & ",
      ),
      reason: "Högst slutpoäng med " + top + " poäng!",
    },
  ];
  const pool = g.players
    .filter((p) => !winners.includes(p))
    .map((p) => ({ ...p, lot: Math.random() }));
  function award(
    title: string,
    valid: (p: P) => boolean,
    rank: (a: P, b: P) => number,
    reason: (p: P) => string,
  ) {
    const x = pool
      .filter(valid)
      .sort((a, b) => rank(a, b) || b.score - a.score || a.lot - b.lot)[0];
    if (!x) return;
    pool.splice(pool.indexOf(x), 1);
    result.push({ title, ids: [x.id], name: x.name, reason: reason(x) });
  }
  const seconds = (p: P) => p.secondBuzz ?? 0,
    loss = (p: P) => p.wagerLoss ?? 0;
  award(
    "Kvällens ”Nästan”",
    (p) => seconds(p) > 0,
    (a, b) => seconds(b) - seconds(a),
    (p) =>
      "Du var näst snabbast på knappen " +
      seconds(p) +
      (seconds(p) === 1 ? " gång" : " gånger") +
      ". Så nära!",
  );
  award(
    "Kvällens Gambler",
    (p) => loss(p) > 0 || p.wrong > 0,
    (a, b) => loss(b) - loss(a) || b.wrong - a.wrong,
    (p) =>
      loss(p)
        ? "Du förlorade " +
          loss(p) +
          " poäng på dina satsningar. Du vågade i alla fall!"
        : "Du chansade och fick " + p.wrong + " fel. Friskt vågat!",
  );
  award(
    "Blixten",
    (p) => p.buzz > 0,
    (a, b) => a.best - b.best,
    (p) => "Du tryckte efter bara " + p.best + " ms. Hann du ens läsa frågan?",
  );
  award(
    "Comebacken",
    (p) => p.comeback > 0,
    (a, b) => b.comeback - a.comeback,
    (p) =>
      "Du hämtade in " +
      p.comeback +
      " poäng från din lägstanivå. Vilken vändning!",
  );
  return result;
}
