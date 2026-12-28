const files: Record<string, string> = {
  Buzzer: "buzz",
  Rätt: "correct",
  Fel: "wrong",
  Hjul: "wheel",
  Kort: "card",
  Seger: "win",
  Varning: "warning",
  "Tiden ute": "timeout",
  Jackpott: "jackpot",
  Trumvirvel: "drum",
  Domarklubba: "gavel",
  Syrsor: "crickets",
  Applåder: "applause",
  Jubel: "cheer",
  Burop: "boo",
  Skratt: "laugh",
  "Ensam applåd": "solo",
  Trombon: "brass",
  Nedräkning: "clock",
  Reklam: "break",
};
export const sounds = Object.keys(files);
const cache = new Map<string, Promise<AudioBuffer>>();
function loadEffect(ctx: AudioContext, name: string) {
  const cached = cache.get(name);
  if (cached) return cached;
  const pending = fetch("/sounds/" + files[name] + ".wav")
    .then((r) => {
      if (!r.ok) throw Error(name);
      return r.arrayBuffer();
    })
    .then((b) => ctx.decodeAudioData(b))
    .catch((error) => {
      cache.delete(name);
      throw error;
    });
  cache.set(name, pending);
  return pending;
}
export function prepareEffects(ctx: AudioContext) {
  for (const name of sounds) void loadEffect(ctx, name).catch(() => {});
}
export async function effect(ctx: AudioContext, name: string, volume: number) {
  if (!files[name] || !volume) return;
  try {
    const buffer = await loadEffect(ctx, name);
    if (ctx.state === "closed") return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start();
  } catch {
    console.warn("Kunde inte spela", name);
  }
}
