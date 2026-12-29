import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("Spelguide, två låsta mobiler, final och automatisk prisutdelning", async ({
  page,
  browser,
}) => {
  const click = (label: string) =>
    page.getByText(label, { exact: true }).click();
  await page.goto("/admin/settings");
  await page
    .getByPlaceholder("Din PIN")
    .fill(readFileSync("data/spelledare.txt", "utf8"));
  await click("Logga in");
  await click("Lagom kaos");
  await click("Nästa");
  const first = page.locator(".categorychoice").first();
  const before = await first.innerText();
  await first.getByText("Visa frågor").click();
  const preview = page.getByRole("dialog");
  await expect(preview.locator(".choice").first()).toContainText(" p");
  await preview.getByText("Stäng").click();
  expect(await first.innerText()).toBe(before);
  await click("Nästa");
  const group = page.locator(".effectgroups>details").first();
  await group.locator("summary").first().click();
  await group.getByText("Avaktivera alla").click();
  await expect(group.locator("summary").first()).toContainText("0 av 18");
  await group.getByText("Aktivera alla", { exact: true }).click();
  await expect(group.locator("summary").first()).toContainText("18 av 18");
  await click("Nästa");
  await click("Öppna lobby");
  const guests = [];
  for (const name of ["Liv", "Kim"]) {
    const p = await browser.newPage({ viewport: { width: 375, height: 667 } });
    await p.goto("/play");
    await p.getByPlaceholder("Ditt namn").fill(name);
    await p.getByText("Anslut till spelet").click();
    await p.locator(".buzz").waitFor();
    guests.push(p);
  }
  const tv = await browser.newPage();
  await tv.goto("/tv");
  await expect(page.locator(".scores>div")).toHaveCount(2);
  await click("Starta spelet");
  await click("Starta final");
  const drawer = page.locator(".drawer");
  const state = await page.evaluate(() =>
    fetch("/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role: "admin", action: "read" }),
    }).then((r) => r.json()),
  );
  const categories = state.g.board.map((q: { c: string }) => q.c);
  const q = state.bank.find(
    (x: { type: string; c: string }) =>
      x.type === "Buzzer" && !categories.includes(x.c),
  );
  await drawer.getByPlaceholder("Sök finalkategori").fill(q.c);
  await drawer
    .locator("button")
    .filter({ hasText: q.c + " ·" })
    .first()
    .click();
  await drawer
    .locator(".choice button")
    .filter({ hasText: q.q })
    .first()
    .click();
  await drawer.getByText("Starta final").click();
  await click("Starta satsning");
  for (const [i, p] of guests.entries()) {
    await p
      .locator("input:visible")
      .first()
      .fill(i ? "250" : "300");
    await p.getByText("Lås insats").click();
  }
  await expect(tv.getByText("Alla insatser är låsta!")).toBeVisible();
  await click("Visa finalfråga");
  for (const [i, p] of guests.entries()) {
    await p
      .locator("input:visible")
      .first()
      .fill(i ? "Min gissning" : q.a);
    await p.getByText("Lås svar").click();
  }
  await expect(tv.getByText("Alla svar är låsta!")).toBeVisible();
  await click("Stäng svar");
  await click("Börja avslöja");
  const active = page.locator(".active");
  await active.getByText("Kim", { exact: true }).click();
  await expect(tv.getByText("Min gissning")).toBeVisible();
  await expect(tv.getByText(/250 poäng/)).toHaveCount(0);
  await click("Visa insats");
  await expect(tv.getByText(/250 poäng/)).toBeVisible();
  await active.getByText("Liv", { exact: true }).click();
  await click("Visa insats");
  await click("Visa rätt svar");
  await expect(tv.getByText("Rätt svar", { exact: true })).toBeVisible();
  await expect(tv.getByText("Vinnare", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await expect(tv.locator("h1")).toHaveText("Liv");
  await click("Nästa pris");
  await expect(tv.getByText("Kvällens Gambler")).toBeVisible();
  await click("Visa prispallen");
  await expect(tv.locator(".prizelist")).toContainText("Kim");
  await click("Avsluta spelet");
  await expect(tv.getByText(/Vinnare • Liv/)).toBeVisible();
  for (const p of [...guests, tv]) await p.close();
});
