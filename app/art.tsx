import { motion } from "motion/react";
import { cards } from "../lib/shared";
const emblems = [
  "M25 8h30v10H25z M37 15h6v9h-6z M40 24a21 21 0 1 0 .1 0 M40 30v15l12 6",
  "M13 25L40 10l27 15z M16 31h48 M21 32v26m12-26v26m14-26v26m12-26v26M13 60h54",
  "M40 10L64 20v16Q64 56 40 70Q16 56 16 36V20z M28 39l9 9 16-18",
  "M15 32h50v34H15z M10 23h60v13H10z M40 24C10 22 24 0 40 24C56 0 70 22 40 24V66",
  "M40 10v53M17 24h46M17 24L6 46h22zM63 24L52 46h22zM25 64h30",
  "M8 60l21-25 12 10 25-32 M47 13h19v19 M20 66h47",
  "M11 27l20-15 17 20-20 15z M31 45l18-14 19 24-19 14z M28 27h3 M43 47h3 M53 56h3",
  "M21 25Q40 11 59 25L65 67H15z M24 25C24 0 56 0 56 25 M22 38h36 M47 38v8",
  "M9 28Q40 0 71 28 M18 39Q40 19 62 39 M27 50Q40 37 53 50 M39 61h2 M11 11l58 58",
  "M17 12h46M17 68h46 M23 12Q23 33 40 40Q57 33 57 12 M23 68Q23 47 40 40Q57 47 57 68",
  "M40 10a30 30 0 1 0 .1 0 M23 31h5 M49 31h6 M23 46Q40 68 57 46",
  "M10 24h56L54 12 M66 24L54 36 M70 56H14l12-12 M14 56l12 12",
  "M30 12L9 33l21 21V42Q56 38 66 66Q71 20 30 23z",
  "M10 21L26 36l14-23 14 23 16-15-9 37H19z M20 66h40",
  "M16 13h48v54H16z M25 26h30 M25 38h25 M28 55h24 M28 55l8-8 M28 55l8 8",
  "M21 12L9 22Q14 61 56 70l13-14-17-12-8 9Q29 48 24 34l9-8z",
  "M40 10a30 30 0 1 0 .1 0 M19 19l42 42",
  "M15 39l27-27 16 16-27 27z M45 42l22 22 M9 65h33",
];
const prizes = [
  ["Kvällens besserwisser", 1, "Facit får äntligen en ledig kväll."],
  [
    "Självförtroende utan täckning",
    10,
    "Inga tvivel. Många alternativa sanningar.",
  ],
  ["Kvällens orm", 7, "Kortleken har begärt vittnesskydd."],
  ["Ekonomisk katastrof", 14, "Revisorn har gått hem."],
  ["Kvällens hasardspelare", 6, "Försiktighet var aldrig ett alternativ."],
  ["Slagpåsen", 2, "Kvällens mest eftertraktade måltavla."],
  ["Eftertänksam", 9, "Ett knapptryck värt att vänta på."],
  [
    "Kvällens sabotör",
    16,
    "Motståndarna har lämnat in ett gemensamt klagomål.",
  ],
  ["Lyxfällan", 12, "Det var roligt på toppen så länge det varade."],
  ["Kvällens möbel", 15, "Närvaron har varit orubblig."],
  ["Det tysta geniet", 8, "Kunskapen jobbar bäst i det tysta."],
  ["Årets comeback", 5, "Poängkurvan hittade tillbaka till livet."],
  [
    "Kvällens mest konsekventa förlorare",
    17,
    "Det krävs disciplin för att hålla en sådan jämn nivå.",
  ],
  ["Kvällens största chansning", 11, "Hela bordet höll andan."],
  ["Snabbast i väst", 0, "Knappen hann aldrig se det komma."],
  ["Publikens favorit", 3, "Studiopublikens dom är enhällig."],
  ["Kvällens vinnare", 13, "Högst upp på pallen!"],
] as const;
export function Art({ index }: { index: number }) {
  const color = ["#f24b40", "#2778dc", "#199b83", "#815328"][index % 4];
  return (
    <svg
      viewBox="0 0 100 100"
      style={{ width: "100%", height: "100%", display: "inline-block" }}
      aria-hidden="true"
    >
      <path fill="#ba620c" d="M50 0L96 23V76L50 100 4 76V23Z" />
      <path
        fill={color}
        stroke="#ffdf72"
        strokeWidth="4"
        d="M50 4L92 25V73L50 96 8 73V25Z"
      />
      <g
        transform="translate(10 10)"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path
          d={emblems[index]}
          stroke="#08173b"
          strokeWidth="9"
          transform="translate(0 3)"
        />
        <path d={emblems[index]} stroke="#fff4c4" strokeWidth="5" />
      </g>
    </svg>
  );
}
export function Medal({ title }: { title: string }) {
  const p = prizes.find(([name]) => title.startsWith(name));
  return (
    <motion.div
      key={title}
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div style={{ height: "18vh", margin: "auto" }}>
        <Art index={p?.[1] ?? 13} />
      </div>
      <p>{p?.[2]}</p>
    </motion.div>
  );
}
export function CardIcon({ name }: { name: string }) {
  return (
    <span style={{ width: 50, display: "inline-block" }}>
      <Art index={cards.indexOf(name)} />
    </span>
  );
}
