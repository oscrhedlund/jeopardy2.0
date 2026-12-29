"use client";
import {
  FinalPicker,
  FinalStage,
  FinalControl,
  PrizeList,
  Locks,
} from "./finale";
import { CardHand } from "./hand";
import { useEffect, useState, useRef } from "react";
import {
  Tv,
  Play,
  BookOpen,
  Smartphone,
  Trophy,
  ChevronRight,
  Home,
  Volume2,
  Pause,
  Undo2,
  Settings,
  Users,
  Check,
  X,
  Plus,
  Radio,
} from "lucide-react";
import { motion } from "motion/react";
import type { Game, P, DB } from "../lib/engine";
import type { Q } from "../lib/seed";
import { types, wheel, cards } from "../lib/shared";
import { MapQuiz } from "./map";
import { Library, Setup } from "./library";
export type Send = (
  action: string,
  value?: string,
  data?: Record<string, unknown>,
) => Promise<boolean>;
type State = Pick<
  DB,
  "categories" | "recovery" | "bank" | "history" | "rev" | "templates" | "g"
> & {
  present?: string[];
  parked?: { id: string; name: string; paused: number; count: number }[];
  admin: boolean;
  id: string;
  undo: boolean;
  now: number;
};
const colors = [
  "#ffc438",
  "#64e3bb",
  "#ff746c",
  "#75bcff",
  "#ff97c5",
  "#cfda45",
];
function Avatar({ n }: { n: number }) {
  return (
    <svg className="avatar" viewBox="0 0 80 80">
      <circle cx="40" cy="40" r="39" fill={colors[n % 6]} />
      <g stroke="#07142f" strokeWidth="4" strokeLinecap="round" fill="white">
        <path
          d={
            [
              "M13 30L15 9 32 19 47 19 65 9 67 30V50Q40 86 13 50Z",
              "M17 37Q0 3 35 23L45 23Q80 3 63 37V55Q40 80 17 55Z",
              "M16 53V25H64V53Q40 79 16 53ZM40 25V10M35 10H45",
              "M14 54Q7 17 40 14Q73 17 66 54L55 65 40 57 25 65Z",
              "M12 38L20 26 17 15 33 20 44 8 48 22 65 18 62 32 70 48Q40 84 12 49Z",
            ][Math.floor(n / 6)]
          }
        />
        <path
          d={
            n % 3 === 0
              ? "M18 34H62L55 44H44L40 37 36 44H25Z"
              : "M28 34V40M52 34V40"
          }
          fill="#07142f"
        />
        <path
          d={n % 2 ? "M32 51Q40 59 48 51" : "M34 50H46Q40 64 34 50Z"}
          fill="#f35"
        />
      </g>
    </svg>
  );
}
function Logo() {
  return (
    <img
      className="logo"
      alt="Kneoppardy!"
      src="/kneoppardy.svg"
      width={804}
      height={210}
      fetchPriority="high"
    />
  );
}
function Menu({ active }: { active: boolean }) {
  return (
    <main className="menu">
      <div className="marquee">
        <div className="stars" aria-hidden="true">
          ✦　★　✦
        </div>
        <Logo />
        <div className="ribbon">FRÅGESPORT MED KNORR</div>
      </div>
      <div className="links">
        {[
          ["Starta nytt spel", "/admin/settings", Play],
          ["Fortsätt spelet", "/admin/game", Radio],
          ["Öppna TV-vy", "/tv", Tv],
          ["Anslut som deltagare", "/play", Smartphone],
          ["Frågebibliotek", "/admin/questions", BookOpen],
          ["Tidigare spel", "/results", Trophy],
        ].map(([label, url, Icon], i) =>
          i === 1 && !active ? null : (
            <a className={i === 0 ? "gold" : ""} href={String(url)} key={i}>
              <Icon />
              {String(label)}
              <ChevronRight />
            </a>
          ),
        )}
      </div>
    </main>
  );
}
const get = async (data: object) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch("/api", {
      signal: controller.signal,
      cache: "no-store",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then(async (r) => {
      if (r.status === 403)
        return {
          error:
            "Webbläsaren nekades åtkomst. Öppna adressen direkt i Safari eller Chrome.",
        };
      return r.json();
    });
  } finally {
    clearTimeout(timer);
  }
};

