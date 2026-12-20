// '15m' -> 900, '1h' -> 3600, '7d' -> 604800, '900' -> 900
export function durationToSeconds(value) {
  const match = /^(\d+)\s*(s|m|h|d)?$/.exec(String(value).trim());
  if (!match) throw new Error(`Invalid duration: ${value}`);
  const factor = { s: 1, m: 60, h: 3600, d: 86400 }[match[2] ?? 's'];
  return Number(match[1]) * factor;
}
