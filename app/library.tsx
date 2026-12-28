import { Reorder } from "motion/react";
import Papa from "papaparse";
import { Categories } from "./categories";
import type { Category } from "../lib/engine";
import { Music2, ImagePlus, ArrowLeft, Trash2, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import type { Q } from "../lib/seed";
import { types, cards, tiles, wheel, questionPoints } from "../lib/shared";
import type { Send } from "./page";
const formats: Record<string, string> = {
  Ljud: "audio/mpeg,audio/wav,audio/mp4",
  Bild: "image/png,image/jpeg,image/webp",
  Video: "video/mp4,video/webm",
  "Vad händer sen?": "video/mp4,video/webm",
};
const blank: Q = { id: "new", q: "", a: "", type: "Buzzer", c: "", v: 0 };
const cats = (bank: Q[]) => [...new Set(bank.map((x) => x.c))];
const fields = [
  "c",
  "q",
  "a",
  "type",
  "v",
  "options",
  "notes",
  "source",
  "alternatives",
  "fact",
] as const;
function pick<T>(a: T[]) {
  return [...a].sort(() => Math.random() - 0.5);
}
export function Library({
  bank,
  send,
  items,
}: {
  bank: Q[];
  send: Send;
  items: Category[];
}) {
  const [busy, uploading] = useState(false);
  const [edit, set] = useState<Q>(),
    [filter, search] = useState(""),
    [id, select] = useState(""),
    [type, kind] = useState(""),
    [batch, load] = useState<Q[]>([]);
  useEffect(() => {
    const sync = () => {
      select(location.hash.slice(1));
      search("");
      kind("");
      set(undefined);
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const selected = items.find((x) => x.id === id);
  const c = selected?.name || "";
  function open(id: string) {
    location.hash = id;
    window.scrollTo(0, 0);
  }
  const list = bank
    .filter(
      (x) =>
        (!c || x.c === c) &&
        (!type || x.type === type) &&
        (x.q + x.a + x.c).toLowerCase().includes(filter.toLowerCase()),
    )
    .sort((a, b) => a.v - b.v);
  function download(csv: boolean) {
    const link = document.createElement("a");
    link.download = "kneoppardy." + (csv ? "csv" : "json");
    link.href = URL.createObjectURL(
      new Blob([
        csv
          ? [
              fields.join(","),
              ...list.map((x) =>
                fields
                  .map(
                    (f) => '"' + String(x[f] ?? "").replaceAll('"', '""') + '"',
                  )
                  .join(","),
              ),
            ].join("\n")
          : JSON.stringify(list, null, 2),
      ]),
    );
    link.click();
    URL.revokeObjectURL(link.href);
  }
  return (
    <main className="wrap">
      {!selected ? (
        <>
          <h1>Frågebibliotek</h1>
          <Categories bank={bank} items={items} send={send} open={open} />
        </>
      ) : (
        <>
          <button onClick={() => open("")}>
            <ArrowLeft size={18} />
            Alla kategorier
          </button>
          <h1>{c}</h1>
          {selected.description && <p>{selected.description}</p>}
          <div className="bar">
            <input
              value={filter}
              placeholder="Sök fråga eller facit"
              onChange={(e) => search(e.target.value)}
            />
            <select onChange={(e) => kind(e.target.value)}>
              <option value="">Alla typer</option>
              {types.map((x) => (
                <option key={x} value={x}>
                  {x === "Ljud"
                    ? "Musikfråga (ljud)"
                    : x === "Bild"
                      ? "Bildfråga"
                      : x}
                </option>
              ))}
            </select>
            <button className="gold" onClick={() => set({ ...blank, c })}>
              Ny fråga
            </button>
            <button onClick={() => set({ ...blank, c, type: "Ljud" })}>
              <Music2 size={19} />
              Musikfråga
            </button>
            <button onClick={() => set({ ...blank, c, type: "Bild" })}>
              <ImagePlus size={19} />
              Bildfråga
            </button>
          </div>
          <details>
            <summary>Massredigera • {list.length} visade frågor</summary>
            {["Arkivera", "Återställ", "Flytta", "Duplicera", "Radera"].map(
              (x, i) => (
                <button
                  key={x}
                  onClick={() => {
                    const category =
                      i === 2 || i === 3 ? prompt("Kategorinamn") : "";
                    if ((i === 2 || i === 3) && !category) return;
                    if (confirm(x + " " + list.length + " frågor?"))
                      send(
                        "bulk",
                        ["archive", "restore", "move", "copy", "delete"][i],
                        { ids: list.map((y) => y.id), category },
                      );
                  }}
                >
                  {x}
                </button>
              ),
            )}
          </details>
        </>
      )}
      <details>
        <summary>Import och export</summary>
        <a
          download="mall.csv"
          href={
            "data:text/csv;charset=utf-8," +
            encodeURIComponent(fields.join(","))
          }
        >
          Importmall
        </a>
        <button onClick={() => download(false)}>JSON</button>
        <button onClick={() => download(true)}>CSV</button>
        <input
          type="file"
          accept=".json,.csv"
          onChange={async (e) => {
            try {
              const file = e.target.files![0],
                s = await file.text();
              const items: Q[] = file.name.endsWith("json")
                ? JSON.parse(s)
                : Papa.parse<Q>(s, { header: true, skipEmptyLines: true }).data;
              if (items.some((x) => !questionPoints.includes(Number(x.v)))) {
                load([]);
                alert(
                  "Alla frågor måste ha 100, 200, 300, 400 eller 500 poäng.",
                );
                return;
              }
              load(
                items
                  .map((x) => ({ ...x, v: Number(x.v), id: "new" }))
                  .filter(
                    (x) =>
                      x.q &&
                      x.c &&
                      x.a &&
                      x.v &&
                      types.includes(x.type) &&
                      !bank.some((y) => y.q === x.q && y.a === x.a),
                  ),
              );
            } catch {
              alert("Kontrollera filformatet");
            }
          }}
        />
        {batch.map((x, i) => (
          <p key={i}>
            {x.c} • {x.q} • {x.a}
          </p>
        ))}
        {batch.length > 0 && (
          <button
            onClick={async () => {
              if (await send("import", "", { items: batch })) load([]);
            }}
          >
            Importera {batch.length}
          </button>
        )}
      </details>
      {selected && (
        <>
          <h3>{list.length === 1 ? "1 fråga" : list.length + " frågor"}</h3>
          {!list.length && (
            <p>
              {type || filter
                ? "Inga frågor matchar sökningen."
                : "Här finns inga frågor ännu. Välj Ny fråga för att lägga till den första."}
            </p>
          )}
          {list.map((x) => (
            <div className="question-row" key={x.id}>
              <button
                className="item"
                aria-label={"Redigera fråga " + x.q}
                onClick={() => set(x)}
              >
                <small>
                  {x.type}
                  {x.off ? " · Arkiverad" : ""}
                </small>
                <span>{x.q}</span>
                <strong>{x.v} p</strong>
                <Pencil size={18} />
              </button>
              <button
                className="trash"
                aria-label={"Ta bort fråga " + x.q}
                onClick={() => {
                  if (confirm("Ta bort frågan ”" + x.q + "”?"))
                    send("delete", x.id);
                }}
              >
                <Trash2 size={19} />
              </button>
            </div>
          ))}
        </>
      )}
      {edit && (
        <div className="drawer stack">
          <button disabled={busy} onClick={() => set(undefined)}>
            Stäng
          </button>
          <h2>{edit.id === "new" ? "Ny fråga" : "Redigera"}</h2>
          {formats[edit.type] && (
            <div
              className="stack"
              style={{
                padding: 16,
                border: "1px solid #ffffff35",
                borderRadius: 18,
                background: "#0002",
              }}
            >
              <label>
                {busy
                  ? "Laddar upp…"
                  : (edit.options ? "Byt " : "Ladda upp ") +
                    (edit.type === "Ljud"
                      ? "ljudklipp · MP3, WAV eller M4A"
                      : edit.type === "Bild"
                        ? "bild · JPG, PNG eller WebP"
                        : "video · MP4 eller WebM")}
                <input
                  type="file"
                  disabled={busy}
                  accept={
                    formats[edit.type] +
                    (edit.type === "Ljud" ? ",.wav,.mp3,.m4a" : "")
                  }
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    const type =
                      (
                        {
                          "audio/x-wav": "audio/wav",
                          "audio/x-m4a": "audio/mp4",
                          "audio/mp3": "audio/mpeg",
                        } as Record<string, string>
                      )[file.type] || file.type;
                    if (!formats[edit.type].split(",").includes(type))
                      return alert(
                        "Välj en fil i något av de angivna formaten.",
                      );
                    if (!file.size || file.size > 25000000)
                      return alert("Välj en fil på högst 25 MB.");
                    uploading(true);
                    try {
                      const r = await fetch("/api", {
                        method: "POST",
                        headers: { "X-Quiz-Upload": "1", "Content-Type": type },
                        body: file,
                      });
                      if (!r.ok)
                        return alert(
                          r.status === 413
                            ? "Filen är för stor. Max 3 MB i molnet."
                            : "Kunde inte ladda upp filen. Kontrollera att du är inloggad.",
                        );
                      const { url } = await r.json();
                      set((prev) =>
                        prev && prev.id === edit.id && prev.type === edit.type
                          ? { ...prev, options: url }
                          : prev,
                      );
                    } catch {
                      alert("Kunde inte nå servern. Försök igen.");
                    } finally {
                      uploading(false);
                    }
                  }}
                />
              </label>
              <small>Max 25 MB lokalt · 3 MB i molnet</small>
              {edit.options && (
                <>
                  {edit.type === "Ljud" ? (
                    <audio
                      style={{ width: "100%" }}
                      controls
                      src={edit.options}
                    />
                  ) : edit.type === "Bild" ? (
                    <img
                      alt="Vald bild"
                      style={{
                        width: "100%",
                        maxHeight: 200,
                        objectFit: "contain",
                      }}
                      src={edit.options}
                    />
                  ) : (
                    <video controls width="100%" src={edit.options} />
                  )}
                  <button
                    disabled={busy}
                    onClick={() => set({ ...edit, options: "" })}
                  >
                    Ta bort fil från frågan
                  </button>
                </>
              )}
              <details>
                <summary>Använd medielänk</summary>
                <input
                  disabled={busy}
                  aria-label="Medielänk"
                  value={edit.options || ""}
                  onChange={(e) =>
                    set({ ...edit, options: e.target.value.trim() })
                  }
                />
              </details>
            </div>
          )}
          <datalist id="cats">
            {items
              .map((c) => c.name)
              .map((x) => (
                <option key={x} value={x} />
              ))}
          </datalist>
          {edit.type === "Bild" && (
            <label>
              Bildvisning
              <select
                value={edit.mode || "Vanlig"}
                onChange={(e) => set({ ...edit, mode: e.target.value })}
              >
                {["Vanlig", "Inzoomad", "Zooma ut", "Pixlar"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Svarstid i sekunder (tomt följer spelet)
            <input
              type="number"
              min={3}
              max={600}
              value={edit.seconds ?? ""}
              onChange={(e) =>
                set({
                  ...edit,
                  seconds: e.target.value ? +e.target.value : undefined,
                })
              }
            />
          </label>
          {edit.type === "Närmast" && (
            <label>
              Enhet
              <input
                placeholder="km, kr, °C …"
                value={edit.unit || ""}
                onChange={(e) => set({ ...edit, unit: e.target.value })}
              />
            </label>
          )}
          {["Närmast", "Karta"].includes(edit.type) && (
            <label>
              Godkänd marginal från bästa avståndet{" "}
              {edit.type === "Karta" ? "i km" : edit.unit}
              <input
                type="number"
                min={0}
                step="any"
                value={edit.tolerance ?? 0}
                onChange={(e) => set({ ...edit, tolerance: +e.target.value })}
              />
            </label>
          )}
          <details>
            <summary>Förhandsgranska TV-frågan</summary>
            <div
              style={{
                background: "#103ca4",
                aspectRatio: "16/9",
                textAlign: "center",
                padding: 15,
              }}
            >
              <strong>
                {edit.c} • {edit.v} p
              </strong>
              <h2>{edit.q}</h2>
              {edit.type === "Bild" && edit.options && (
                <img
                  src={edit.options}
                  alt="Förhandsvisning"
                  style={{ maxHeight: 150 }}
                />
              )}
            </div>
          </details>
          {fields.map((f, i) =>
            f === "options" && formats[edit.type] ? null : (
              <label key={f}>
                {
                  [
                    "Kategori (skriv ett nytt namn för att skapa)",
                    "Fråga",
                    edit.type === "Karta"
                      ? "Facit i formatet latitud,longitud"
                      : "Facit",
                    "Typ",
                    "Poäng",
                    "Alternativ med | eller medielänk",
                    "Privat anteckning",
                    "Källa",
                    "Alternativa facit med |",
                    "Kuriosa vid avslöjandet",
                  ][i]
                }
                {f === "type" ? (
                  <select
                    value={edit.type}
                    disabled={busy}
                    onChange={(e) =>
                      set({
                        ...edit,
                        type: e.target.value,
                        options:
                          formats[edit.type] !== formats[e.target.value]
                            ? ""
                            : edit.options,
                      })
                    }
                  >
                    {types.map((x) => (
                      <option key={x} value={x}>
                        {x === "Ljud"
                          ? "Musikfråga (ljud)"
                          : x === "Bild"
                            ? "Bildfråga"
                            : x}
                      </option>
                    ))}
                  </select>
                ) : f === "v" ? (
                  <select
                    aria-label="Poäng"
                    required
                    value={questionPoints.includes(edit.v) ? edit.v : ""}
                    onChange={(e) =>
                      set({ ...edit, v: Number(e.target.value) })
                    }
                  >
                    <option value="" disabled>
                      Välj poäng
                    </option>
                    {questionPoints.map((v) => (
                      <option key={v} value={v}>
                        {v} poäng
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    list={f === "c" ? "cats" : undefined}
                    value={edit[f] || ""}
                    onChange={(e) =>
                      set({
                        ...edit,
                        [f]: e.target.value,
                      })
                    }
                  />
                )}
              </label>
            ),
          )}
          <label>
            <input
              type="checkbox"
              checked={!!edit.off}
              onChange={() => set({ ...edit, off: !edit.off })}
            />{" "}
            Arkiverad
          </label>
          <button
            className="gold"
            disabled={
              !questionPoints.includes(edit.v) ||
              busy ||
              (!!formats[edit.type] && !edit.options)
            }
            onClick={async () => {
              if (await send("save", "", { item: edit })) set(undefined);
            }}
          >
            Spara
          </button>
          {edit.id !== "new" && (
            <>
              <button
                onClick={() =>
                  set({ ...edit, id: "new", v: 0, q: edit.q + " (kopia)" })
                }
              >
                Duplicera
              </button>
              <button
                onClick={() => {
                  if (confirm("Radera frågan?")) {
                    send("delete", edit.id);
                    set(undefined);
                  }
                }}
              >
                Radera
              </button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
const defaults = {
  classic: false,
  approval: false,
  excluded: [] as string[],
  manual: {} as Record<string, string>,
  level: 1,
  phrases: "",
  name: "Spelkväll",
  seconds: 15,
  delay: 0,
  rounds: 1,
  rows: 5,
  cols: 6,
  negative: true,
  late: true,
  penalty: true,
  hidden: false,
  teams: false,
  teamList: [
    { name: "Röd", color: "#ff7666" },
    { name: "Blå", color: "#69afff" },
  ],
  sharedCards: false,
  captains: false,
  humor: false,
  frequency: 0,
  chance: 0,
  count: 0,
  minBet: 0,
  maxBet: 100000,
  zeroBet: 500,
};
export function Setup({
  bank,
  send,
  templates,
  active,
  paused,
  items,
}: {
  items: Category[];
  bank: Q[];
  send: Send;
  templates: Record<string, string>;
  active: boolean;
  paused?: { id: string; name: string };
}) {
  const [cfg, set] = useState(defaults),
    [step, next] = useState(1),
    [ids, update] = useState<string[]>([]),
    [categories, select] = useState(cats(bank).slice(0, 6)),
    [search, filter] = useState("");
  const playable = bank.filter(
    (x) =>
      !x.off &&
      (!cfg.classic || ["Buzzer", "Bild", "Ljud"].includes(x.type)) &&
      (!["Video", "Ljud", "Bild", "Vad händer sen?"].includes(x.type) ||
        x.options?.startsWith("http") ||
        x.options?.startsWith("/api?asset=")),
  );
  const total = cfg.rows * cfg.cols * cfg.rounds;
  function generate(list: string[]) {
    const chosen: Q[] = [];
    for (let i = 0; i < cfg.cols * cfg.rounds; i++) {
      const pool = pick(
        playable.filter((x) => x.c === list[i] && !chosen.includes(x)),
      );
      const column: Q[] = [];
      for (let j = 0; j < cfg.rows; j++) {
        const pos = pool.findIndex((x) => x.v === (j + 1) * 100);
        if (pool.length) column.push(pool.splice(Math.max(0, pos), 1)[0]);
      }
      chosen.push(...column.sort((a, b) => a.v - b.v));
    }
    update(chosen.map((x) => x.id));
  }
  if (active && !paused)
    return (
      <main className="center">
        <h2>Ett spel pågår</h2>
        <p>Pausa spelet om du vill spara det och öppna en ny lobby.</p>
        <a href="/admin/game">Fortsätt spelet</a>
      </main>
    );
  return (
    <main className="wrap">
      <small>NYTT SPEL　/　{step} AV 4</small>
      {paused && (
        <p>
          ”{paused.name}” sparas under Tidigare spel när du öppnar den nya
          lobbyn.
        </p>
      )}
      <h1>
        {
          [
            "Grundinställningar",
            "Välj kategorier",
            "Spelregler",
            "Förhandsgranska",
          ][step - 1]
        }
      </h1>
      {step === 1 && (
        <>
          <div className="bar">
            {[
              "Klassiskt",
              "Familjekväll",
              "Lagom kaos",
              "Totalt kaos",
              "Eget spel",
            ].map((x, i) => (
              <button
                key={x}
                onClick={() =>
                  set({
                    ...defaults,
                    name: x,
                    classic: i === 0,
                    humor: i > 0,
                    count: [0, 1, 3, 5, 0][i],
                    chance: [0, 10, 20, 40, 0][i],
                    frequency: [0, 0, 5, 3, 0][i],
                  })
                }
              >
                {x}
              </button>
            ))}
            {Object.keys(templates).map((x) => (
              <button
                key={x}
                onClick={() => {
                  const v = JSON.parse(templates[x]);
                  set({ ...defaults, ...v.cfg });
                  select(v.categories);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={cfg.classic}
              onChange={(e) => set({ ...cfg, classic: e.target.checked })}
            />{" "}
            Klassiskt läge
          </label>
          <p>
            Spela med vanliga buzzer-, bild- och musikfrågor utan kort,
            specialrutor eller kaoshjul.
          </p>
          <label>
            Spelnamn
            <input
              value={cfg.name}
              onChange={(e) => set({ ...cfg, name: e.target.value })}
            />
          </label>
        </>
      )}
      {(step === 1 || step === 3) && (
        <div className="gridset">
          {(
            [
              "rounds",
              "cols",
              "rows",
              "seconds",
              "delay",
              "negative",
              "penalty",
              "late",
              "hidden",
              "teams",
              "humor",
              "count",
              "chance",
              "frequency",
              "minBet",
              "maxBet",
              "zeroBet",
            ] as const
          ).map(
            (k, i) =>
              (step === 1 ? i < 5 : i >= 5) &&
              (!cfg.classic ||
                !["chance", "frequency", "count"].includes(k)) && (
                <label key={k}>
                  {
                    [
                      "Omgångar",
                      "Kategorier per omgång",
                      "Frågor per kategori",
                      "Svarstid i sekunder",
                      "Buzzerfördröjning",
                      "Tillåt minuspoäng",
                      "Avdrag vid fel",
                      "Sena anslutningar",
                      "Dölj poäng",
                      "Lagspel",
                      "Kommentarer",
                      "Kort per person",
                      "Specialrutor i %",
                      "Hjul var N:e fråga (0 = av)",
                      "Minsta satsning",
                      "Högsta satsning",
                      "Max vid noll eller minus",
                    ][i]
                  }
                  {typeof cfg[k] === "boolean" ? (
                    <input
                      type="checkbox"
                      checked={!!cfg[k]}
                      onChange={() => set({ ...cfg, [k]: !cfg[k] })}
                    />
                  ) : (
                    <input
                      type="number"
                      min={i < 4 ? 1 : 0}
                      max={
                        i > 13 ? 100000 : i === 3 ? 600 : i === 12 ? 100 : 10
                      }
                      value={String(cfg[k])}
                      onChange={(e) =>
                        set({
                          ...cfg,
                          [k]: Math.max(
                            0,
                            Math.min(+e.target.max, +e.target.value),
                          ),
                        })
                      }
                    />
                  )}
                </label>
              ),
          )}
        </div>
      )}
      {step === 2 && (
        <>
          <input
            placeholder="Sök kategori"
            onChange={(e) => filter(e.target.value)}
          />
          <button
            onClick={() =>
              select(
                pick(
                  cats(playable).filter(
                    (c) => playable.filter((q) => q.c === c).length >= cfg.rows,
                  ),
                ).slice(0, cfg.cols * cfg.rounds),
              )
            }
          >
            Slumpa
          </button>
          <p>
            {categories.length} av {cfg.cols * cfg.rounds} • Tryck för att välja
            i spelordning
          </p>
          <details>
            <summary>Ordna kategorier och omgångar</summary>
            <Reorder.Group axis="y" values={categories} onReorder={select}>
              {categories.map((c, i) => (
                <Reorder.Item
                  value={c}
                  key={c}
                  style={{
                    touchAction: "none",
                    padding: 15,
                    cursor: "grab",
                    borderBottom: "1px solid #486fae",
                    background: "#0b2148",
                  }}
                >
                  ☰　Omgång {Math.floor(i / Math.max(cfg.cols, 1)) + 1} · {c}
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </details>
          {[true, false].map((custom) => (
            <section key={String(custom)} className="catalog-section">
              <h2>{custom ? "Mina kategorier" : "Medföljande kategorier"}</h2>
              {custom && !items.some((x) => x.custom) && (
                <p>Du kan skapa egna kategorier i frågebiblioteket.</p>
              )}
              <div className="gridset">
                {items
                  .filter((x) => x.custom === custom)
                  .map((x) => x.name)
                  .filter((c) => c.toLowerCase().includes(search.toLowerCase()))
                  .map((c) => (
                    <button
                      key={c}
                      className={categories.includes(c) ? "gold" : ""}
                      onClick={() =>
                        select(
                          categories.includes(c)
                            ? categories.filter((x) => x !== c)
                            : [...categories, c],
                        )
                      }
                    >
                      {categories.includes(c) &&
                        categories.indexOf(c) + 1 + ". "}
                      {c} ({playable.filter((x) => x.c === c).length})
                    </button>
                  ))}
              </div>
            </section>
          ))}
        </>
      )}
      {step === 3 && (
        <>
          {cfg.classic ? (
            <b>Klassiskt läge · Kort, specialrutor och kaoshjul är avstängda</b>
          ) : (
            <label>
              Godkänn varje kort
              <input
                type="checkbox"
                checked={cfg.approval}
                onChange={() => set({ ...cfg, approval: !cfg.approval })}
              />
            </label>
          )}
          {cfg.teams && (
            <details open>
              <summary>Lag och färger</summary>
              {cfg.teamList?.map((t, i) => (
                <div className="row" key={i}>
                  <input
                    aria-label={"Lagnamn " + (i + 1)}
                    value={t.name}
                    maxLength={20}
                    onChange={(e) =>
                      set({
                        ...cfg,
                        teamList: cfg.teamList.map((x, j) =>
                          i === j ? { ...x, name: e.target.value } : x,
                        ),
                      })
                    }
                  />
                  <input
                    aria-label="Lagfärg"
                    type="color"
                    value={t.color}
                    onChange={(e) =>
                      set({
                        ...cfg,
                        teamList: cfg.teamList.map((x, j) =>
                          i === j ? { ...x, color: e.target.value } : x,
                        ),
                      })
                    }
                  />
                  {cfg.teamList.length > 2 && (
                    <button
                      onClick={() =>
                        set({
                          ...cfg,
                          teamList: cfg.teamList.filter((_, j) => i !== j),
                        })
                      }
                    >
                      Ta bort lag
                    </button>
                  )}
                </div>
              ))}
              <button
                disabled={cfg.teamList?.length >= 10}
                onClick={() =>
                  set({
                    ...cfg,
                    teamList: [
                      ...cfg.teamList,
                      {
                        name: "Lag " + (cfg.teamList.length + 1),
                        color: "#f4c55a",
                      },
                    ],
                  })
                }
              >
                Lägg till lag
              </button>
              {!cfg.classic && (
                <label>
                  Dela kort inom laget
                  <input
                    type="checkbox"
                    checked={cfg.sharedCards}
                    onChange={() =>
                      set({ ...cfg, sharedCards: !cfg.sharedCards })
                    }
                  />
                </label>
              )}
            </details>
          )}
          {cfg.teams && (
            <label>
              Endast lagkaptener buzzar
              <input
                type="checkbox"
                checked={cfg.captains}
                onChange={() => set({ ...cfg, captains: !cfg.captains })}
              />
            </label>
          )}
          {cfg.humor && (
            <>
              <label>
                Humorgrad
                <select
                  value={cfg.level}
                  onChange={(e) => set({ ...cfg, level: +e.target.value })}
                >
                  <option value={1}>Familjevänligt</option>
                  <option value={2}>Syrligt</option>
                  <option value={3}>Brutalt men lekfullt</option>
                </select>
              </label>
              <label>
                Egna kommentarer • en per rad
                <textarea
                  className="p-3 bg-blue-950"
                  value={cfg.phrases}
                  onChange={(e) => set({ ...cfg, phrases: e.target.value })}
                />
              </label>
            </>
          )}
          {!cfg.classic &&
            [cards, tiles, wheel].map((group, i) => (
              <details key={i}>
                <summary>
                  {["Tillåtna kort", "Specialrutor", "Kaoshjulets utfall"][i]}
                </summary>
                <div className="gridset">
                  {group.map((x) => (
                    <button
                      key={x}
                      className={cfg.excluded.includes(x) ? "" : "gold"}
                      onClick={() =>
                        set({
                          ...cfg,
                          excluded: cfg.excluded.includes(x)
                            ? cfg.excluded.filter((y) => y !== x)
                            : [...cfg.excluded, x],
                        })
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </details>
            ))}
        </>
      )}
      {step === 4 && (
        <>
          <h3>
            {ids.length} av {total} frågor • cirka{" "}
            {Math.ceil((total * (cfg.seconds + 30)) / 60)} min
          </h3>
          <button onClick={() => generate(categories)}>Slumpa om</button>
          <button
            onClick={() =>
              send("template", prompt("Mallnamn") || "", {
                config: { cfg, categories },
              })
            }
          >
            Spara mall
          </button>
          {ids.map((id, i) => {
            const x = bank.find((y) => y.id === id)!;
            return (
              <details key={id}>
                <summary>
                  {x.c} • {x.v} • {x.q}
                </summary>
                {x.a}
                {!cfg.classic && x.type === "Buzzer" && (
                  <select
                    value={cfg.manual[id] || ""}
                    onChange={(e) =>
                      set({
                        ...cfg,
                        manual: { ...cfg.manual, [id]: e.target.value },
                      })
                    }
                  >
                    <option value="">Automatisk ruta</option>
                    {tiles
                      .filter((t) => !cfg.excluded.includes(t))
                      .map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                  </select>
                )}
                <select
                  value={id}
                  onChange={(e) =>
                    update(ids.map((v, j) => (j === i ? e.target.value : v)))
                  }
                >
                  {playable
                    .filter(
                      (y) => y.c === x.c && (y === x || !ids.includes(y.id)),
                    )
                    .map((y) => (
                      <option value={y.id} key={y.id}>
                        {y.q}
                      </option>
                    ))}
                </select>
              </details>
            );
          })}
        </>
      )}
      <footer>
        {step > 1 && <button onClick={() => next(step - 1)}>Tillbaka</button>}
        {step < 4 ? (
          <button
            className="gold"
            disabled={
              step === 2 &&
              (categories.length !== cfg.cols * cfg.rounds ||
                categories.some(
                  (c) => playable.filter((x) => x.c === c).length < cfg.rows,
                ))
            }
            onClick={() => {
              if (step === 3) generate(categories);
              next(step + 1);
            }}
          >
            Nästa
          </button>
        ) : (
          <button
            className="gold"
            disabled={ids.length !== total}
            onClick={async () => {
              if (
                await send("new", cfg.name, { ...cfg, ids, parkId: paused?.id })
              )
                window.location.replace("/admin/game");
            }}
          >
            Öppna lobby
          </button>
        )}
      </footer>
    </main>
  );
}