let audio: AudioContext | undefined;
import { SortAnswer, Photo } from "./interactive";
import { Medal, CardIcon } from "./art";
import { effect, prepareEffects, sounds } from "./effects";
export default function Page() {
  const [path, setPath] = useState(""),
    [d, set] = useState<State>(),
    [error, err] = useState(""),
    [now, tick] = useState(0),
    [online, status] = useState(true),
    [pin, code] = useState("");
  const latest = useRef<State | undefined>(undefined),
    offset = useRef(0);
  const [pending, lock] = useState(false);
  const host = path.startsWith("/admin") || path === "/results";
  const send: Send = async (action, value = "", extra = {}) => {
    const old = latest.current;
    const control = path === "/admin/game" && action !== "read";
    if (control) lock(true);
    try {
      const r = await get({
        action,
        value,
        role: host ? "admin" : "guest",
        screen: path.slice(1),
        rev: old?.rev,
        admin: old?.admin,
        turn: old?.g.turn,
        ...extra,
      });
      status(true);
      if (r.error) {
        if (
          action === "startAwards" ||
          (action === "buzz" && r.error.startsWith("Spelvyn"))
        )
          return false;
        err(r.error);
        setTimeout(() => err(""), 3500);
        return false;
      }
      offset.current = r.now - Date.now();
      if (
        !r.g &&
        r.present &&
        latest.current &&
        JSON.stringify(r.present) !== JSON.stringify(latest.current.present)
      ) {
        latest.current = { ...latest.current, present: r.present };
        set(latest.current);
      }
      if (
        r.g &&
        (!latest.current ||
          r.rev > latest.current.rev ||
          (r.rev === latest.current.rev &&
            (action !== "read" || old === latest.current)))
      ) {
        latest.current = r;
        set(r);
      }
      return true;
    } catch {
      status(false);
      return false;
    } finally {
      if (control) lock(false);
    }
  };
  useEffect(() => setPath(location.pathname), []);
  useEffect(() => {
    if (!path) return;
    let live = true,
      close = () => {},
      timer: ReturnType<typeof setTimeout>,
      ms = path === "/" ? 4000 : 420;
    async function poll() {
      await send("read");
      if (live) timer = setTimeout(poll, ms);
    }
    poll();
    fetch("/api")
      .then((r) => r.json())
      .then(async (token) => {
        if (token && live) {
          const { Realtime } = await import("ably");
          const c = new Realtime({ authUrl: "/api" });
          close = () => c.close();
          c.connection.on("connected", () => (ms = 5000));
          c.connection.on("disconnected", () => (ms = 500));
          c.channels.get("studio").subscribe("sync", () => {
            void send("read");
          });
        }
      })
      .catch(() => {});
    const clock = setInterval(() => tick(Date.now() + offset.current), 100);
    const wake = () => {
      if (!document.hidden) {
        send("read");
        navigator.wakeLock?.request("screen").catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => {
      live = false;
      close();
      clearTimeout(timer);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", wake);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  const g = d?.g;
  useEffect(() => {
    if (
      g?.phase !== "finalResult" ||
      g.paused ||
      !["/tv", "/admin/game"].includes(path)
    )
      return;
    const tick = () => {
      if (Date.now() + offset.current >= g.deadline) void send("startAwards");
    };
    const timer = setInterval(tick, 400);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g?.phase, g?.deadline, g?.paused, path]);
  if (!d || !g)
    return (
      <main className="center">
        <Logo />
        {error ||
          (!online
            ? "Ingen kontakt med spelservern. Använd samma wifi som datorn och öppna QR-länken i Safari eller Chrome."
            : "Ansluter till studion…")}
        <a
          href="/play"
          className="retry"
          onClick={(e) => {
            e.preventDefault();
            location.reload();
          }}
        >
          Försök igen
        </a>
      </main>
    );
  const active = !["idle", "finished"].includes(g.phase);
  const left = Math.max(0, Math.ceil((g.deadline - (g.paused || now)) / 1000));
  return (
    <>
      {(error || !online) && <aside>{online ? error : "Återansluter…"}</aside>}
      {host && (
        <header>
          <a href="/">
            <Home />
          </a>
          <a href="/admin">
            <Logo />
          </a>
          <b>{g.name}</b>
          {d.admin && (
            <>
              <a href="/admin/questions">
                <BookOpen />
              </a>
              <a href="/admin/settings">
                <Settings />
              </a>
              <button onClick={() => send("logout")}>Logga ut</button>
            </>
          )}
        </header>
      )}
      {host && !d.admin ? (
        <form
          className="center"
          onSubmit={(e) => {
            e.preventDefault();
            send("login", pin);
          }}
        >
          <h1>Spelledare</h1>
          <input
            type="password"
            inputMode="numeric"
            placeholder="Din PIN"
            value={pin}
            onChange={(e) => code(e.target.value)}
          />
          <button className="gold">Logga in</button>
        </form>
      ) : path === "/admin/questions" ? (
        <Library items={d.categories} bank={d.bank} send={send} />
      ) : path === "/admin/settings" ? (
        <Setup
          items={d.categories}
          bank={d.bank}
          templates={d.templates}
          send={send}
          active={active}
          paused={active && g.paused ? { id: g.id, name: g.name } : undefined}
        />
      ) : path === "/results" ? (
        <main className="wrap">
          <h1>Tidigare spel</h1>
          {active && !!g.paused && (
            <a href="/admin/game">Till pausat spel • {g.name}</a>
          )}
          {!!d.parked?.length && (
            <section>
              <h2>Sparade pauser</h2>
              {active && !g.paused && (
                <p>Pausa eller avsluta det pågående spelet först.</p>
              )}
              {d.parked.map((x) => (
                <div key={x.id} className="row">
                  <strong>{x.name}</strong>
                  <span>
                    {x.count} spelade frågor •{" "}
                    {new Date(x.paused).toLocaleString("sv-SE")}
                  </span>
                  <button
                    disabled={active && !g.paused}
                    onClick={async () => {
                      if (await send("restore", x.id, { parkId: g.id }))
                        window.location.replace("/admin/game");
                    }}
                  >
                    Öppna pausat spel
                  </button>
                </div>
              ))}
            </section>
          )}
          {!d.history.length && "Inga avslutade spel ännu."}
          {d.history.map((x) => (
            <details key={x.id}>
              <summary>
                {x.name} • {x.used.length} frågor
              </summary>
              <PrizeList g={x} />
              <Scores g={x} />
              {x.players.map((p) => {
                const m = x.metrics?.[p.id],
                  total = p.right + p.wrong;
                return (
                  <details key={p.id}>
                    <summary>
                      {p.name} · {p.right} rätt · {p.wrong} fel ·{" "}
                      {total ? Math.round((p.right / total) * 100) + " %" : "–"}
                    </summary>
                    <p>
                      {p.buzz} buzzningar · Snabbast{" "}
                      {p.best ? p.best + " ms" : "–"} · {p.duels} vunna dueller
                    </p>
                    <p>
                      Vunnet {p.won} · Förlorat {p.lost} · Högst {p.high} ·
                      Lägst {p.low} · Satsning {p.stake}
                    </p>
                    <p>
                      {p.played} kort · {p.sabotage} sabotage · {p.hit} mottagna
                    </p>
                    {m && (
                      <>
                        <p>
                          {Math.round(m.lead / 1000)} s i ledning · {m.negative}{" "}
                          frågor på minus · Svarstid i snitt{" "}
                          {m.times.length
                            ? (
                                m.times.reduce((a, b) => a + b, 0) /
                                m.times.length /
                                1000
                              ).toFixed(1) + " s"
                            : "–"}
                        </p>
                        <p>
                          Placering efter varje fråga　{m.ranks.join(" → ")}
                        </p>
                        <p>Poäng　{m.scores.join(" → ")}</p>
                      </>
                    )}
                  </details>
                );
              })}
              {x.log.join(" · ")}
            </details>
          ))}
        </main>
      ) : path === "/tv" ? (
        <TV g={g} left={left} now={now} />
      ) : path === "/play" ? (
        <Phone
          error={error}
          g={g}
          me={g.players.find((p) => p.id === d.id)}
          send={send}
          left={left}
          now={now}
        />
      ) : path === "/admin/game" && active ? (
        <fieldset disabled={pending} style={{ display: "contents" }}>
          <Console d={d} send={send} left={left} spinning={now < g.spinUntil} />
        </fieldset>
      ) : (
        <Menu active={active} />
      )}
    </>
  );
}
function Scores({
  g,
  select,
  present,
}: {
  present?: string[];
  g: Game;
  select?: (x: P) => void;
}) {
  return (
    <div className="scores">
      {[...g.players]
        .sort((a, b) => b.score - a.score)
        .map((p, i) => (
          <div key={p.id} onClick={() => select?.(p)}>
            <Avatar n={p.av} />
            <div>
              {g.teams && (
                <span
                  style={{
                    color: g.teamList?.find((t) => t.name === p.team)?.color,
                  }}
                >
                  {p.team} •{" "}
                </span>
              )}
              {p.name}
              {g.captains &&
              g.teams &&
              g.players.find((x) => x.team === p.team)?.id === p.id
                ? " (K)"
                : ""}
              {p.locked ? " ×" : ""}
              {select && (
                <small>
                  {present &&
                    (p.bot
                      ? "Test · "
                      : present.includes(p.id)
                        ? "Online · "
                        : "Frånkopplad · ")}
                  {p.right} rätt · {p.wrong} fel{" "}
                  {!g.classic && ` · ${p.hand.length} kort`}
                </small>
              )}
            </div>
            <motion.strong
              key={p.score}
              initial={{ scale: 1.35 }}
              animate={{ scale: 1 }}
            >
              {g.hidden && !select ? "–" : p.score}
            </motion.strong>
          </div>
        ))}
    </div>
  );
}
function Board({ g, select }: { g: Game; select?: (i: number) => void }) {
  const from = (g.round - 1) * g.size,
    items = g.board.slice(from, from + g.size);
  const cats = [...new Set(items.map((x) => x.c))];
  return (
    <div
      className="board"
      style={{
        gridTemplateColumns: "repeat(" + cats.length + ",minmax(0,1fr))",
      }}
    >
      {cats.map((c) => (
        <div key={c}>
          <b>{c}</b>
          {items.map(
            (x, i) =>
              x.c === c && (
                <button
                  key={x.id}
                  disabled={g.used.includes(x.id) || !select}
                  onClick={() => select?.(from + i)}
                >
                  {g.used.includes(x.id) ? "✓" : x.v}
                  {select && <small>{g.effects[x.id] || x.type}</small>}
                </button>
              ),
          )}
        </div>
      ))}
    </div>
  );
}
function Sketch({ g, send }: { g: Game; send?: Send }) {
  const [points, set] = useState<number[]>([]);
  const [eraser, erase] = useState(false);
  return (
    <>
      <svg
        style={{
          touchAction: "none",
          width: "100%",
          maxHeight: "42vh",
          background: "white",
        }}
        viewBox="0 0 1000 600"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          set([]);
        }}
        onPointerMove={(e) => {
          if (!send || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = e.currentTarget.getBoundingClientRect();
          set([
            ...points,
            Math.max(
              0,
              Math.min(1000, ((e.clientX - r.left) * 1000) / r.width),
            ),
            Math.max(0, Math.min(600, ((e.clientY - r.top) * 600) / r.height)),
          ]);
        }}
        onPointerUp={() => {
          if (send && points.length)
            send("draw", eraser ? "erase" : "", {
              line: points.slice(0, 5000),
            });
          set([]);
        }}
      >
        {[...g.lines, eraser ? [-1, ...points] : points].map((l, i) => (
          <polyline
            points={(l[0] === -1 ? l.slice(1) : l).join(" ")}
            key={i}
            fill="none"
            stroke={l[0] === -1 ? "white" : "#07142f"}
            strokeWidth={l[0] === -1 ? 42 : 7}
            strokeLinecap="round"
          />
        ))}
      </svg>
      {send && (
        <>
          <button
            className={eraser ? "gold" : ""}
            onClick={() => erase(!eraser)}
          >
            {eraser ? "Byt till penna" : "Suddgummi"}
          </button>
          <button onClick={() => send("draw", "undo")}>Ångra</button>
          <button onClick={() => send("draw", "clear")}>Rensa</button>
        </>
      )}
    </>
  );
}
function Clip({
  src,
  enabled,
  command,
  cue,
  position,
}: {
  src: string;
  enabled: boolean;
  command: string;
  cue: string;
  position: { current: { cue: string; time: number } };
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    if (!enabled) return;
    if (position.current.cue === cue) el.currentTime = position.current.time;
    else if (command === "Omstart") el.currentTime = 0;
    if (command === "Paus") el.pause();
    else void el.play().catch(() => {});
    return () => {
      position.current = { cue, time: el.currentTime };
      el.pause();
    };
  }, [enabled, command, cue, position]);
  return (
    <div style={{ margin: "3vh auto", width: "min(580px,80vw)" }}>
      <audio
        style={{ width: "100%" }}
        aria-label="Musikfråga"
        controls
        preload="auto"
        ref={ref}
        src={src}
        onError={() => fail(true)}
      />
      {failed && (
        <p>Ljudet kunde inte spelas. Kontrollera filen i frågebiblioteket.</p>
      )}
    </div>
  );
}
function StartWheel({ g }: { g: Game }) {
  const step = 360 / g.players.length;
  const index = g.players.findIndex((x) => x.id === g.chooserId);
  return (
    <div style={{ textAlign: "center" }}>
      <h2>Vem väljer första kategorin?</h2>
      <div style={{ color: "#ffc438" }}>▼</div>
      <motion.div
        initial={{ rotate: 0 }}
        animate={{ rotate: 1800 - index * step }}
        transition={{ duration: 3.85, ease: [0.15, 0.65, 0.25, 1] }}
        style={{
          width: "min(52vh,75vw)",
          aspectRatio: 1,
          margin: "auto",
          borderRadius: "50%",
          position: "relative",
          border: "5px solid white",
          background:
            "conic-gradient(from " +
            -step / 2 +
            "deg, " +
            g.players
              .map(
                (_, i) =>
                  colors[i % colors.length] +
                  " " +
                  i * step +
                  "deg " +
                  (i + 1) * step +
                  "deg",
              )
              .join(",") +
            ")",
        }}
      >
        {g.players.map((x, i) => (
          <b
            key={x.id}
            style={{
              position: "absolute",
              left: "62%",
              top: "50%",
              width: "35%",
              transformOrigin: "-34.2857% 50%",
              transform: "translateY(-50%) rotate(" + (i * step - 90) + "deg)",
              color: "#101932",
              fontSize: "min(2.2vh,3vw)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {x.name}
          </b>
        ))}
      </motion.div>
    </div>
  );
}
function DoubleForm({ g, send }: { g: Game; send: Send }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send("doubleBet", String(new FormData(e.currentTarget).get("points")));
      }}
    >
      <label>
        Insats (1–{g.doubleLimit} poäng)
        <input
          required
          type="number"
          inputMode="numeric"
          name="points"
          min={1}
          max={g.doubleLimit}
          defaultValue={g.doubleLimit}
        />
      </label>
      <p>Vid fel svar dras hela insatsen. Du kan hamna på minus.</p>
      <button className="gold" type="submit">
        Satsa
      </button>
    </form>
  );
}
function TV({ g, left, now }: { g: Game; left: number; now: number }) {
  const [qr, setQR] = useState({ qr: "", url: "" }),
    [on, enable] = useState(false);
  const played = useRef("");
  const clipPosition = useRef({ cue: "", time: 0 });
  const media = useRef<HTMLVideoElement>(null);
  const phase = g.phase,
    q = g.board[g.index],
    winner = g.players.find((x) => x.id === g.winner);
  useEffect(() => {
    let active = true;
    let retry: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const result = await get({ action: "qr" });
        if (active) setQR(result);
      } catch {
        if (active) retry = setTimeout(refresh, 2000);
      }
    }
    refresh();
    return () => {
      active = false;
      clearTimeout(retry);
    };
  }, []);
  useEffect(() => {
    if (!on) return;
    if (g.cue !== played.current && audio && g.sound) {
      if (g.sound === "Stopp") {
        audio.close();
        audio = new AudioContext();
      } else effect(audio, g.sound, g.manual ? g.boardVolume : g.volume);
    }
    played.current = g.cue;
    const el = media.current;
    if (el) {
      if (g.paused || g.media === "Paus" || g.sound === "Stopp") el.pause();
      else if (g.media) {
        if (g.media === "Omstart") el.currentTime = 0;
        el.play().catch(() => {});
      }
    }
  }, [
    g.cue,
    g.sound,
    g.media,
    g.paused,
    on,
    g.manual,
    g.boardVolume,
    g.volume,
  ]);
  return (
    <main className="tv">
      <div className="row">
        <Logo />

        {g.deadline > 0 && <strong>{left} s</strong>}
        {!on && (
          <button
            onClick={() => {
              audio = new AudioContext();
              audio.resume();
              prepareEffects(audio);
              enable(true);
              document.documentElement.requestFullscreen?.().catch(() => {});
            }}
          >
            <Volume2 /> Starta ljud & helskärm
          </button>
        )}
      </div>
      {g.showQR ? (
        <div className="lobby">
          <div>
            <h1>Anslut till spelet</h1>
            {qr.qr && <img src={qr.qr} alt="Anslut" />}
            <p>{qr.url}</p>
          </div>
        </div>
      ) : g.paused ? (
        <h1>Paus</h1>
      ) : phase === "idle" ? (
        <div>
          <Logo />
          <h2>Väntar på spel</h2>
        </div>
      ) : phase === "lobby" ? (
        <div className="lobby">
          <div>
            <h1>Häng med!</h1>
            {qr.qr && <img alt="Anslut" src={qr.qr} />}
            <p>{qr.url}</p>
          </div>
          <Scores g={g} />
        </div>
      ) : phase === "board" && now < g.spinUntil ? (
        <StartWheel g={g} />
      ) : phase === "doubleBet" ? (
        <section>
          <h1>Dubbeln!</h1>
          <h2>{winner?.name} väljer insats</h2>
          <p>{q.c}</p>
        </section>
      ) : phase === "board" ? (
        <>
          <h2>
            {cards.map(
              (c) =>
                g.notice.endsWith("• " + c) && <CardIcon key={c} name={c} />,
            )}
            {g.notice} {g.chooser && g.chooser + " väljer kategori"}
          </h2>
          <Board g={g} />
        </>
      ) : phase === "wheel" ? (
        <div>
          <motion.div
            className="wheel"
            animate={{ rotate: 1800 - (g.spin * 360) / wheel.length }}
            transition={{ duration: 4, ease: [0.32, 0.01, 0.1, 1] }}
          >
            {wheel.map((_, i) => (
              <b
                key={i}
                style={{
                  transform:
                    "rotate(" +
                    (i * 360) / wheel.length +
                    "deg) translateY(-18vh)",
                }}
              >
                {i + 1}
              </b>
            ))}
          </motion.div>
          <motion.h2
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 4 }}
          >
            {g.notice}
          </motion.h2>
        </div>
      ) : g.final && !["finished", "final"].includes(phase) ? (
        <div className="presentation">
          {phase === "awards" &&
            g.prizes?.[g.prizeIndex]?.ids.map((id) => (
              <Avatar
                key={id}
                n={g.players.find((p) => p.id === id)?.av ?? 0}
              />
            ))}
          <FinalStage g={g} left={left} />
        </div>
      ) : ["finished", "awards"].includes(phase) ? (
        <div>
          {phase === "awards" ? (
            <Medal title={g.notice} />
          ) : (
            <Trophy size={110} style={{ margin: "auto", color: "#ffd34e" }} />
          )}
          <h1>
            {phase === "finished"
              ? "Vinnare • " +
                [
                  ...new Set(
                    g.players
                      .filter(
                        (x) =>
                          x.score ===
                          Math.max(...g.players.map((p) => p.score)),
                      )
                      .map((x) => (g.teams ? x.team : x.name)),
                  ),
                ].join(" & ")
              : g.notice}
          </h1>
          {phase === "awards" && winner && (
            <motion.h2 initial={{ scale: 0.2 }} animate={{ scale: 1 }}>
              <Avatar n={winner.av} /> {winner.name}
            </motion.h2>
          )}
        </div>
      ) : (
        <motion.section
          key={q?.id || g.turn}
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          {["answering", "choose", "right", "wrong"].includes(phase) ? (
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h2>
                <Avatar n={winner?.av ?? 0} /> {winner?.name}{" "}
                {phase === "choose"
                  ? "väljer svarande"
                  : phase === "answering"
                    ? "svarar"
                    : ""}
              </h2>
              {(phase === "right" || phase === "wrong") && (
                <>
                  <h2
                    style={{ color: phase === "right" ? "#70ffb3" : "#ff9898" }}
                  >
                    {phase === "right" ? "✓ Rätt!" : "✕ Fel!"}
                  </h2>
                  <strong>Rätt svar</strong>
                  <h1>
                    {q.a} {q.unit}
                  </h1>
                  <p>
                    {g.doubleStake > 0 &&
                      (phase === "right" ? "+" : "−") + g.doubleStake + " p • "}
                    {g.chooser} väljer kategori
                  </p>
                  <p>{g.roast}</p>
                </>
              )}
            </motion.div>
          ) : (
            <>
              <strong>
                {q?.c}　
                {phase === "doubleAnswer"
                  ? "Dubbeln • " + winner?.name + " satsar " + g.doubleStake
                  : q?.v}{" "}
                p
              </strong>
              <h1>
                {phase === "preview"
                  ? "Gör er redo!"
                  : ["bet", "stake"].includes(phase)
                    ? "Satsa i hemlighet"
                    : q?.q}
              </h1>
              {phase === "final" && (
                <>
                  <Locks g={g} />
                  <b>{left} s</b>
                  {q.type === "Flerval" && (
                    <p>{q.options?.split("|").join(" · ")}</p>
                  )}
                </>
              )}
              {q?.type === "Karta" && (
                <MapQuiz
                  correct={phase === "solution" ? q.a : undefined}
                  answers={
                    phase === "solution"
                      ? Object.entries(g.answers).map(([id, r]) => ({
                          name:
                            g.players.find((x) => x.id === id)?.name || "Gäst",
                          text: r.text,
                        }))
                      : []
                  }
                />
              )}
              {q?.type === "Rita" && <Sketch g={g} />}
              {q?.type === "Bild" && (
                <Photo
                  key={q.id}
                  q={q}
                  fraction={
                    phase === "solution"
                      ? 1
                      : phase === "open"
                        ? Math.min(
                            1,
                            Math.max(
                              0,
                              ((g.paused || now) - g.open) /
                                (1000 * (q.seconds || g.seconds)),
                            ),
                          )
                        : phase === "shown"
                          ? 0
                          : 1
                  }
                />
              )}
              {q?.type === "Ljud" && q.options && g.media && (
                <Clip
                  src={q.options}
                  enabled={on}
                  command={g.media}
                  cue={g.mediaCue}
                  position={clipPosition}
                />
              )}
              {["Video", "Vad händer sen?"].includes(q?.type) && (
                <video
                  ref={media}
                  src={q.options}
                  onTimeUpdate={(e) => {
                    if (
                      q.type === "Vad händer sen?" &&
                      g.media !== "Fortsätt" &&
                      e.currentTarget.currentTime >=
                        Number(q.options?.split("#")[1] || 5)
                    )
                      e.currentTarget.pause();
                  }}
                />
              )}
              {g.notice && (
                <motion.h3
                  key={g.notice}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                >
                  {cards.map(
                    (c) =>
                      g.notice.endsWith("• " + c) && (
                        <CardIcon key={c} name={c} />
                      ),
                  )}
                  {g.notice}
                </motion.h3>
              )}
              {phase === "solution" && (
                <>
                  <h2>
                    {q.a} {q.unit}
                  </h2>
                  <p>{q.fact}</p>
                  {q.type === "Närmast" && (
                    <div className="near">
                      {Object.entries(g.answers)
                        .sort(
                          (a, b) =>
                            Math.abs(
                              +a[1].text.replace(",", ".") - Number(q.a),
                            ) -
                            Math.abs(
                              +b[1].text.replace(",", ".") - Number(q.a),
                            ),
                        )
                        .map(([id, x], i) => (
                          <motion.b
                            key={id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.16 }}
                            style={{ color: x.ok ? "#ffdb62" : "#fff8e8" }}
                          >
                            {g.players.find((p) => p.id === id)?.name}　{x.text}{" "}
                            {q.unit}
                          </motion.b>
                        ))}
                    </div>
                  )}
                  {q.type !== "Karta" &&
                    q.type !== "Närmast" &&
                    Object.entries(g.answers).map(([id, x]) => (
                      <span key={id}>
                        {g.players.find((p) => p.id === id)?.name} {x.text}　
                      </span>
                    ))}
                </>
              )}
              {phase === "open" && <b>{left ? "Svara nu" : "Tiden är ute"}</b>}
              <p>{g.roast}</p>
            </>
          )}
        </motion.section>
      )}
      {phase !== "lobby" &&
        (!g.final || ["finished", "podium"].includes(phase)) && (
          <Scores g={g} />
        )}
    </main>
  );
}

