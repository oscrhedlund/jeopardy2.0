import { writeFileSync } from "node:fs";
import sharp from "sharp";
const K = "M0 0H24V38L41 0H68L44 46 68 100H40L24 58V100H0Z";
const P =
  "M0 0H35Q64 0 64 30V38Q64 65 34 65H24V100H0ZM24 20V45H31Q40 45 40 36V29Q40 20 31 20Z";
const bang =
  "M0 -10H31L25 68H6ZM2 85Q2 72 15 72Q29 72 29 85V89Q29 102 15 102Q2 102 2 89Z";
const glyphs = [
  [0, K],
  [70, "M0 0H24L43 52V0H65V100H41L22 48V100H0Z"],
  [141, "M0 0H57V21H24V39H53V59H24V79H58V100H0Z"],
  [
    204,
    "M0 31Q0 -2 34 -2Q68 -2 68 31V69Q68 102 34 102Q0 102 0 69ZM25 29V71Q25 81 34 81Q43 81 43 71V29Q43 19 34 19Q25 19 25 29Z",
  ],
  [278, P],
  [346, P],
  [401, "M0 100L19 0H55L73 100H48L46 82H26L24 100ZM29 62H43L36 18Z"],
  [
    477,
    "M0 0H35Q64 0 64 29V34Q64 51 51 57L68 100H41L29 64H24V100H0ZM24 20V44H31Q40 44 40 35V29Q40 20 31 20Z",
  ],
  [
    549,
    "M0 0H32Q66 0 66 34V66Q66 100 32 100H0ZM24 21V79H30Q41 79 41 65V35Q41 21 30 21Z",
  ],
  [614, "M0 0H26L37 39 48 0H74L49 62V100H25V62Z"],
  [691, bang],
];
const letters = glyphs
  .map(
    ([x, d], i) =>
      '<path transform="translate(' +
      x +
      ')" d="' +
      d +
      '" fill="url(#' +
      (i < 4 ? "cream" : i === 10 ? "red" : "gold") +
      ')"/>',
  )
  .join("");
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -24 804 210"><title>Kneoppardy!</title><defs><linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f8ecd5"/></linearGradient><linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fff197"/><stop offset=".48" stop-color="#ffd94b"/><stop offset="1" stop-color="#ffad15"/></linearGradient><linearGradient id="red" x2="0" y2="1"><stop stop-color="#ff7150"/><stop offset="1" stop-color="#ff273f"/></linearGradient><g id="type" fill-rule="evenodd">' +
  letters +
  '</g></defs><g transform="translate(40 54) rotate(-3) skewX(-9)" stroke-linejoin="round"><use href="#type" stroke="#001335" stroke-width="14" y="10"/><use href="#type" stroke="#2253b9" stroke-width="6" y="8"/><use href="#type" stroke="#061c55" stroke-width="5"/><use href="#type"/><path d="M715 -17l4 -13 7 3zM733 -11l12 -9 3 6zM697 -16l-7 -10 6 -2z" fill="#ffdc53"/></g></svg>';
writeFileSync("public/kneoppardy.svg", svg);
const icon =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><title>Kneoppardy!</title><rect width="160" height="160" fill="#07142f"/><rect x="7" y="7" width="146" height="146" rx="33" fill="#123fa5" stroke="#3268db" stroke-width="4"/><g transform="translate(37 34) skewX(-10)"><path d="' +
  K +
  '" fill="#07142f" transform="translate(0 6)"/><path d="' +
  K +
  '" fill="#ffd34e"/><g transform="translate(72)"><path d="' +
  bang +
  '" fill="#07142f" transform="translate(0 6)"/><path d="' +
  bang +
  '" fill="#fff9e6"/><path d="M2 85Q2 72 15 72Q29 72 29 85V89Q29 102 15 102Q2 102 2 89Z" fill="#ff4842"/></g></g></svg>';
writeFileSync("public/icon.svg", icon);
for (const size of [180, 192, 512])
  await sharp(Buffer.from(icon))
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
