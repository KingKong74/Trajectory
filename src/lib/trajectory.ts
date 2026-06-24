export interface Pad { l: number; r: number; t: number; b: number; }

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** position of a date along the [start,end] span, 0..1 */
export function dateFrac(dateISO: string, startISO: string, endISO: string): number {
  const d = +new Date(dateISO), s = +new Date(startISO), e = +new Date(endISO);
  if (e <= s) return 0;
  return clamp01((d - s) / (e - s));
}

export function fracToDate(f: number, startISO: string, endISO: string): string {
  const s = +new Date(startISO), e = +new Date(endISO);
  return new Date(s + clamp01(f) * (e - s)).toISOString();
}

/** ascent shape: flat through the grind, steep at the leap (0 = bottom, 1 = top) */
export function ascent(f: number): number {
  return Math.pow(clamp01(f), 2.15);
}

export function nodeXY(f: number, W: number, H: number, pad: Pad): { x: number; y: number } {
  const x = pad.l + clamp01(f) * (W - pad.l - pad.r);
  const yBottom = H - pad.b;
  const yTop = pad.t;
  const y = yBottom - ascent(f) * (yBottom - yTop);
  return { x, y };
}

export function curvePath(W: number, H: number, pad: Pad, samples = 72): string {
  let d = "";
  for (let i = 0; i <= samples; i++) {
    const { x, y } = nodeXY(i / samples, W, H, pad);
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1) + " ";
  }
  return d.trim();
}

export interface Tick { f: number; label: string; major: boolean; }

/** first-of-month ticks across the span; year shown on January / first tick */
export function monthTicks(startISO: string, endISO: string): Tick[] {
  const start = new Date(startISO), end = new Date(endISO);
  const ticks: Tick[] = [];
  const d = new Date(start.getFullYear(), start.getMonth(), 1);
  if (d < start) d.setMonth(d.getMonth() + 1);
  let first = true;
  while (d <= end) {
    const f = dateFrac(d.toISOString(), startISO, endISO);
    const major = d.getMonth() === 0 || first;
    const label = major
      ? d.toLocaleDateString("en-AU", { month: "short" }) + " '" + String(d.getFullYear()).slice(2)
      : d.toLocaleDateString("en-AU", { month: "short" });
    ticks.push({ f, label, major });
    d.setMonth(d.getMonth() + 1);
    first = false;
  }
  return ticks;
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-AU", { day: "2-digit", month: "short", year: "2-digit" });
}

export function toDateInput(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

export function fromDateInput(value: string): string {
  return new Date(value + "T00:00:00").toISOString();
}
