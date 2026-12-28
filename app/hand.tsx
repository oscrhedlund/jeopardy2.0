import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  LockKeyhole,
  Layers3,
  Timer,
  Send as SendIcon,
} from "lucide-react";
import type { Game, P } from "../lib/engine";
import { rules, targets, blocked } from "../lib/card-rules";
import { CardIcon } from "./art";
import type { Send } from "./page";

export function CardHand({
  g,
  me,
  send,
  now,
  error,
}: {
  g: Game;
  me: P;
  send: Send;
  now: number;
  error: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState(""),
    [target, choose] = useState(""),
    [busy, setBusy] = useState(false),
    [failed, fail] = useState(false),
    [open, show] = useState(false);
  const pending = g.requests.find((x) => x.owner === me.id);
  const stage = useRef<HTMLDivElement>(null);
  const name = me.hand.includes(selected) ? selected : "",
    rule = rules[name];
  const options = rule?.target ? targets(g, me, rule) : [];
  const validTarget = options.find((x) => x.id === target);
  const reason = rule ? blocked(g, me, name, now) : "";
  const unavailable = !!reason || (!!rule?.target && !validTarget);
  const title = g.sharedCards ? "Lagets kort" : "Hemliga kort";
  const close = () => dialog.current?.close();
  function inspect(value: string) {
    select(value);
    choose("");
    fail(false);
  }
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  useEffect(() => {
    if (open) {
      stage.current?.scrollTo(0, 0);
      stage.current?.focus({ preventScroll: true });
    }
  }, [name, open]);
  async function play() {
    if (busy || unavailable) return;
    setBusy(true);
    try {
      const ok = await send("card", name, {
        target: validTarget?.id || "",
        hand: me.hand.join("|"),
      });
      if (ok) {
        close();
        navigator.vibrate?.(30);
      } else fail(true);
    } finally {
      setBusy(false);
    }
  }
  if (!me.hand.length && !pending && !open) return null;
  return (
    <>
      <button
        className="hand-trigger"
        aria-haspopup="dialog"
        aria-label={title + ", " + me.hand.length + " kort"}
        onClick={() => {
          inspect("");
          show(true);
          dialog.current?.showModal();
        }}
      >
        <span className="deck-fan" aria-hidden="true">
          <i />
          <i />
          <i>★</i>
        </span>
        <span>
          {title}
          <small>{pending ? "Väntar på godkännande" : "Visa din hand"}</small>
        </span>
        <b>{me.hand.length}</b>
        <ChevronRight size={21} />
      </button>
      <dialog
        ref={dialog}
        className="hand-sheet"
        aria-labelledby="hand-heading"
        onClose={() => {
          show(false);
          inspect("");
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="hand-content">
          <div className="hand-top">
            {name ? (
              <button
                aria-label="Tillbaka till korten"
                onClick={() => inspect("")}
              >
                <ChevronLeft />
              </button>
            ) : (
              <Layers3 size={23} />
            )}
            <h2 id="hand-heading">{name ? "Kortdetaljer" : title}</h2>
            <button aria-label="Stäng korten" onClick={close}>
              <X size={25} />
            </button>
          </div>
          <div ref={stage} className="hand-body" tabIndex={-1}>
            {rule ? (
              <article data-kind={rule.kind} className="card-detail">
                <div className="card-poster">
                  <CardIcon name={name} />
                  <div>
                    <small>{rule.kind}</small>
                    <h3>{name}</h3>
                  </div>
                </div>
                <p>{rule.description}</p>
                <div className="card-when">
                  <Timer size={18} />
                  <div>
                    <b>När kan jag spela kortet?</b>
                    <p>{rule.when}</p>
                  </div>
                </div>
                {rule.target && options.length > 0 && (
                  <fieldset className="card-targets">
                    <legend>
                      Välj{" "}
                      {rule.target === "spelare" ? "spelare" : "motståndare"}
                    </legend>
                    <div role="group" aria-label="Deltagare">
                      {options.map((x) => (
                        <button
                          key={x.id}
                          aria-pressed={x.id === target}
                          onClick={() => {
                            choose(x.id);
                            fail(false);
                          }}
                        >
                          <span>
                            {x.name}
                            {g.teams && <small>{x.team}</small>}
                          </span>
                          {x.id === target && <Check size={18} />}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
              </article>
            ) : (
              <>
                <p className="hand-hint">
                  {pending
                    ? "Spelledaren granskar " + pending.value + "."
                    : "Tryck på ett kort för att läsa hur det fungerar."}
                </p>
                {me.hand.map((c, i) => (
                  <button
                    key={i}
                    className="card-row"
                    data-kind={rules[c].kind}
                    onClick={() => inspect(c)}
                  >
                    <CardIcon name={c} />
                    <span>
                      <small>{rules[c].kind}</small>
                      <b>{c}</b>
                      <span>{rules[c].short}</span>
                    </span>
                    <ChevronRight size={19} />
                  </button>
                ))}
                {!me.hand.length && <p>Du har inga kort kvar.</p>}
              </>
            )}
          </div>
          {rule && (
            <div className="hand-actions">
              <div role="status">
                {failed ? (
                  <span>
                    {error ||
                      "Kortet kunde inte spelas. Kontrollera valet och försök igen."}
                  </span>
                ) : (
                  reason ||
                  (rule.target && !validTarget
                    ? "Välj vem kortet ska gälla."
                    : validTarget
                      ? "Vald spelare • " + validTarget.name
                      : g.approval
                        ? "Spelledaren måste godkänna kortet."
                        : "Kortet förbrukas när du använder det.")
                )}
              </div>
              <button
                className="gold"
                disabled={unavailable || busy}
                onClick={play}
              >
                {unavailable ? (
                  <LockKeyhole size={19} />
                ) : (
                  <SendIcon size={19} />
                )}
                {busy
                  ? "Skickar…"
                  : g.approval
                    ? "Be om godkännande"
                    : "Använd kort"}
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
