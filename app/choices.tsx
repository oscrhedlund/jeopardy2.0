import { useState } from "react";
import { Layers, Gem, Disc3, Check, Plus } from "lucide-react";
import { rules } from "../lib/card-rules";
import { cards, wheel, tiles } from "../lib/shared";
import type { Q } from "../lib/seed";
const descriptions: Record<string, string> = {
  Bomben:
    "Fel svar ger dubbelt avdrag när minuspoäng för fel är aktiverat. En fråga värd 300 kan kosta 600.",
  Jackpott:
    "Rätt svar ger även hela potten med tidigare poängavdrag. Därefter töms potten.",
  Kärnvapnet:
    "Vid fel svar förlorar du halva ditt positiva saldo, avrundat nedåt, om avdrag är aktiverade.",
  Identitetskris:
    "Två slumpade spelare byter poäng när frågan visas. Gäller individuellt spel.",
  "Robin Hood":
    "Vid rätt svar tar du upp till 300 poäng från ledaren om du själv inte leder.",
  Julklappen:
    "Välj ett av tre paket. Rätt svar ger 100, 300 eller 500 extra poäng.",
  Miljonären:
    "Alla satsar i hemlighet före frågan. Den som svarar spelar för sin insats i stället för rutans värde.",
  "Ombytta roller":
    "Den som trycker först väljer en annan deltagare som måste svara.",
  Duellen: "Spelledaren väljer två deltagare. Bara de får trycka.",
  Istiden: "Den som svarar rätt får välja vem som står över nästa knappfråga.",
  "Under bordet":
    "Välj en medspelare som inte får trycka. Den personen får halva poängändringen.",
  "Hemliga lådan":
    "Välj 100 extra poäng eller chansa på +700 eller −300. Bonusen räknas vid rätt svar.",
  "Kung för en dag":
    "Den som svarar rätt bestämmer vem som får svara på de tre följande ordinarie frågorna.",
  "Alla får 200":
    "Alla spelare får 200 poäng direkt. I lagläge delas poängen ut en gång per lag.",
  "Sist får 500": "Den som ligger sist får 500 poäng direkt.",
  "Fem gånger poängen":
    "Nästa frågas poäng multipliceras med fem. 200 blir 1 000.",
  "Alla får kort":
    "Varje spelare får ett slumpat tillåtet kort. Delad hand får ett per lag.",
  "Kasta alla kort": "Alla spelare förlorar hela sin korthand.",
  "Ingen förlust": "Nästa fråga ger inget poängavdrag vid fel svar.",
  "Alla byter kort": "Alla korthänder flyttas ett steg i deltagarordningen.",
  "Ingenting händer": "Spelet fortsätter utan någon ny effekt.",
  "Ledaren står över": "Spelaren i ledning kan inte trycka på nästa fråga.",
  "Alla fördröjs":
    "Alla får var sin slumpad fördröjning på 1–3 sekunder före nästa knapptryck.",
  "Slumpmässig immunitet": "En slumpad deltagare får skydd mot kortangrepp.",
  "Först och sist byter kort":
    "Ledaren och den som ligger sist byter hela sina korthänder.",
  "Alla satsar 300":
    "Nästa fråga blir värd 300 poäng i stället för rutans värde.",
  "Dela ut 500": "En slumpad spelare väljer vem som får 500 poäng.",
  "De två sista duellerar":
    "De två med lägst poäng möts ensamma på nästa buzzerfråga.",
  "Rösta om skatt":
    "Alla röstar. Den som får flest röster förlorar 20 procent av sitt positiva saldo.",
};
export function Effects({
  excluded,
  change,
}: {
  excluded: string[];
  change: (list: string[]) => void;
}) {
  return (
    <div className="effectgroups">
      {[cards, tiles, wheel].map((group, i) => {
        const Icon = [Layers, Gem, Disc3][i],
          title = ["Tillåtna kort", "Specialrutor", "Kaoshjulets utfall"][i];
        const toggle = (names: string[], on: boolean) =>
          change(
            on
              ? excluded.filter((x) => !names.includes(x))
              : [...new Set([...excluded, ...names])],
          );
        return (
          <details key={title}>
            <summary>
              <Icon /> {title} ·{" "}
              {group.filter((x) => !excluded.includes(x)).length} av{" "}
              {group.length}
            </summary>
            <div className="row">
              <button onClick={() => toggle(group, true)}>Aktivera alla</button>
              <button onClick={() => toggle(group, false)}>
                Avaktivera alla
              </button>
            </div>
            <div className="effectcards">
              {group.map((x) => {
                const rule = rules[x],
                  on = !excluded.includes(x);
                return (
                  <article className="choice" key={x}>
                    <button aria-pressed={on} onClick={() => toggle([x], !on)}>
                      {on ? <Check /> : <Plus />} {x}
                    </button>
                    <small data-kind={rule?.kind}>
                      <Icon size={15} /> {rule?.kind ?? title} ·{" "}
                      {on ? "Aktiv" : "Av"}
                    </small>
                    <p>{rule?.short ?? descriptions[x]?.split(". ")[0]}</p>
                    <details>
                      <summary>Så fungerar det</summary>
                      {rule ? (
                        <>
                          <p>{rule.description}</p>
                          <b>När kan jag spela?</b>
                          <p>{rule.when}</p>
                        </>
                      ) : (
                        descriptions[x]
                      )}
                    </details>
                  </article>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
export function Preview({
  name,
  bank,
  playable,
}: {
  name: string;
  bank: Q[];
  playable: Q[];
}) {
  const [open, setOpen] = useState(false);
  const questions = bank.filter((x) => x.c === name).sort((a, b) => a.v - b.v);
  return (
    <>
      <button
        className="peek"
        aria-label={"Visa frågor i " + name}
        onClick={() => setOpen(true)}
      >
        Visa frågor
      </button>
      {open && (
        <dialog
          className="questionpreview"
          aria-label={name}
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setOpen(false)}
        >
          <button onClick={() => setOpen(false)}>Stäng</button>
          <h2>{name}</h2>
          {questions.map((x) => (
            <div key={x.id} className="choice">
              <b>
                {x.v} p · {x.type}
              </b>
              {!playable.includes(x) && (
                <p>
                  {x.off
                    ? "Avstängd"
                    : ["Bild", "Ljud", "Video", "Vad händer sen?"].includes(
                          x.type,
                        ) && !x.options?.match(/^(https?:\/\/|\/api\?asset=)/)
                      ? "Media saknas"
                      : "Ingår inte i valt spelläge"}
                </p>
              )}
              <p>{x.q}</p>
              <details>
                <summary>Facit</summary>
                {x.a} {x.unit} {x.alternatives}
              </details>
            </div>
          ))}
          {!questions.length && <p>Kategorin är tom.</p>}
        </dialog>
      )}
    </>
  );
}
