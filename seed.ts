import env from "@next/env";
import { transact } from "./lib/store";
import { seed } from "./lib/seed";
env.loadEnvConfig(process.cwd());
const n = await transact(true, (d) => {
  const previous = new Set(d.seeded || d.bank.map((x) => x.id));
  const missing = seed.filter((x) => !previous.has(x.id));
  d.bank.push(...missing);
  d.seeded = [...previous, ...missing.map((x) => x.id)];
  d.rev++;
  return missing.length;
});
console.log(n, "nya frågor tillagda");
process.exit(0);
