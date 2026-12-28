import { fresh, type DB } from "./engine";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
let local: DatabaseSync;
let pg: ReturnType<typeof drizzle>;
export async function transact<T>(write: boolean, fn: (d: DB) => T) {
  if (process.env.APP_MODE === "cloud") {
    if (!process.env.DATABASE_URL) throw Error("DATABASE_URL saknas");
    pg ??= drizzle(
      postgres(process.env.DATABASE_URL, { prepare: false, max: 2 }),
    );
    return pg.transaction(async (tx) => {
      let rows = await tx.execute(
        sql`select body from studio where id=1 ${write ? sql`for update` : sql``}`,
      );
      if (!rows.length) {
        await tx.execute(
          sql`insert into studio values(1,${JSON.stringify(fresh())}::jsonb) on conflict do nothing`,
        );
        rows = await tx.execute(
          sql`select body from studio where id=1 for update`,
        );
      }
      const d = (
          typeof rows[0].body === "string"
            ? JSON.parse(rows[0].body)
            : rows[0].body
        ) as DB,
        r = fn(d);
      if (write)
        await tx.execute(
          sql`update studio set body=${JSON.stringify(d)}::jsonb where id=1`,
        );
      return r;
    });
  }
  if (process.env.VERCEL) throw Error("Välj cloud på Vercel");
  if (!local) {
    mkdirSync("data", { recursive: true });
    local = new DatabaseSync(process.env.QUIZ_DB || "data/studio.sqlite");
    local.exec(
      "pragma busy_timeout=5000;pragma journal_mode=WAL;create table if not exists studio(id integer primary key,body text)",
    );
    local
      .prepare("insert or ignore into studio values(1,?)")
      .run(JSON.stringify(fresh()));
  }
  if (write) local.exec("begin immediate");
  try {
    const d = JSON.parse(
      local.prepare("select body from studio where id=1").get()!.body as string,
    ) as DB;
    const result = fn(d);
    if (write) {
      local
        .prepare("update studio set body=? where id=1")
        .run(JSON.stringify(d));
      local.exec("commit");
    }
    return result;
  } catch (e) {
    if (write) local.exec("rollback");
    throw e;
  }
}
