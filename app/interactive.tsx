import { Reorder } from "motion/react";
import { useState, useRef, useEffect } from "react";
import type { Q } from "../lib/seed";

export function SortAnswer({
  options,
  submit,
}: {
  options: string;
  submit: (v: string) => void;
}) {
  const [list, sort] = useState(options.split("|"));
  const move = (i: number, j: number) => {
    const copy = list.slice();
    [copy[i], copy[j]] = [copy[j], copy[i]];
    sort(copy);
  };
  return (
    <>
      <p>Dra för att ordna eller använd pilarna.</p>
      <Reorder.Group axis="y" values={list} onReorder={sort}>
        {list.map((x, i) => (
          <Reorder.Item
            value={x}
            key={x}
            style={{
              touchAction: "none",
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: 5,
              background: "#0b2148",
              borderBottom: "1px solid #3960aa",
            }}
          >
            <span style={{ flex: 1 }}>
              {i + 1}. {x}
            </span>
            <button
              aria-label={"Flytta upp " + x}
              disabled={!i}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => move(i, i - 1)}
            >
              ↑
            </button>
            <button
              aria-label={"Flytta ned " + x}
              disabled={i === list.length - 1}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => move(i, i + 1)}
            >
              ↓
            </button>
          </Reorder.Item>
        ))}
      </Reorder.Group>
      <button className="gold" onClick={() => submit(list.join("|"))}>
        Skicka ordning
      </button>
    </>
  );
}

export function Photo({ q, fraction }: { q: Q; fraction: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [image, set] = useState<HTMLImageElement>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    const img = new Image();
    img.onload = () => set(img);
    img.onerror = () => fail(true);
    img.src = q.options || "";
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [q.options]);
  const pixels = Math.round(8 * Math.pow(160, fraction));
  useEffect(() => {
    const el = ref.current;
    if (el && image) {
      el.width = pixels;
      el.height = Math.max(
        1,
        Math.round((pixels * image.height) / image.width),
      );
      el.getContext("2d")?.drawImage(image, 0, 0, el.width, el.height);
    }
  }, [image, pixels]);
  if (failed) return <p>Bilden kunde inte läsas in</p>;
  return (
    <div
      style={{
        overflow: "hidden",
        margin: "auto",
        width: "fit-content",
        maxWidth: "80vw",
      }}
    >
      {q.mode === "Pixlar" && fraction < 1 ? (
        <canvas
          ref={ref}
          style={{
            height: "40vh",
            maxWidth: "80vw",
            imageRendering: "pixelated",
          }}
        />
      ) : (
        <img
          src={q.options}
          alt="Frågebild"
          style={{
            transform:
              "scale(" +
              (q.mode === "Zooma ut"
                ? 1 + 3 * (1 - fraction)
                : q.mode === "Inzoomad" && fraction < 1
                  ? 3
                  : 1) +
              ")",
          }}
        />
      )}
    </div>
  );
}
