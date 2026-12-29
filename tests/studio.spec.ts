import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("Spelkväll med 15 telefoner", async ({ browser, page }) => {
  await page.goto("/");
  await page.getByText("Starta nytt spel").waitFor();
  await page.screenshot({ path: "data/menu.png" });
  await page.getByText("Starta nytt spel").click();
  await page
    .getByPlaceholder("Din PIN")
    .fill(readFileSync("data/spelledare.txt", "utf8"));
  await page.getByText("Logga in").click();
  for (let i = 0; i < 3; i++)
    await page.getByText("Nästa", { exact: true }).click();
  await page.getByText("Öppna lobby").click();
  await page.getByText("Starta spelet").waitFor();
  const tv = await browser.newPage();
  await tv.goto("/tv");
  const guests = await Promise.all(
    Array.from({ length: 15 }, async (_, i) => {
      const p = await browser.newPage({
        viewport: { width: 375, height: 667 },
      });
      await p.goto("/play");
      await p.getByPlaceholder("Ditt namn").fill("Spelare " + i);
      await p.getByText("Anslut till spelet").click();
      await p.locator(".buzz").waitFor();
      return p;
    }),
  );
  await expect(tv.locator(".scores>div")).toHaveCount(15);
  await page.getByText("Starta spelet").click();
  await expect(tv.getByText("Vem väljer första kategorin?")).toBeVisible();
  await tv.locator(".board").waitFor();
  for (const [width, height] of [
    [1920, 1080],
    [3840, 2160],
  ]) {
    await tv.setViewportSize({ width, height });
    await tv.screenshot({ path: "data/tv" + width + ".png" });
    expect(
      await tv.evaluate(() => document.body.scrollWidth <= innerWidth),
    ).toBe(true);
  }
  // Keep the simultaneous buzzer test on an ordinary 100-point tile.
  const board = await page.evaluate(async () =>
    fetch("/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "read", role: "admin" }),
    }).then((r) => r.json()),
  );
  await page
    .locator(".board button")
    .filter({ hasText: /^100/ })
    .nth(board.g.doubleIndex === 0 ? 1 : 0)
    .click();
  await expect(tv.locator("section h1")).not.toHaveText("Gör er redo!");
  await expect(page.getByText("Lås", { exact: true })).toBeVisible();
  await Promise.all(guests.map((p) => p.locator(".buzz:enabled").waitFor()));
  const data = await guests[0].evaluate(async () =>
    fetch("/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "read" }),
    }).then((r) => r.json()),
  );
  expect(data.g.board.some((q: { a: string }) => q.a)).toBe(false);
  expect(data.bank).toHaveLength(0);
  await Promise.all(
    guests.map((p) => p.locator(".buzz").dispatchEvent("pointerdown")),
  );
  await page.getByText("RÄTT", { exact: true }).waitFor();
  for (const [width, height] of [
    [1024, 768],
    [1180, 820],
    [1366, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: "data/admin" + width + ".png" });
    await expect(page.getByText("RÄTT", { exact: true })).toBeInViewport();
  }
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    const p = guests[0];
    await p.setViewportSize({ width, height });
    await p.screenshot({ path: "data/mobile" + width + ".png" });
    await expect(p.locator(".buzz")).toBeInViewport();
  }
  await page.getByText("RÄTT", { exact: true }).click();
  await expect(tv.getByText(/Rätt!/)).toBeVisible();
  await page.getByText("Visa brädet").click();
  await expect(
    page.locator(".scores strong").getByText("100", { exact: true }),
  ).toHaveCount(1);
  await guests[0].reload();
  await guests[0].locator(".buzz").waitFor();
  await page.getByText("Regi", { exact: true }).click();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByText("Avsluta spelet").click();
  await expect(tv.getByText(/Vinnare •/)).toBeVisible();
});
test("Alla 30 rutor med iPad-kontrollen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/admin/settings");
  await page
    .getByPlaceholder("Din PIN")
    .fill(readFileSync("data/spelledare.txt", "utf8"));
  const click = async (label: string) =>
    page.getByText(label, { exact: true }).click();
  await click("Logga in");
  await click("Klassiskt");
  for (let i = 0; i < 3; i++) await click("Nästa");
  await click("Öppna lobby");
  await click("Lägg till testspelare");
  await page.locator(".scores>div").waitFor();
  await click("Starta spelet");
  for (let i = 0; i < 30; i++) {
    await page.locator(".board button:enabled").first().click();

    const stake = page.getByRole("button", { name: "Satsa", exact: true });
    await stake.or(page.getByText("Test 1 buzz")).waitFor();
    if (await stake.isVisible()) {
      await page
        .locator('input[name="points"]')
        .fill(String(((i % 5) + 1) * 100));
      await stake.click();
    } else await click("Test 1 buzz");
    await click("RÄTT");
    await expect(page.getByText("Visa facit", { exact: true })).toHaveCount(0);
    await click("Visa brädet");
    await expect(page.locator(".board button:enabled")).toHaveCount(29 - i);
  }
  await expect(page.locator(".scores strong")).toHaveText("9000");
  await click("Regi");
  page.on("dialog", (dialog) => dialog.accept());
  await click("Avsluta spelet");
  await page.getByText("Starta nytt spel").waitFor();
  await page.goto("/results");
  await expect(page.getByText(/30 frågor/)).toBeVisible();
});
test("Avbrutna mobilanrop kan återhämta sig", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api", async (route) => {
    if (route.request().method() === "POST") {
      await new Promise((resolve) => setTimeout(resolve, 9400));
      await route.abort().catch(() => {});
    } else await route.continue();
  });
  await page.goto("/play");
  await expect(page.getByText(/Ingen kontakt med spelservern/)).toBeVisible({
    timeout: 11500,
  });
  await expect(page.getByText("Försök igen")).toBeVisible();
  await page.unroute("**/api");
  await expect(
    page.getByText(/Slutresultat|Väntar på spel|Anslut till spelet/).first(),
  ).toBeVisible({ timeout: 11000 });
});
test("avsluta pausat spel och öppna en ny lobby från guiden", async ({
  page,
}) => {
  await page.goto("/admin/settings");
  await page
    .getByPlaceholder("Din PIN")
    .fill(readFileSync("data/spelledare.txt", "utf8"));
  const click = async (label: string) =>
    page.getByText(label, { exact: true }).click();
  await click("Logga in");
  async function create() {
    for (let i = 0; i < 3; i++) await click("Nästa");
    await click("Öppna lobby");
    await expect(page.getByRole("heading", { name: "Lobby" })).toBeVisible();
  }
  await create();
  await click("Paus");
  await expect(page.getByText("Fortsätt", { exact: true })).toBeVisible();
  await click("Regi");
  page.on("dialog", (dialog) => dialog.accept());
  await click("Avsluta spelet");
  await click("Starta nytt spel");
  await create();
  await click("Paus");
  await expect(page.getByText("Fortsätt", { exact: true })).toBeVisible();
  await page.goto("/admin/settings");
  await expect(page.getByText(/sparas under Tidigare spel/)).toBeVisible();
  await create();
  await click("Paus");
  await expect(page.getByText("Fortsätt", { exact: true })).toBeVisible();
  await page.goto("/results");
  await click("Öppna pausat spel");
  await expect(page.getByText("Fortsätt", { exact: true })).toBeVisible();
});
import { cards } from "../lib/shared";
test("Mobilens korthand, avbryt, välj spelare och använd kort", async ({
  page,
  request,
}) => {
  const post = async (action: string, params: Record<string, unknown> = {}) => {
    const res = await request.post("/api", {
      data: { role: "admin", action, ...params },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    return res.json();
  };
  const state = await post("login", {
    value: readFileSync("data/spelledare.txt", "utf8"),
  });
  if (!["idle", "finished"].includes(state.g.phase))
    await post("finish", { rev: state.rev, turn: state.g.turn });
  const keep = ["Jultomten", "Diplomatisk immunitet", "Försäkringskassan"];
  const game = await post("new", {
    value: "Kortkväll",
    ids: ["s0"],
    rows: 1,
    cols: 1,
    rounds: 1,
    count: 3,
    seconds: 20,
    excluded: cards.filter((c) => !keep.includes(c)),
  });
  await post("bot", {
    rev: game.rev,
    turn: game.g.turn,
    value: "Alice",
    av: 4,
  });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/play");
  await page.getByPlaceholder("Ditt namn").fill("Kim");
  await page.getByText("Anslut till spelet").click();
  const hand = page.getByRole("button", { name: /Hemliga kort/ });
  await hand.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Jultomten", { exact: true }).click();
  await expect(dialog.getByText(/Du kan spela kort när/)).toBeVisible();
  await dialog.getByLabel("Stäng korten").click();
  const lobby = await post("read");
  await post("board", { turn: lobby.g.turn, rev: lobby.rev });
  await page.getByText(/väljer kategori/).waitFor();
  for (const [width, height] of [
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(hand).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: "data/hand-button-" + width + ".png" });
    await hand.click();
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(240);
    await page.screenshot({ path: "data/hand-list-" + width + ".png" });
    await dialog.getByText("Jultomten", { exact: true }).click();
    await expect(dialog.getByText("Använd kort")).toBeDisabled();
    await dialog.getByRole("button", { name: "Alice" }).click();
    await expect(dialog.getByText("Använd kort")).toBeEnabled();
    await expect(dialog.getByText("Använd kort")).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByLabel("Stäng korten")).toBeInViewport({
      ratio: 1,
    });
    await page.screenshot({ path: "data/hand-detail-" + width + ".png" });
    await dialog.getByLabel("Stäng korten").click();
    await expect(hand).toHaveAccessibleName(/3 kort/);
  }
  await hand.click();
  await dialog.getByText("Diplomatisk immunitet", { exact: true }).click();
  await expect(dialog.getByRole("group", { name: "Deltagare" })).toHaveCount(0);
  await dialog.getByLabel("Tillbaka till korten").click();
  await dialog.getByText("Jultomten", { exact: true }).click();
  await expect(dialog.getByText("Använd kort")).toBeDisabled();
  await dialog.getByRole("button", { name: "Alice" }).click();
  await dialog.getByText("Använd kort").click();
  await expect(dialog).not.toBeVisible();
  await expect(hand).toHaveAccessibleName(/2 kort/);
  const after = await post("read");
  expect(after.g.players.map((x: { score: number }) => x.score)).toEqual([
    500, 750,
  ]);
});
test("biblioteket öppnar kategorier först och avgränsar frågorna", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/admin/questions");
  await page
    .getByPlaceholder("Din PIN")
    .fill(readFileSync("data/spelledare.txt", "utf8"));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Logga in").click();
  await expect(
    page.getByRole("heading", { name: "Frågebibliotek" }),
  ).toBeVisible();
  await expect(page.locator(".question-row")).toHaveCount(0);
  await button("Ny kategori").click();
  await page.getByLabel("Kategorinamn").fill("Min testkategori");
  await button("Skapa kategori").click();
  await button("Redigera Min testkategori").click();
  await page.getByLabel("Kategorinamn").fill("Vår familj");
  await page
    .getByLabel("Beskrivning (valfritt)")
    .fill("Vem minns vad från förra julen?");
  await button("Spara ändringar").click();
  await expect(page.locator(".open-category").first()).toHaveAccessibleName(
    "Öppna Vår familj",
  );
  await button("Öppna Vår familj").click();
  await button("Ny fråga").click();
  await page.getByLabel("Fråga", { exact: true }).fill("Vem vann förra året?");
  await page.getByLabel("Facit", { exact: true }).fill("Kim");
  await expect(button("Spara")).toBeDisabled();
  const points = page.getByLabel("Poäng", { exact: true });
  await points.selectOption("300");
  await button("Spara").click();
  await expect(page.locator(".question-row")).toHaveCount(1);
  await button("Ny fråga").click();
  await page.getByLabel("Fråga", { exact: true }).fill("Vilken dag?");
  await page.getByLabel("Facit", { exact: true }).fill("Fredag");
  await points.selectOption("100");
  await button("Spara").click();
  const scores = page.locator(".question-row strong");
  await expect(scores).toHaveText(["100 p", "300 p"]);
  await button("Redigera fråga Vilken dag?").click();
  await points.selectOption("500");
  await button("Spara").click();
  await expect(scores).toHaveText(["300 p", "500 p"]);
  page.once("dialog", (d) => d.accept());
  await button("Ta bort fråga Vilken dag?").click();
  await expect(scores).toHaveText(["300 p"]);
  await page.reload();
  await button("Redigera fråga Vem vann förra året?").click();
  await page.getByLabel("Fråga", { exact: true }).fill("Vem vann i fjol?");
  await button("Spara").click();
  await button("Alla kategorier").click();
  await expect(button("Öppna Vår familj")).toBeVisible();
  for (const width of [1024, 375]) {
    await page.setViewportSize({ width, height: width === 1024 ? 768 : 667 });
    await page.screenshot({ path: "data/categories-" + width + ".png" });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
  await button("Öppna Vår familj").click();
  page.once("dialog", (d) => d.accept());
  await button("Ta bort fråga Vem vann i fjol?").click();
  await expect(page.locator(".question-row")).toHaveCount(0);
  await button("Alla kategorier").click();
  page.once("dialog", (d) => d.accept());
  await button("Ta bort Vår familj").click();
  await expect(button("Öppna Vår familj")).toHaveCount(0);
});
test("Dubbeln från mobilen till storbilden", async ({
  request,
  page,
  browser,
}) => {
  const post = async (action: string, data = {}) => {
    const response = await request.post("/api", {
      data: { role: "admin", action, ...data },
    });
    expect(response.ok(), await response.text()).toBeTruthy();
    return response.json();
  };
  let state = await post("login", {
    value: readFileSync("data/spelledare.txt", "utf8"),
  });
  const act = async (action: string, data = {}) => {
    state = await post(action, { turn: state.g.turn, rev: state.rev, ...data });
  };
  if (!["idle", "finished"].includes(state.g.phase)) await act("finish");
  await act("new", {
    ids: ["s0"],
    rows: 1,
    cols: 1,
    rounds: 1,
    count: 0,
    seconds: 20,
    classic: true,
  });
  await page.goto("/play");
  await page.getByPlaceholder("Ditt namn").fill("Kim");
  await page.getByText("Anslut till spelet").click();
  await page.getByText("Du är med!").waitFor();
  const tv = await browser.newPage();
  await tv.goto("/tv");
  await act("read");
  await act("board");
  await expect(tv.getByText("Kim väljer kategori")).toBeVisible({
    timeout: 10000,
  });
  await act("select", { index: 0, display: true });
  await expect(tv.getByText("Dubbeln!")).toBeVisible();
  await expect(tv.getByText(state.g.board[0].q, { exact: true })).toHaveCount(
    0,
  );
  await page.locator('input[name="points"]').fill("375");
  await page.getByText("Satsa", { exact: true }).click();
  await expect(tv.locator("section h1")).toHaveText(state.g.board[0].q);
  await act("read");
  await act("judge", { ok: false });
  await expect(tv.locator("section h1")).toHaveText(state.g.board[0].a);
  expect(state.g.players[0].score).toBe(-375);
  await act("end");
  await expect(tv.getByText("Kim väljer kategori")).toBeVisible();
  await act("finish");
  await tv.close();
});
test("media på storbild", async ({ page, browser }) => {
  const post = async (action: string, data = {}) => {
    const res = await page.request.post("/api", {
      data: { role: "admin", action, ...data },
    });
    if (!res.ok()) throw Error(await res.text());
    return res.json();
  };
  let state = await post("login", {
    value: readFileSync("data/spelledare.txt", "utf8"),
  });
  const act = async (action: string, data = {}) => {
    state = await post(action, { rev: state.rev, turn: state.g.turn, ...data });
  };
  if (!["idle", "finished"].includes(state.g.phase)) await act("finish");
  await page.goto("/admin/questions");
  await page.locator(".open-category").first().click();
  const wav = Buffer.alloc(160044, 128);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(8000, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  const ids = [];
  for (const name of ["Bildfråga", "Musikfråga"]) {
    await page.getByRole("button", { name, exact: true }).click();
    const drawer = page.locator(".drawer");
    await drawer
      .locator("input[type=file]")
      .setInputFiles(
        name === "Bildfråga"
          ? "public/icon-192.png"
          : { name: "test.wav", mimeType: "audio/wav", buffer: wav },
      );
    await drawer.locator("audio,img").first().waitFor();
    await drawer.getByLabel("Fråga", { exact: true }).fill(name + " test");
    await drawer.getByLabel("Facit", { exact: true }).fill("Svar");
    await drawer.getByLabel("Poäng", { exact: true }).selectOption("200");
    await drawer.getByText("Spara", { exact: true }).click();
    await drawer.waitFor({ state: "hidden" });
    await act("read");
    ids.push(state.bank.find((x: { q: string }) => x.q === name + " test").id);
  }
  await act("new", {
    value: "Lagom kaos",
    ids,
    cols: 1,
    rows: 2,
    rounds: 1,
    count: 0,
    seconds: 20,
  });
  await act("bot", { value: "Alice", av: 4 });
  const tv = await browser.newPage();
  await tv.goto("/tv");
  await tv.getByText(/Starta ljud/).click();
  await expect(tv.getByText(/Lagom kaos|Omgång 1/)).toHaveCount(0);
  for (const index of [0, 1]) {
    await act("board");
    await act("select", { index, display: true });
    if (state.g.phase === "doubleBet") await act("doubleBet", { value: "200" });
    if (!index)
      await expect
        .poll(() =>
          tv
            .getByAltText("Frågebild")
            .evaluate((el) => (el as HTMLImageElement).naturalWidth),
        )
        .toBeGreaterThan(0);
  }
  const clip = tv.locator("audio");
  const time = () =>
    clip.evaluate((el) => (el as HTMLAudioElement).currentTime);
  await expect.poll(time).toBeGreaterThan(1);
  if (state.g.phase === "open")
    await expect(tv.getByText("Svara nu")).toBeVisible();
  expect(await time()).toBeGreaterThan(1);
  await act("media", { value: "Paus" });
  await expect(clip).toHaveJSProperty("paused", true);
  await act("media", { value: "Spela" });
  await expect(clip).toHaveJSProperty("paused", false);
  if (state.g.phase === "open") {
    await act("simulate", { target: state.g.players[0].id });
    await expect(clip).toHaveCount(0);
    await expect(tv.getByText("Musikfråga test")).toHaveCount(0);
    await expect(tv.getByText(/Alice svarar/)).toBeVisible();
  }
  await act("judge", { ok: false });
  await expect(tv.getByText(/Fel!/)).toBeVisible();
  await expect(tv.locator("section h1")).toHaveText("Svar");
  await tv.close();
});
