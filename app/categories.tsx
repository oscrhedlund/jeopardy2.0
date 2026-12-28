import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { Category } from "../lib/engine";
import type { Q } from "../lib/seed";
import type { Send } from "./page";

export function Categories({
  items,
  bank,
  send,
  open,
}: {
  items: Category[];
  bank: Q[];
  send: Send;
  open: (id: string) => void;
}) {
  const [search, filter] = useState("");
  const [draft, edit] = useState<Category>();
  const [busy, setBusy] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const query = search.trim().toLocaleLowerCase("sv");
  const duplicate =
    !!draft &&
    items.some(
      (c) =>
        c.id !== draft.id &&
        c.name.localeCompare(draft.name.trim(), "sv", {
          sensitivity: "accent",
        }) === 0,
    );
  useEffect(() => {
    if (draft && !modal.current?.open) modal.current?.showModal();
  }, [draft]);
  async function remove(c: Category, questions: Q[]) {
    const n = questions.length;
    if (
      !confirm(
        "Ta bort ”" +
          c.name +
          "”" +
          (n
            ? " och " + (n === 1 ? "dess enda fråga" : "alla " + n + " frågor")
            : "") +
          "? Detta kan inte ångras. Sparade spel påverkas inte.",
      )
    )
      return;
    await send("category", "", {
      remove: true,
      id: c.id,
      old: c.name,
      ids: questions.map((x) => x.id),
    });
  }
  return (
    <>
      <div className="catalog-tools">
        <label>
          <Search size={20} />
          <input
            aria-label="Sök kategorier"
            placeholder="Sök kategorier eller frågor"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        <button
          className="gold"
          onClick={() =>
            edit({ id: "", name: "", description: "", custom: true })
          }
        >
          <Plus size={20} />
          Ny kategori
        </button>
      </div>
      {[true, false].map((custom) => {
        const group = items.filter((c) => c.custom === custom);
        const visible = group.filter(
          (c) =>
            !query ||
            [c.name, c.description].some((x) =>
              x.toLocaleLowerCase("sv").includes(query),
            ) ||
            bank.some(
              (q) =>
                q.c === c.name &&
                (q.q + " " + q.a).toLocaleLowerCase("sv").includes(query),
            ),
        );
        return (
          <section
            className="catalog-section"
            key={String(custom)}
            aria-label={custom ? "Mina kategorier" : "Medföljande kategorier"}
          >
            <h2>
              {custom ? "Mina kategorier" : "Medföljande kategorier"}{" "}
              <span>{visible.length}</span>
            </h2>
            {!visible.length && (
              <p>
                {query
                  ? "Inga matchande kategorier."
                  : custom
                    ? "Skapa din första kategori med knappen Ny kategori."
                    : "Inga medföljande kategorier kvar."}
              </p>
            )}
            <div className="catalog-grid">
              {visible.map((c) => {
                const questions = bank.filter((x) => x.c === c.name),
                  count = questions.length,
                  archived = questions.filter((x) => x.off).length;
                return (
                  <div className="category-row" key={c.id}>
                    <button
                      className="open-category"
                      aria-label={"Öppna " + c.name}
                      onClick={() => open(c.id)}
                    >
                      <FolderOpen size={23} />
                      <span>
                        <b>{c.name}</b>
                        {c.description && <span>{c.description}</span>}
                        <small>
                          {count === 1 ? "1 fråga" : count + " frågor"}
                          {archived > 0 && " · " + archived + " arkiverade"}
                        </small>
                      </span>
                      <ChevronRight size={17} />
                    </button>
                    <button
                      aria-label={"Redigera " + c.name}
                      title="Redigera kategori"
                      onClick={() => edit(c)}
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      className="trash"
                      aria-label={"Ta bort " + c.name}
                      title="Ta bort kategori"
                      onClick={() => remove(c, questions)}
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <dialog
        className="category-dialog"
        ref={modal}
        onClose={() => edit(undefined)}
        aria-labelledby="category-title"
      >
        {draft && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || duplicate || !draft.name.trim()) return;
              setBusy(true);
              try {
                if (
                  await send("category", draft.name, {
                    id: draft.id,
                    description: draft.description,
                  })
                ) {
                  filter("");
                  modal.current?.close();
                }
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="row">
              <h2 id="category-title">
                {draft.id ? "Redigera kategori" : "Ny kategori"}
              </h2>
              <button
                type="button"
                aria-label="Stäng"
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            <label>
              Kategorinamn
              <input
                autoFocus
                required
                value={draft.name}
                maxLength={80}
                onChange={(e) => edit({ ...draft, name: e.target.value })}
              />
            </label>
            {duplicate && (
              <p role="alert">Det finns redan en kategori med det namnet.</p>
            )}
            <label>
              Beskrivning (valfritt)
              <textarea
                rows={3}
                maxLength={250}
                value={draft.description}
                onChange={(e) =>
                  edit({ ...draft, description: e.target.value })
                }
              />
            </label>
            <button
              type="submit"
              className="gold"
              disabled={busy || !draft.name.trim() || duplicate}
            >
              {draft.id ? "Spara ändringar" : "Skapa kategori"}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
