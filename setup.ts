import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
mkdirSync("data", { recursive: true });
if (!existsSync(".env.local")) {
  const pin = String(randomInt(100000, 1000000)),
    salt = randomBytes(16).toString("hex");
  writeFileSync(
    ".env.local",
    "APP_MODE=local\nSESSION_SECRET=" +
      randomBytes(32).toString("hex") +
      "\nADMIN_PASSWORD_HASH=" +
      salt +
      ":" +
      scryptSync(pin, salt, 32).toString("hex") +
      "\n",
    { flag: "wx" },
  );
  writeFileSync("data/spelledare.txt", pin, { flag: "wx" });
}
console.log("Din PIN finns i data/spelledare.txt");
for (const ip of Object.values(networkInterfaces()).flat())
  if (ip?.family === "IPv4" && !ip.internal)
    console.log("http://" + ip.address + ":3000  /admin  /tv  /play");
