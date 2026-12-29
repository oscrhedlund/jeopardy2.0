import { useState } from "react";
import { LockKeyhole, LockKeyholeOpen, Trophy } from "lucide-react";
import { motion } from "motion/react";
import type { Game } from "../lib/engine";
import type { Q } from "../lib/seed";
import { eligibleFinal } from "../lib/finale";
import type { Send } from "./page";

export function FinalPicker({
  g,
  bank,
  send,
  close,
}: {
  g: Game;
  bank: Q[];
  send: Send;
  close: () => void;
}) {
  const [category, setCategory] = useState(""),
    [query, search] = useState(""),
    [id, choose] = useState("");
  const available = bank.filter((x) => eligibleFinal(x, g));
  const cats = [...new Set(available.map((q) => q.c))].sort((a, b) =>
    a.localeCompare(b, "sv"),
  );
  const questions = available
    .filter((x) => x.c === category)
    .sort((a, b) => a.v - b.v);
  return category ? (
    <>
      <button
        onClick={() => {
          setCategory("");
          choose("");
        }}
      >
        ← Byt kategori
      </button>
      <h2>{category}</h2>
      <p>Välj finalfråga. Insatsen avgör poängen.</p>
      {questions.map((x) => (
        <div key={x.id} className="choice">
          <button aria-pressed={id === x.id} onClick={() => choose(x.id)}>
            <b>
              {x.v} p · {x.type}
            </b>
            <br />
            {x.q}
          </button>
          <details>
            <summary>Facit</summary>
            {x.a} {x.unit} {x.alternatives}
          </details>
        </div>
      ))}
      <button
        className="gold"
        disabled={!id}
        onClick={async () => {
          if (await send("final", id)) close();
        }}
      >
        Starta final
      </button>
    </>
  ) : (
    <>
      <h3>Välj finalkategori</h3>
      <input
        placeholder="Sök finalkategori"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!cats.length && (
        <p>
          Inga spelbara finalfrågor utanför brädet. Lägg till en kategori i
          frågebiblioteket.
        </p>
      )}
      {cats
        .filter((x) => x.toLowerCase().includes(query.toLowerCase()))
        .map((x) => (
          <button key={x} onClick={() => setCategory(x)}>
            {x} · {available.filter((q) => q.c === x).length} frågor
          </button>
        ))}
    </>
  );
}
export function Locks({ g }: { g: Game }) {
  const bets = g.phase === "bet",
    ids = (bets ? g.betsLocked : g.answersLocked) ?? [],
    label = bets ? "insatser" : "svar";
  return (
    <div aria-live="polite">
      <b>
        {ids.length === g.players.length
          ? "Alla " + label + " är låsta!"
          : ids.length + " av " + g.players.length + " " + label + " låsta"}
      </b>
      <div className="locks">
        {g.players.map((p) => (
          <span key={p.id} className={ids.includes(p.id) ? "ready" : ""}>
            {ids.includes(p.id) ? (
              <LockKeyhole size={17} />
            ) : (
              <LockKeyholeOpen size={17} />
            )}
            {p.name}
          </span>
        ))}
      </div>
    </div>
  );
}
export function PrizeList({ g }: { g: Game }) {
  return (
    <div className="prizelist">
      {g.prizes?.map((x) => (
        <div key={x.title}>
          <b>
            {x.title} · {x.name}
          </b>
          <br />
          {x.reason}
        </div>
      ))}
    </div>
  );
}
export function FinalStage({ g, left }: { g: Game; left: number }) {
  const ph = g.phase,
    q = g.board[g.index],
    p = g.players.find((x) => x.id === g.winner),
    r = g.answers[g.winner],
    prize = g.prizes?.[g.prizeIndex];
  if (ph === "podium")
    return (
      <div>
        <h2>Kvällens pristagare</h2>
        <PrizeList g={g} />
      </div>
    );
  if (ph === "awards")
    return (
      <motion.div
        key={g.turn}
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Trophy color="#ffc438" size={70} />
        <h2>{prize?.title ?? g.notice}</h2>
        <h1>{prize?.name ?? p?.name}</h1>
        <p>{prize?.reason}</p>
        {g.prizeIndex === 0 && (
          <div className="confetti" aria-hidden>
            {Array.from({ length: 48 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 100) + "%",
                  animationDelay: (i % 12) * 0.15 + "s",
                  background: ["#ffd151", "#50e2bb", "#ef69ad"][i % 3],
                }}
              />
            ))}
          </div>
        )}
      </motion.div>
    );
  if (ph === "finalIntro" || ph === "bet")
    return (
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <strong>FINAL</strong>
        <h1>{q.c}</h1>
        {ph === "bet" && (
          <>
            <p>Lås din insats · {left} s</p>
            <Locks g={g} />
          </>
        )}
      </motion.div>
    );
  if (ph === "review")
    return (
      <div>
        <h2>Svaren är stängda</h2>
        <Locks g={g} />
      </div>
    );
  const done = ph === "finalResult";
  return (
    <div className="finalstage">
      <motion.div
        key={g.turn}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {done ? (
          <>
            <strong>Rätt svar</strong>
            <h1>
              {q.a} {q.unit}
            </h1>
            <p>Prisutdelning om {left} s</p>
          </>
        ) : p ? (
          <>
            <strong>{p.name} gissade</strong>
            <h2>{r?.text || "Inget svar"}</h2>
            {ph === "reveal" && (
              <h2>
                {r?.bet ?? 0} poäng · {r?.strategy}
              </h2>
            )}
          </>
        ) : (
          <h2>{q.q}</h2>
        )}
      </motion.div>
      <div className="finalgrid">
        {g.revealed?.map((id) => {
          const x = g.players.find((p) => p.id === id),
            a = g.answers[id];
          return (
            <div key={id}>
              <b>
                {x?.name} · {a?.bet ?? 0} p
              </b>
              <br />
              {a?.text || "Inget svar"}
              {done && (
                <strong>
                  {" "}
                  · {a?.ok ? "Rätt" : "Fel"} {(a?.change ?? 0) > 0 ? "+" : ""}
                  {a?.change ?? 0} p
                </strong>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function FinalControl({
  g,
  send,
  left,
}: {
  g: Game;
  send: Send;
  left: number;
}) {
  const ph = g.phase,
    q = g.board[g.index],
    bets = ph === "bet";
  const button = (action: string, label: string, disabled = false) => (
    <button className="gold" disabled={disabled} onClick={() => send(action)}>
      {label}
    </button>
  );
  if (ph === "awards")
    return (
      <>
        <h2>Prisutdelning</h2>
        <p>
          {g.prizes?.[g.prizeIndex]?.title} · {g.prizes?.[g.prizeIndex]?.name}
        </p>
        {g.prizes?.length
          ? button(
              "nextPrize",
              g.prizeIndex + 1 === g.prizes.length
                ? "Visa prispallen"
                : "Nästa pris",
            )
          : button("finish", "Avsluta spelet")}
      </>
    );
  if (ph === "podium")
    return (
      <>
        <PrizeList g={g} />
        {button("finish", "Avsluta spelet")}
      </>
    );
  if (ph === "finalResult")
    return (
      <>
        <h2>Facit · {q.a}</h2>Prisutdelning om {left} s
      </>
    );
  if (ph === "finalIntro")
    return (
      <>
        <h2>{q.c}</h2>
        {button("startBets", "Starta satsning")}
      </>
    );
  if (bets || ph === "final") {
    const count = (bets ? g.betsLocked : g.answersLocked)?.length ?? 0;
    return (
      <>
        <h2>{bets ? q.c : q.q}</h2>
        <p>{left} s</p>
        <Locks g={g} />
        {button(
          bets ? "ask" : "review",
          bets ? "Visa finalfråga" : "Stäng svar",
          left > 0 && count < g.players.length,
        )}
        {!bets &&
          ["Video", "Ljud", "Vad händer sen?"].includes(q.type) &&
          ["Spela", "Paus", "Fortsätt"].map((x) => (
            <button key={x} onClick={() => send("media", x)}>
              {x}
            </button>
          ))}
      </>
    );
  }
  if (ph === "review")
    return (
      <>
        <h2>Bedöm privat</h2>
        <p>
          Facit · {q.a} {q.alternatives}
        </p>
        {g.players.map((p) => {
          const r = g.answers[p.id];
          return (
            <button
              key={p.id}
              disabled={!r?.text}
              className={r?.ok ? "green" : "red"}
              onClick={() => send("mark", "", { target: p.id, ok: !r.ok })}
            >
              {r?.ok ? "✓" : "✕"} {p.name} · {r?.text || "Inget svar"}
              {r?.target && " · Kopierar resultat"}
            </button>
          );
        })}
        {button("reveal", "Börja avslöja")}
      </>
    );
  if (ph === "guess")
    return (
      <>
        <h2>{g.answers[g.winner]?.text || "Inget svar"}</h2>
        {button("showBet", "Visa insats")}
      </>
    );
  return (
    <>
      {g.order.length ? (
        <>
          <h2>Visa gissning</h2>
          {g.order.map((id) => (
            <button
              key={id}
              onClick={() => send("showGuess", "", { target: id })}
            >
              {g.players.find((p) => p.id === id)?.name}
            </button>
          ))}
        </>
      ) : (
        button("finalResult", "Visa rätt svar")
      )}
    </>
  );
}
