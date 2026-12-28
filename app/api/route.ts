import { NextRequest, NextResponse } from "next/server";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { transact } from "../../lib/store";
import { run, view } from "../../lib/engine";
import { networkInterfaces } from "node:os";
import { put } from "@vercel/blob";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import QR from "qrcode";
// Local studio presence expires even when the game revision doesn't change.
const heartbeats = new Map<string, number>();
const attempts = new Map<string, number[]>();
const sign = (s: string) =>
  createHmac("sha256", process.env.SESSION_SECRET!).update(s).digest("hex");
export async function POST(req: NextRequest) {
  try {
    const binary = req.headers.get("x-quiz-upload") === "1";
    if (
      (!binary &&
        !req.headers.get("content-type")?.startsWith("application/json")) ||
      (req.headers.get("origin") &&
        new URL(req.headers.get("origin")!).host !== req.headers.get("host"))
    )
      return new Response(null, { status: 403 });
    if (!process.env.SESSION_SECRET)
      throw Error("Kör npm run setup:local och starta om");
    const b = binary
        ? {
            action: "upload",
            role: "admin",
            type: req.headers.get("content-type"),
          }
        : await req.json(),
      a = b.action;
    const token = req.cookies.get("host")?.value || "",
      expires = token.split(".")[0];
    let admin =
      b.role === "admin" &&
      Number(expires) > Date.now() &&
      token === expires + "." + sign(expires);
    const key = ["join", "recover"].includes(a)
      ? crypto.randomUUID()
      : req.cookies.get("guest")?.value || "";
    if (a === "login") {
      const ip = req.headers.get("x-real-ip") || "local",
        recent = (attempts.get(ip) || []).filter((n) => Date.now() - n < 60000);
      if (recent.length >= 6) throw Error("Vänta en minut");
      attempts.set(ip, [...recent, Date.now()]);
      const [salt, hash] = process.env.ADMIN_PASSWORD_HASH!.split(":");
      if (
        !timingSafeEqual(
          scryptSync(String(b.value), salt, 32),
          Buffer.from(hash, "hex"),
        )
      )
        throw Error("Fel PIN");
      admin = true;
      attempts.delete(ip);
    }
    if (a === "upload") {
      if (!admin) return new Response(null, { status: 403 });
      const type = zmedia(b.type);
      const limit = process.env.APP_MODE === "cloud" ? 3000000 : 25000000;
      if (Number(req.headers.get("content-length")) > limit && binary)
        return new Response(null, { status: 413 });
      const bytes = binary
        ? Buffer.from(await req.arrayBuffer())
        : Buffer.from(b.value, "base64");
      if (!bytes.length || bytes.length > limit)
        return new Response(null, { status: 413 });
      const file =
        crypto.randomUUID() +
        "." +
        (type === "audio/mp4" ? "m4a" : type.split("/")[1]);
      if (process.env.APP_MODE === "cloud") {
        const result = await put("quiz/" + file, bytes, {
          access: "public",
          contentType: type,
        });
        return NextResponse.json({ url: result.url });
      }
      mkdirSync("data/media", { recursive: true });
      writeFileSync("data/media/" + file, bytes);
      return NextResponse.json({ url: "/api?asset=" + file });
    }
    if (a === "qr") {
      const host = req.headers.get("host")!;
      const lan = Object.values(networkInterfaces())
        .flat()
        .find(
          (x) =>
            x?.family === "IPv4" &&
            !x.internal &&
            /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
        );
      const url =
        (process.env.NEXT_PUBLIC_APP_URL ||
          (req.headers.get("x-forwarded-proto") || "http") +
            "://" +
            (lan
              ? host.replace(/^(localhost|127\.0\.0\.1)/, lan.address)
              : host)) + "/play";
      return NextResponse.json({
        url,
        qr: await QR.toDataURL(url, { width: 480, margin: 2 }),
      });
    }
    const write = !["login", "read", "logout"].includes(a);
    const data = await transact(write, (d) => {
      if (write) run(d, b, admin, sign(key));
      if (
        process.env.APP_MODE !== "cloud" &&
        b.screen === "play" &&
        d.keys[sign(key)]
      )
        heartbeats.set(d.keys[sign(key)], Date.now());
      return !write && a === "read" && b.rev === d.rev && b.admin === admin
        ? { now: Date.now() }
        : view(d, admin && a !== "logout", sign(key));
    });
    if (process.env.APP_MODE !== "cloud") {
      const now = Date.now();
      if (b.screen === "play") heartbeats.set("play", now);
      if (b.screen === "tv") heartbeats.set("tv", now);
      for (const [id, seen] of heartbeats)
        if (now - seen > 12000) heartbeats.delete(id);
    }
    const res = NextResponse.json(
      admin && process.env.APP_MODE !== "cloud"
        ? { ...data, present: [...heartbeats.keys()] }
        : data,
    );
    const opts = {
      httpOnly: true,
      sameSite: "strict" as const,
      secure: !!process.env.VERCEL,
      path: "/",
    };
    if (a === "login") {
      const end = String(Date.now() + 43200000);
      res.cookies.set("host", end + "." + sign(end), opts);
    }
    if (a === "logout") res.cookies.delete("host");
    if (["join", "recover"].includes(a))
      res.cookies.set("guest", key, { ...opts, maxAge: 604800 });
    if (write && "rev" in data && process.env.ABLY_API_KEY) {
      try {
        const { Rest } = await import("ably");
        await new Rest(process.env.ABLY_API_KEY).channels
          .get("studio")
          .publish("sync", data.rev);
      } catch {}
    }
    return res;
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error &&
          /^[A-ZÅÄÖ]/.test(e.message) &&
          e.message.length < 100
            ? e.message
            : "Ogiltig handling eller databasfel",
      },
      { status: 400 },
    );
  }
}
const mediaTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "audio/mpeg",
  "audio/wav",
  "video/mp4",
  "audio/mp4",
  "video/webm",
];
function zmedia(type: string) {
  if (!mediaTypes.includes(type)) throw Error("Okänt mediaformat");
  return type;
}
export async function GET(req: NextRequest) {
  const file = req.nextUrl.searchParams.get("asset");
  if (file) {
    if (!/^[a-f0-9-]{36}\.[a-z0-9]+$/.test(file))
      return new Response(null, { status: 404 });
    const type = file.endsWith(".m4a")
      ? "audio/mp4"
      : mediaTypes.find((x) => x.endsWith("/" + file.split(".")[1]));
    if (!type) return new Response(null, { status: 404 });
    try {
      const bytes = readFileSync("data/media/" + file),
        n = bytes.length;
      const headers = {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Accept-Ranges": "bytes",
      };
      const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
      if (range) {
        const start = range[1]
          ? Number(range[1])
          : Math.max(0, n - Number(range[2]));
        const end =
          range[1] && range[2] ? Math.min(n - 1, Number(range[2])) : n - 1;
        if (start > end)
          return new Response(null, {
            status: 416,
            headers: { "Content-Range": "bytes */" + n },
          });
        return new Response(bytes.subarray(start, end + 1), {
          status: 206,
          headers: {
            ...headers,
            "Content-Length": String(end - start + 1),
            "Content-Range": "bytes " + start + "-" + end + "/" + n,
          },
        });
      }
      return new Response(bytes, {
        headers: { ...headers, "Content-Length": String(n) },
      });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
  if (!process.env.ABLY_API_KEY) return NextResponse.json(null);
  const { Rest } = await import("ably");
  return NextResponse.json(
    await new Rest(process.env.ABLY_API_KEY).auth.createTokenRequest({
      capability: { studio: ["subscribe"] },
    }),
  );
}