function Phone({
  error,
  g,
  me,
  send,
  left,
  now,
}: {
  g: Game;
  me?: P;
  error: string;
  send: Send;
  left: number;
  now: number;
}) {
  const [guess, predict] = useState(0);
  const [name, set] = useState(""),
    [av, avatar] = useState(0),
    [team, group] = useState(g.teamList?.[0]?.name || "Röd"),
    [answer, write] = useState(""),
    [strategy, choose] = useState("Klassikern"),
    [target, aim] = useState("");
  const q = g.board[g.index],
    ph = g.phase;
  if (ph === "idle")
    return (
      <main className="center">
        <Logo />
        Väntar på spel…
      </main>
    );
  if (ph === "finished")
    return (
      <main className="phone">
        <h1>Slutresultat</h1>
        <Scores g={g} />
      </main>
    );
  if (!me)
    return (
      <main className="phone">
        <Logo />
        <h2>{g.name}</h2>
        <input
          placeholder="Ditt namn"
          maxLength={24}
          value={name}
          onChange={(e) => set(e.target.value)}
        />
        <div className="avatars">
          {Array.from({ length: 30 }, (_, i) => (
            <button
              key={i}
              className={av === i ? "gold" : ""}
              onClick={() => avatar(i)}
            >
              <Avatar n={i} />
            </button>
          ))}
        </div>
        {g.teams && (
          <select onChange={(e) => group(e.target.value)}>
            {(g.teamList || [{ name: "Röd" }, { name: "Blå" }]).map((x) => (
              <option key={x.name}>{x.name}</option>
            ))}
          </select>
        )}
        <button
          className="gold"
          onClick={() => send("join", name, { av, team })}
        >
          Anslut till spelet
        </button>
        <button
          onClick={() => {
            const s = prompt("Återanslutningskod från spelledaren");
            if (s) send("recover", s);
          }}
        >
          Bytt telefon?
        </button>
      </main>
    );
  const r = g.answers[me.id],
    options =
      ph === "vote"
        ? g.choices
        : q?.type === "Majoritet"
          ? g.players.map((x) => x.name)
          : q?.type === "Sant eller falskt"
            ? ["Sant", "Falskt"]
            : q?.type === "Flerval"
              ? q.options?.split("|")
              : null;
  const draw = q?.type === "Rita" && me.id === g.drawer;
  const captain =
    !g.teams ||
    !g.captains ||
    g.players.find((y) => y.team === me.team)?.id === me.id;
  const late =
    g.buzzWindow &&
    ["answering", "choose"].includes(ph) &&
    now <= g.buzzWindow.until &&
    now >= g.buzzWindow.opened + me.delay * 1000;
  const active =
    (!g.forced || g.forced === me.id) &&
    me.id !== g.buddy &&
    captain &&
    (ph === "open" || !!late) &&
    (left > 0 || !!late) &&
    !g.out.includes(me.id) &&
    !me.locked &&
    (late || q.type === "Reaktion" || now >= g.open + me.delay * 1000) &&
    (q.type !== "Duell" || g.duel.includes(me.id));
  const sendAnswer = (v: string) =>
    send(ph === "vote" ? "vote" : "answer", v, {
      strategy,
      target,
      guess,
    }).then((ok) => {
      if (ok) write("");
    });
  return (
    <main className="phone">
      <div className="row">
        <Avatar n={me.av} />
        <b>
          {me.name} {g.teams && me.team}
        </b>
        <strong>{!g.hidden && me.score + " p"}</strong>
      </div>
      {g.paused ? (
        <h1>Paus</h1>
      ) : g.final && !["bet", "final"].includes(ph) ? (
        <FinalStage g={g} left={left} />
      ) : ph === "doubleBet" || ph === "doubleAnswer" ? (
        <>
          <h1>Dubbeln!</h1>
          {ph === "doubleBet" ? (
            me.id === g.winner ? (
              <DoubleForm g={g} send={send} />
            ) : (
              <p>{g.chooser} väljer insats</p>
            )
          ) : (
            <>
              <b>
                {g.chooser} svarar för {g.doubleStake} poäng
              </b>
              <h2>{q.q}</h2>
            </>
          )}
        </>
      ) : (
        <>
          <h3>
            {ph === "lobby"
              ? "Du är med!"
              : ph === "board"
                ? now < g.spinUntil
                  ? "Hjulet snurrar…"
                  : g.chooser + " väljer kategori"
                : ["bet", "stake"].includes(ph)
                  ? ph === "bet"
                    ? q.c + " · Hemlig satsning"
                    : "Hemlig satsning"
                  : q?.q || "Gör dig redo"}
          </h3>
          {g.deadline > 0 && <strong>{left} s</strong>}
          {ph === "wheel" && (g.spin === 15 || me.id === g.wheelPlayer) ? (
            <div>
              <h2>{g.notice}</h2>
              {g.wheelVotes[me.id]
                ? "Röst registrerad"
                : g.players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => send("nominate", "", { target: p.id })}
                    >
                      {p.name}
                    </button>
                  ))}
            </div>
          ) : ph === "open" && q.type === "Karta" ? (
            r ? (
              <h2>Inskickat!</h2>
            ) : (
              <MapQuiz submit={sendAnswer} />
            )
          ) : draw ? (
            <>
              <h2>{q.a}</h2>
              <Sketch g={g} send={send} />
            </>
          ) : ph === "vote" ||
            ph === "final" ||
            ph === "bet" ||
            ph === "stake" ||
            (ph === "open" &&
              [
                "Majoritet",
                "Flerval",
                "Sant eller falskt",
                "Rangordna",
                "Fritext",
                "Bluff",
                "Närmast",
              ].includes(q.type)) ? (
            (
              ["bet", "stake"].includes(ph)
                ? !!r
                : ph === "vote"
                  ? !!r?.vote
                  : !!r?.text
            ) ? (
              <h2>
                {ph === "bet"
                  ? "🔒 Insats låst"
                  : ph === "final"
                    ? "🔒 Svar låst"
                    : "Inskickat!"}
              </h2>
            ) : g.final && left === 0 ? (
              <h2>Tiden är ute</h2>
            ) : (
              <div className="stack">
                {ph === "bet" && (
                  <select
                    value={strategy}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {[
                      "Klassikern",
                      "Fegisen",
                      "Galningen",
                      "Parasiten",
                      "Oraklet",
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                )}
                {ph === "bet" && strategy === "Parasiten" && (
                  <select value={target} onChange={(e) => aim(e.target.value)}>
                    <option value="">Kopiera resultat från</option>
                    {g.players
                      .filter((x) => x.id !== me.id)
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                  </select>
                )}
                {ph === "bet" && strategy === "Oraklet" && (
                  <label>
                    Hur många andra svarar rätt? +500 vid träff
                    <input
                      type="number"
                      min="0"
                      max={g.players.length - 1}
                      value={guess}
                      onChange={(e) => predict(+e.target.value)}
                    />
                  </label>
                )}
                {q?.type === "Rangordna" && ph === "open" ? (
                  <SortAnswer
                    key={q.id}
                    options={q.options || ""}
                    submit={sendAnswer}
                  />
                ) : options && ph !== "final" ? (
                  options.map((x, i) => (
                    <button key={i} onClick={() => sendAnswer(x)}>
                      {x}
                    </button>
                  ))
                ) : (
                  <>
                    <input
                      value={answer}
                      inputMode={
                        ph === "bet" || q?.type === "Närmast"
                          ? "decimal"
                          : "text"
                      }
                      placeholder={
                        ph === "stake"
                          ? "0 – " + Math.max(500, me.score)
                          : ph === "bet"
                            ? Math.min(
                                g.minBet,
                                me.score > 0 ? me.score : g.zeroBet,
                              ) +
                              " – " +
                              Math.min(
                                g.maxBet,
                                me.score > 0 ? me.score : g.zeroBet,
                              )
                            : q?.type === "Bluff"
                              ? "Skriv ett lurigt svar"
                              : q?.unit
                                ? "Ditt svar i " + q.unit
                                : "Ditt svar"
                      }
                      onChange={(e) => write(e.target.value)}
                    />
                    <button className="gold" onClick={() => sendAnswer(answer)}>
                      {ph === "bet"
                        ? "Lås insats"
                        : ph === "final"
                          ? "Lås svar"
                          : "Skicka"}
                    </button>
                  </>
                )}
              </div>
            )
          ) : (
            <button
              aria-label="Buzzer"
              className="buzz"
              disabled={!active}
              onPointerDown={() => {
                if (active) {
                  navigator.vibrate?.(35);
                  send("buzz", "", late ? { turn: g.buzzWindow?.turn } : {});
                }
              }}
              onClick={(e) => {
                if (e.detail === 0)
                  send("buzz", "", late ? { turn: g.buzzWindow?.turn } : {});
              }}
            >
              {g.out.includes(me.id)
                ? "Ute"
                : !captain
                  ? "Kapten buzzar"
                  : me.locked
                    ? "Låst"
                    : late
                      ? "TRYCK!"
                      : ph === "answering"
                        ? g.winner === me.id
                          ? "Du var först!"
                          : "För sent"
                        : active
                          ? now >= g.open
                            ? "TRYCK!"
                            : "Vänta…"
                          : ph === "right"
                            ? "Rätt!"
                            : ph === "solution"
                              ? q.a
                              : "Väntar"}
            </button>
          )}
          {me.shield && <b>{me.shield}</b>}
          {!g.classic && !g.final && (
            <CardHand g={g} me={me} now={now} send={send} error={error} />
          )}
        </>
      )}
    </main>
  );
}
function Console({
  d,
  send,
  left,
  spinning,
}: {
  spinning: boolean;
  d: State;
  send: Send;
  left: number;
}) {
  const g = d.g,
    ph = g.phase,
    q = g.board[g.index],
    winner = g.players.find((x) => x.id === g.winner);
  const [panel, show] = useState(""),
    [target, aim] = useState(""),
    [other, second] = useState("");
  const t = g.players.find((x) => x.id === target);
  const btn = (a: string, label: string, v = "", style = "", data = {}) => (
    <button key={a + label} className={style} onClick={() => send(a, v, data)}>
      {label}
    </button>
  );
  const players = (v: string, change: (s: string) => void) => (
    <select value={v} onChange={(e) => change(e.target.value)}>
      <option value="">Välj deltagare</option>
      {g.players.map((x) => (
        <option key={x.id} value={x.id}>
          {x.name}
        </option>
      ))}
    </select>
  );
  return (
    <main className="console">
      <div className="bar">
        <b>
          Omgång {g.round} • {g.used.length}/{g.size * g.rounds}
        </b>
        <Users />
        {d.present
          ? g.players.filter((x) => x.bot || d.present?.includes(x.id)).length +
            "/"
          : ""}
        {g.players.length}
        {d.present && (
          <small>TV {d.present.includes("tv") ? "ansluten" : "offline"}</small>
        )}
        <button onClick={() => send("pause")}>
          <Pause />
          {g.paused ? "Fortsätt" : "Paus"}
        </button>
        <button disabled={!d.undo} onClick={() => send("undo")}>
          <Undo2 />
          Ångra
        </button>
        <button disabled={g.final} onClick={() => send("qrToggle")}>
          {g.showQR ? "Dölj QR" : "Visa QR"}
        </button>
        <button onClick={() => show("Regi")}>Regi</button>
      </div>
      {g.requests.length > 0 && (
        <div className="bar">
          {g.players.find((p) => p.id === g.requests[0].owner)?.name} •{" "}
          {g.requests[0].value}{" "}
          {btn("approve", "Godkänn", "", "green", { ok: true })}
          {btn("approve", "Neka", "", "red")}
        </div>
      )}
      <div className="desk">
        <section>
          {g.final ? (
            <>
              <h2>{q.c}</h2>
              <p>{q.q}</p>
              {["guess", "reveal"].includes(ph) && (
                <FinalStage g={g} left={left} />
              )}
            </>
          ) : (
            <Board
              g={g}
              select={
                ph === "board" && !spinning
                  ? (i) =>
                      send("select", "", {
                        display: true,
                        index: i,
                        target,
                        duel: [target, other],
                      })
                  : undefined
              }
            />
          )}
          {!g.classic && !g.final && (
            <>
              {players(target, aim)}
              {players(other, second)}
              <small>Tecknare / duellpar före frågeval</small>
            </>
          )}
        </section>
        <section className="active">
          {g.paused ? (
            <h1>Paus</h1>
          ) : g.final ? (
            <FinalControl g={g} left={left} send={send} />
          ) : ph === "lobby" ? (
            <>
              <h1>Lobby</h1>
              {d.present && (
                <p>
                  {d.present.includes("play")
                    ? "Deltagarsidan har kontakt"
                    : "Väntar på kontakt från en telefon. Kontrollera samma wifi och Windows-brandväggen."}
                </p>
              )}
              <a href="/tv" target="_blank">
                <Tv /> Öppna TV
              </a>
              {btn(
                "bot",
                "Lägg till testspelare",
                "Test " + (g.players.length + 1),
                "",
                { av: g.players.length },
              )}
              {g.teams && btn("shuffle", "Slumpa lag")}
              {btn("board", "Starta spelet", "", "gold")}
            </>
          ) : ph === "doubleBet" ? (
            <>
              <h1>Dubbeln!</h1>
              <p>{winner?.name} satsar i mobilen eller här.</p>
              <DoubleForm g={g} send={send} />
            </>
          ) : ph === "board" && spinning ? (
            <h2>Hjulet snurrar…</h2>
          ) : ph === "board" ? (
            <>
              <h1>{g.chooser} väljer kategori</h1>
              <p>{g.notice}</p>
              {g.wheelDuel.length > 0 && <b>Välj buzzerfråga till duellen</b>}
              {!g.classic && <p>Jackpott　{g.pot} p</p>}
              {!g.classic &&
                g.allowedWheel.length > 0 &&
                btn("wheel", "Snurra kaoshjulet")}
              {g.round < g.rounds && btn("round", "Nästa omgång")}
              <button onClick={() => show("Final")}>Starta final</button>
            </>
          ) : ph === "awards" || ph === "wheel" ? (
            <>
              <h2>{g.notice}</h2>
              {g.spin === 15 &&
                btn(
                  "tax",
                  "Avgör skatt (" + Object.keys(g.wheelVotes).length + ")",
                )}
              {!g.final && btn("board", "Spelplan")}
              <button onClick={() => show("Final")}>Starta final</button>
            </>
          ) : (
            <>
              <b>
                {q.c} • {g.doubleStake ? "Dubbeln • " + g.doubleStake : q.v} p •{" "}
                {q.type}
              </b>
              <h2>{q.q}</h2>
              <strong>{q.a}</strong>
              {q.alternatives && <small>Godkänn även {q.alternatives}</small>}
              <p>{q.notes}</p>
              {g.appeal && (
                <>
                  <b>Överklagan • ställ en muntlig följdfråga</b>
                  {btn("appeal", "Godkänd", "", "green", { ok: true })}
                  {btn("appeal", "Underkänd", "", "red")}
                </>
              )}
              {g.deadline > 0 && <b>{left} s</b>}
              {ph === "preview" && <b>{g.effects[q.id]}</b>}
              {ph === "preview" && g.effects[q.id] === "Julklappen"
                ? [1, 2, 3].map((n) => btn("show", "Paket " + n, String(n)))
                : ph === "preview" && g.effects[q.id] === "Hemliga lådan"
                  ? [1, 2].map((n) =>
                      btn("show", n === 1 ? "Säkra 100" : "Chansa", String(n)),
                    )
                  : ["preview", "stake"].includes(ph) &&
                    btn(
                      "show",
                      ph === "preview" && g.effects[q.id] === "Miljonären"
                        ? "Samla insatser"
                        : q.type === "Ljud"
                          ? "Visa fråga & spela"
                          : "Visa fråga",
                      "",
                      "gold",
                      { target, duel: [target, other] },
                    )}
              {ph === "choose" && (
                <>
                  <b>{winner?.name} väljer svarande</b>
                  {players(target, aim)}
                  {btn("choose", "Ge svarsrätt", "", "gold", { target })}
                </>
              )}
              {["shown", "locked"].includes(ph) &&
                btn("open", "Öppna svar", "", "gold")}
              {ph === "open" && btn("lock", "Lås")}
              {q.type === "Ljud" &&
                !["preview", "stake", "bet"].includes(ph) && (
                  <div className="bar">
                    {btn("media", "Spela", "Spela")}
                    {btn("media", "Pausa ljud", "Paus")}
                    {btn("media", "Omstart", "Omstart")}
                  </div>
                )}
              {["Video", "Vad händer sen?"].includes(q.type) &&
                ["Spela", "Paus", "Omstart", "Fortsätt"].map((x) =>
                  btn("media", x, x),
                )}
              {ph === "open" &&
                g.players
                  .filter((x) => x.bot)
                  .map((x) =>
                    btn("simulate", x.name + " buzz", "", "", { target: x.id }),
                  )}
              {(ph === "answering" || ph === "doubleAnswer") && winner && (
                <>
                  <h2>
                    <Avatar n={winner.av} />
                    {winner.name}
                  </h2>
                  <div className="row">
                    {g.effects[q.id] === "Istiden" && players(target, aim)}
                    {btn("judge", "RÄTT", "", "green", { ok: true, target })}
                    {btn("judge", "FEL", "", "red")}
                  </div>
                </>
              )}
              {["open", "locked", "vote", "final"].includes(ph) &&
                btn(
                  "review",
                  "Bedöm svar (" + Object.keys(g.answers).length + ")",
                )}
              {ph === "review" &&
                Object.entries(g.answers).map(([id, r]) => (
                  <button
                    key={id}
                    onClick={() => send("mark", "", { target: id, ok: !r.ok })}
                  >
                    {r.ok ? <Check /> : <X />}
                    {g.players.find((x) => x.id === id)?.name} • {r.text}
                  </button>
                ))}
              {["review", "shown", "locked"].includes(ph) &&
                btn(
                  "reveal",
                  g.final ? "Börja avslöja" : "Visa facit",
                  "",
                  "gold",
                )}
              {!g.final &&
                btn(
                  "end",
                  ph === "solution" || ph === "right" || ph === "wrong"
                    ? "Visa brädet"
                    : "Hoppa över",
                  "",
                  "",
                )}
            </>
          )}
        </section>
        <section>
          <Scores
            g={g}
            present={d.present}
            select={
              g.final
                ? undefined
                : (x) => {
                    aim(x.id);
                    show("Spelare");
                  }
            }
          />
        </section>
      </div>
      <div className="bar">
        {!g.final &&
          ![
            "board",
            "right",
            "wrong",
            "solution",
            "lobby",
            "doubleBet",
            "doubleAnswer",
          ].includes(ph) && (
            <button
              onClick={() => {
                if (
                  !["answering", "open", "review", "preview", "shown"].includes(
                    ph,
                  ) ||
                  confirm("Avbryta frågan och gå till spelplanen?")
                )
                  send("board");
              }}
            >
              Spelplan
            </button>
          )}
        <button onClick={() => show("Ljud")}>Soundboard</button>
        {!g.final && btn("hidden", g.hidden ? "Visa poäng" : "Dölj poäng")}
      </div>
      {panel && (
        <div className="drawer">
          <button onClick={() => show("")}>
            <X />
            Stäng
          </button>
          <h2>{panel}</h2>
          {panel === "Ljud" ? (
            <>
              {["Effekter", "Soundboard"].map((x, i) => (
                <label key={x}>
                  {x}
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    defaultValue={i ? g.boardVolume : g.volume}
                    onPointerUp={(e) =>
                      send("volume", e.currentTarget.value, {
                        target: i ? "manual" : "auto",
                      })
                    }
                  />
                </label>
              ))}
              {["Stopp", ...sounds].map((x) => btn("sound", x, x))}
            </>
          ) : panel === "Spelare" && t ? (
            <>
              <h2>{t.name}</h2>
              {g.teams &&
                (g.teamList
                  ? g.teamList
                      .filter((x) => x.name !== t.team)
                      .map((x) =>
                        btn("team", "Flytta till " + x.name, x.name, "", {
                          target,
                        }),
                      )
                  : btn("team", "Byt lag", "", "", { target }))}
              {btn("code", "Skapa återanslutningskod", "", "", { target })}
              {d.recovery?.[target] && <h2>{d.recovery[target].id} • 2 min</h2>}
              {[-200, -100, 100, 200].map((n) =>
                btn("adjust", n + " p", String(n), "", { target }),
              )}
              <button
                onClick={() => {
                  const s = prompt("Poäng", String(t.score));
                  if (s) send("adjust", String(+s - t.score), { target });
                }}
              >
                Ange poäng
              </button>
              <button
                onClick={() =>
                  send("player", prompt("Nytt namn", t.name) || t.name, {
                    target,
                  })
                }
              >
                Byt namn
              </button>
              {ph !== "wrong" &&
                btn("grant", "Ge svarsrätt", "", "", { target })}
              {btn("clear", "Rensa effekter", "", "", { target })}
              {t.hand.map((x, i) =>
                btn("take", "Ta bort " + x, String(i), "", { target }),
              )}
              {!g.classic && btn("give", "Ge kort", "", "", { target })}
              {btn("block", t.locked ? "Lås upp" : "Lås", "", "", { target })}
              <button
                onClick={() => {
                  if (confirm("Ta bort " + t.name + "?"))
                    send("remove", "", { target });
                  show("");
                }}
              >
                Ta bort
              </button>
            </>
          ) : panel === "Final" ? (
            <FinalPicker
              bank={d.bank}
              g={g}
              send={send}
              close={() => show("")}
            />
          ) : (
            <>
              <button
                onClick={() =>
                  send(
                    "timer",
                    prompt("Sekunder", String(g.seconds)) || String(g.seconds),
                  )
                }
              >
                Svarstid
              </button>
              {!g.final &&
                q &&
                ph !== "lobby" &&
                ph !== "board" &&
                btn("restart", "Börja om frågan")}
              <details>
                <summary>Redigera spelkopior</summary>
                {g.board.slice(0, g.size * g.rounds).map((x, i) =>
                  g.used.includes(x.id) ? (
                    btn("reopen", "Öppna igen • " + x.q, x.id)
                  ) : (
                    <button
                      key={i}
                      onClick={() => {
                        const text = prompt("Fråga i detta spel", x.q);
                        if (text) {
                          const a = prompt("Facit", x.a);
                          if (a)
                            send("replace", "", {
                              index: i,
                              item: { ...x, q: text, a },
                            });
                        }
                      }}
                    >
                      {x.q}
                    </button>
                  ),
                )}
              </details>
              <button
                onClick={() => send("message", prompt("TV-meddelande") || "")}
              >
                TV-meddelande
              </button>
              {[
                "VAR-granskning",
                "Beslutet står fast",
                "Beslutet ändras",
                "Ingen vet vad som hände",
                "Reklamavbrott",
                "Teknisk paus",
                "",
              ].map((x) => btn("message", x || "Rensa", x))}
              <p>{g.log.slice(-12).join(" • ")}</p>
            </>
          )}
          <button
            className="red"
            onClick={() => {
              if (confirm("Avsluta och spara spelet?")) send("finish");
            }}
          >
            Avsluta spelet
          </button>
        </div>
      )}
    </main>
  );
}
