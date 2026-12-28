export function coordinates(text: string) {
  const [lat, lon, ...rest] = text.split(",").map(Number);
  return !rest.length && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
    ? [lat, lon]
    : null;
}
export function km(a: string, b: string) {
  const [x, y] = coordinates(a)!,
    [u, v] = coordinates(b)!,
    r = Math.PI / 180;
  return Math.round(
    12742 *
      Math.asin(
        Math.min(
          1,
          Math.sqrt(
            Math.sin(((u - x) * r) / 2) ** 2 +
              Math.cos(x * r) *
                Math.cos(u * r) *
                Math.sin(((v - y) * r) / 2) ** 2,
          ),
        ),
      ),
  );
}
