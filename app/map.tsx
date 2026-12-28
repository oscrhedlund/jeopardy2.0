import { useState } from "react";
import { coordinates, km } from "../lib/geo";
import { motion } from "motion/react";
export function MapQuiz({
  submit,
  correct,
  answers = [],
}: {
  submit?: (v: string) => void;
  correct?: string;
  answers?: { name: string; text: string }[];
}) {
  const [pin, place] = useState(""),
    [zoom, set] = useState(1);
  return (
    <div
      style={{
        maxWidth: "100%",
        width: submit ? "90vw" : "60vw",
        margin: "auto",
      }}
    >
      <div style={{ overflow: "auto", maxHeight: "44vh" }}>
        <div
          style={{
            background: "url(/world.svg) center/100% 100% #052559",
            width: 100 * zoom + "%",
            aspectRatio: 2,
            position: "relative",
          }}
          onClick={(e) => {
            if (submit) {
              const b = e.currentTarget.getBoundingClientRect();
              place(
                (90 - (180 * (e.clientY - b.top)) / b.height).toFixed(3) +
                  "," +
                  ((360 * (e.clientX - b.left)) / b.width - 180).toFixed(3),
              );
            }
          }}
        >
          {[...answers, { name: "", text: correct || pin }].map(
            ({ text, name }, i) => {
              const point = coordinates(text);
              if (!point) return null;
              return (
                <motion.span
                  key={i}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.3 }}
                  style={{
                    position: "absolute",
                    top: (90 - point[0]) / 1.8 + "%",
                    left: (point[1] + 180) / 3.6 + "%",
                    transform: "translate(-50%,-50%)",
                    background: name ? "#df3030" : "gold",
                    borderRadius: 20,
                    color: "#111",
                    padding: 5,
                    fontSize: 14,
                  }}
                  title={name}
                >
                  {name ? i + 1 : "●"}
                </motion.span>
              );
            },
          )}
        </div>
      </div>
      <small>Natural Earth • World Atlas © Michael Bostock</small>
      {submit && (
        <>
          <button onClick={() => set(zoom === 4 ? 1 : zoom * 2)}>
            Zoom {zoom}×
          </button>
          <button disabled={!pin} onClick={() => submit(pin)}>
            Skicka nål
          </button>
        </>
      )}
      {correct &&
        answers.map((a, i) => (
          <span key={i}>
            {i + 1}. {a.name} {km(a.text, correct)} km　
          </span>
        ))}
    </div>
  );
}
