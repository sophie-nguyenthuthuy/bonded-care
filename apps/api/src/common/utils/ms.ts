/**
 * Tiny "5m" / "30d" / "12h" parser. Avoids pulling in the `ms` package just for this.
 * Supports: ms, s, m, h, d, w.
 */
export default function ms(input: string): number {
  const m = /^(\d+)\s*(ms|s|m|h|d|w)?$/i.exec(input.trim());
  if (!m) throw new Error(`Invalid duration: ${input}`);
  const value = Number(m[1]);
  const unit = (m[2] ?? 'ms').toLowerCase();
  const factor = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 }[
    unit as 'ms' | 's' | 'm' | 'h' | 'd' | 'w'
  ];
  if (!factor) throw new Error(`Invalid duration unit: ${unit}`);
  return value * factor;
}
