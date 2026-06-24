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

/* ── zoomable timeline: a [vs,ve] view window inside the full [start,end] span ──
   X comes from the milestone's position within the visible window; Y (the ascent)
   always reflects its position along the *whole* journey, so the arc stays true. */

const DAY_MS = 24 * 3600 * 1000;

export interface View { vs: number; ve: number } // visible window, epoch ms

/** position of a date within the view window, 0..1 (can fall outside) */
export function viewFrac(dateMs: number, v: View): number {
  if (v.ve <= v.vs) return 0;
  return (dateMs - v.vs) / (v.ve - v.vs);
}

/** x for a date inside the window */
export function xInView(dateMs: number, v: View, W: number, pad: Pad): number {
  return pad.l + viewFrac(dateMs, v) * (W - pad.l - pad.r);
}

/** y for a date using its fraction along the full span (true ascent height) */
export function yForFull(fullFrac: number, H: number, pad: Pad): number {
  const yBottom = H - pad.b, yTop = pad.t;
  return yBottom - ascent(fullFrac) * (yBottom - yTop);
}

/** the arc clipped to the current window: sample across the visible x, height from full span */
export function curvePathView(v: View, startISO: string, endISO: string, W: number, H: number, pad: Pad, samples = 96): string {
  const s = +new Date(startISO), e = +new Date(endISO);
  const innerW = W - pad.l - pad.r;
  let d = "";
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const dateMs = v.vs + t * (v.ve - v.vs);
    const fullFrac = e <= s ? 0 : clamp01((dateMs - s) / (e - s));
    const x = pad.l + t * innerW;
    const y = yForFull(fullFrac, H, pad);
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1) + " ";
  }
  return d.trim();
}

export interface VTick { ms: number; label: string; major: boolean }

/** axis ticks whose granularity adapts to the visible duration (day → week → month → quarter) */
export function adaptiveTicks(v: View): VTick[] {
  const spanDays = (v.ve - v.vs) / DAY_MS;
  const out: VTick[] = [];
  const within = (ms: number) => ms >= v.vs && ms <= v.ve;

  if (spanDays <= 35) {
    const d = new Date(v.vs); d.setHours(0, 0, 0, 0);
    while (+d <= v.ve) {
      if (within(+d)) {
        const major = d.getDate() === 1 || d.getDay() === 1; // 1st of month or Monday
        const label = d.getDate() === 1
          ? d.toLocaleDateString("en-AU", { month: "short" })
          : d.toLocaleDateString("en-AU", { day: "2-digit" });
        out.push({ ms: +d, label, major });
      }
      d.setDate(d.getDate() + 1);
    }
  } else if (spanDays <= 130) {
    const d = new Date(v.vs); d.setHours(0, 0, 0, 0);
    while (d.getDay() !== 1) d.setDate(d.getDate() + 1); // snap to Monday
    while (+d <= v.ve) {
      if (within(+d)) {
        const major = d.getDate() <= 7; // first Monday of the month
        out.push({ ms: +d, label: d.toLocaleDateString("en-AU", { day: "2-digit", month: "short" }), major });
      }
      d.setDate(d.getDate() + 7);
    }
  } else if (spanDays <= 620) {
    const sv = new Date(v.vs);
    const d = new Date(sv.getFullYear(), sv.getMonth(), 1);
    while (+d <= v.ve) {
      if (within(+d)) {
        const major = d.getMonth() === 0;
        const label = major
          ? d.toLocaleDateString("en-AU", { month: "short" }) + " '" + String(d.getFullYear()).slice(2)
          : d.toLocaleDateString("en-AU", { month: "short" });
        out.push({ ms: +d, label, major });
      }
      d.setMonth(d.getMonth() + 1);
    }
  } else {
    const sv = new Date(v.vs);
    const d = new Date(sv.getFullYear(), Math.floor(sv.getMonth() / 3) * 3, 1);
    while (+d <= v.ve) {
      if (within(+d)) {
        out.push({
          ms: +d,
          label: d.toLocaleDateString("en-AU", { month: "short" }) + " '" + String(d.getFullYear()).slice(2),
          major: d.getMonth() === 0,
        });
      }
      d.setMonth(d.getMonth() + 3);
    }
  }
  return out;
}

export function toDateInput(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

export function fromDateInput(value: string): string {
  return new Date(value + "T00:00:00").toISOString();
}
