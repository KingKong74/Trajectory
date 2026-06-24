import { useCallback, useEffect, useRef, useState } from "react";
import { X, Plus, ZoomIn, ZoomOut, Maximize } from "lucide-react";
import type { State, Milestone } from "../types";
import { ICONS } from "./icons";
import {
  curvePathView, dateFrac, fmtDate, xInView, yForFull, viewFrac,
  adaptiveTicks, toDateInput, fromDateInput, type Pad, type View,
} from "../lib/trajectory";
import MilestoneEditor from "./MilestoneEditor";

const W = 1000, H = 460;
const PAD: Pad = { l: 54, r: 60, t: 60, b: 70 };
const INNER_W = W - PAD.l - PAD.r;
const DAY = 24 * 3600 * 1000;
const MINOR_REVEAL = 300 * DAY; // minors fade in once the window is ~10 months or tighter

export default function TrajectoryMap({ state, setState, onClose }: {
  state: State; setState: (fn: (s: State) => State) => void; onClose: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [selId, setSelId] = useState<string | null>(state.milestones[0]?.id ?? null);

  const S = +new Date(state.startDate);
  const E = +new Date(state.endDate);
  const [view, setView] = useState<View>(() => ({ vs: S, ve: E }));

  // imperative gesture state — kept fresh across pointer events without waiting for re-render
  const gz = useRef({
    S, E, view, mode: null as null | "pan" | "drag" | "pinch", dragId: null as string | null,
    lastX: 0, pointers: new Map<number, number>(),
    pinchDist: 0, pinchVs: 0, pinchVe: 0, pinchMid: 0,
  });
  gz.current.S = S;
  gz.current.E = E;
  if (gz.current.mode === null) gz.current.view = view; // sync only when idle

  const setViewClamped = useCallback((vs: number, ve: number) => {
    const { S, E } = gz.current;
    const full = Math.max(E - S, DAY);
    const minSpan = Math.max(7 * DAY, full / 240);
    let span = Math.min(Math.max(ve - vs, minSpan), full);
    if (vs + span > E) vs = E - span;
    if (vs < S) vs = S;
    const nv = { vs, ve: vs + span };
    gz.current.view = nv;
    setView(nv);
  }, []);

  // keep the window valid if the horizon (endDate) moves
  useEffect(() => { setViewClamped(gz.current.view.vs, gz.current.view.ve); }, [S, E, setViewClamped]);

  const clientToDate = useCallback((clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return gz.current.view.vs;
    const rect = svg.getBoundingClientRect();
    const xVB = (clientX - rect.left) * (W / rect.width);
    const frac = (xVB - PAD.l) / INNER_W;
    const { vs, ve } = gz.current.view;
    return vs + frac * (ve - vs);
  }, []);

  const zoomAround = useCallback((anchorMs: number, factor: number) => {
    const { vs, ve } = gz.current.view;
    const span = ve - vs;
    const f = span > 0 ? (anchorMs - vs) / span : 0.5;
    const newSpan = span * factor;
    const nvs = anchorMs - f * newSpan;
    setViewClamped(nvs, nvs + newSpan);
  }, [setViewClamped]);

  const fit = useCallback(() => setViewClamped(gz.current.S, gz.current.E), [setViewClamped]);

  // wheel / trackpad-pinch zoom — native non-passive so we can preventDefault
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(e.deltaY * 0.0012);
      zoomAround(clientToDate(e.clientX), factor);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAround, clientToDate]);

  // pointer drag — node reschedule, background pan, two-finger pinch
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const g = gz.current;
      if (g.pointers.has(e.pointerId)) g.pointers.set(e.pointerId, e.clientX);

      if (g.mode === "drag" && g.dragId) {
        const ms = Math.min(g.E, Math.max(g.S, clientToDate(e.clientX)));
        const date = new Date(ms).toISOString();
        setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === g.dragId ? { ...m, date } : m) }));
        return;
      }
      if (g.mode === "pinch" && g.pointers.size >= 2) {
        const xs = [...g.pointers.values()];
        const dist = Math.max(1, Math.abs(xs[0] - xs[1]));
        const scale = g.pinchDist / dist;
        const span = g.pinchVe - g.pinchVs;
        const newSpan = span * scale;
        const fMid = span > 0 ? (g.pinchMid - g.pinchVs) / span : 0.5;
        const nvs = g.pinchMid - fMid * newSpan;
        setViewClamped(nvs, nvs + newSpan);
        return;
      }
      if (g.mode === "pan") {
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const dxVB = (e.clientX - g.lastX) * (W / rect.width);
        const { vs, ve } = g.view;
        const dDate = (dxVB / INNER_W) * (ve - vs);
        g.lastX = e.clientX;
        setViewClamped(vs - dDate, ve - dDate);
      }
    };
    const up = (e: PointerEvent) => {
      const g = gz.current;
      g.pointers.delete(e.pointerId);
      if (g.pointers.size < 2 && g.mode === "pinch") g.mode = null;
      if (g.mode === "drag" || g.mode === "pan") g.mode = null;
      if (g.pointers.size === 0) g.dragId = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", esc);
    };
  }, [clientToDate, setViewClamped, setState, onClose]);

  const onBackgroundDown = (e: React.PointerEvent) => {
    const g = gz.current;
    g.pointers.set(e.pointerId, e.clientX);
    if (g.pointers.size === 2) {
      const xs = [...g.pointers.values()];
      g.mode = "pinch";
      g.pinchDist = Math.max(1, Math.abs(xs[0] - xs[1]));
      g.pinchVs = g.view.vs; g.pinchVe = g.view.ve;
      g.pinchMid = clientToDate((xs[0] + xs[1]) / 2);
    } else if (g.mode !== "drag") {
      g.mode = "pan";
      g.lastX = e.clientX;
    }
  };

  const onNodeDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation();
    const g = gz.current;
    g.pointers.set(e.pointerId, e.clientX);
    g.mode = "drag";
    g.dragId = id;
    setSelId(id);
  };

  const patch = (id: string, p: Partial<Milestone>) =>
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === id ? { ...m, ...p } : m) }));

  const addMilestone = () => {
    const id = Math.random().toString(36).slice(2, 9);
    const mid = (view.vs + view.ve) / 2;
    const date = new Date(Math.min(E, Math.max(S, mid))).toISOString();
    const m: Milestone = { id, title: "New milestone", icon: "spark", accent: "ember", date, progress: 0, meta: "", level: "minor" };
    setState((s) => ({ ...s, milestones: [...s.milestones, m] }));
    setSelId(id);
  };

  const removeMilestone = (id: string) => {
    setState((s) => ({ ...s, milestones: s.milestones.filter((m) => m.id !== id) }));
    setSelId(null);
  };

  const sel = state.milestones.find((m) => m.id === selId) ?? null;
  const path = curvePathView(view, state.startDate, state.endDate, W, H, PAD);
  const ticks = adaptiveTicks(view);
  const todayMs = Date.now();
  const showMinor = (view.ve - view.vs) <= MINOR_REVEAL;
  const zoomX = (E - S) / Math.max(1, view.ve - view.vs);

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="map-shell">
        <div className="map-top">
          <div className="l">
            <div>
              <div className="eyebrow">trajectory map · scroll / pinch to zoom · drag to pan</div>
              <div className="title" style={{ fontSize: 20, marginTop: 4 }}>TIME<b>LINE</b></div>
            </div>
            <div className="horizon">
              horizon
              <input type="date" value={toDateInput(state.endDate)}
                onChange={(e) => setState((s) => ({ ...s, endDate: fromDateInput(e.target.value) }))} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="ghost" onClick={addMilestone}><Plus /> Add milestone</button>
            <button className="icon-x" onClick={onClose} aria-label="Close"><X size={16} /></button>
          </div>
        </div>

        <div className="map-body">
          <div className="map-canvas">
            <svg ref={svgRef} className="map-svg" viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="xMidYMid meet" onPointerDown={onBackgroundDown}>
              <defs>
                <linearGradient id="mgrad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#E8A33D" /><stop offset="100%" stopColor="#74C0D6" />
                </linearGradient>
              </defs>

              {/* axis */}
              <line className="axis" x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} />
              {ticks.map((t) => {
                const x = PAD.l + viewFrac(t.ms, view) * INNER_W;
                return (
                  <g key={t.ms}>
                    <line className={t.major ? "tick-major" : "axis"} x1={x} y1={H - PAD.b} x2={x} y2={H - PAD.b + (t.major ? 9 : 5)} />
                    <text className={"tick-lab" + (t.major ? " major" : "")} x={x} y={H - PAD.b + 24} textAnchor="middle">{t.label}</text>
                  </g>
                );
              })}

              {/* today marker (only when in view) */}
              {todayMs >= view.vs && todayMs <= view.ve && (() => {
                const x = PAD.l + viewFrac(todayMs, view) * INNER_W;
                return (
                  <g>
                    <line className="today" x1={x} y1={PAD.t - 14} x2={x} y2={H - PAD.b} />
                    <text className="ndate" x={x} y={PAD.t - 20} textAnchor="middle" fill="#74C0D6">today</text>
                  </g>
                );
              })()}

              {/* curve */}
              <path className="arc-line" stroke="url(#mgrad)" d={path} />
              <path className="arc-travel" d={path} />

              {/* nodes */}
              {state.milestones.map((m) => {
                const f = viewFrac(+new Date(m.date), view);
                if (f < -0.06 || f > 1.06) return null;            // off-window — skip
                if (m.level === "minor" && !showMinor) return null; // level-of-detail
                const x = xInView(+new Date(m.date), view, W, PAD);
                const y = yForFull(dateFrac(m.date, state.startDate, state.endDate), H, PAD);
                const col = m.accent === "ice" ? "#74C0D6" : "#E8A33D";
                const isSel = selId === m.id;
                const minor = m.level === "minor";
                const r = (minor ? 4.5 : 6) + (isSel ? 3 : 0);
                const short = m.title.split(" —")[0].split(" (")[0];
                const anchor = f > 0.88 ? "end" : f < 0.08 ? "start" : "middle";
                return (
                  <g key={m.id} className={"node-hit" + (gz.current.dragId === m.id ? " drag" : "") + (minor ? " minor" : "")}
                    onPointerDown={(e) => onNodeDown(e, m.id)}>
                    <line className="guide" x1={x} y1={y} x2={x} y2={H - PAD.b} />
                    <circle cx={x} cy={y} r={r} fill="var(--ink)" stroke={col} strokeWidth={isSel ? 3 : minor ? 1.6 : 2}
                      strokeDasharray={minor ? "2.4 2.4" : undefined} />
                    {m.progress >= 100 && <circle cx={x} cy={y} r={minor ? 2.2 : 3} fill={col} />}
                    <text className={"nlab" + (minor ? " minor" : "")} x={x} y={y - 16} textAnchor={anchor}>{short}</text>
                    <text className="ndate" x={x} y={y - 30} textAnchor={anchor}>{fmtDate(m.date)}</text>
                  </g>
                );
              })}
            </svg>

            {/* zoom controls */}
            <div className="zoom-controls">
              <span className="zoom-x">{zoomX < 1.05 ? "fit" : zoomX.toFixed(1) + "×"}</span>
              <button className="zoom-btn" aria-label="Zoom in" onClick={() => zoomAround((view.vs + view.ve) / 2, 0.6)}><ZoomIn size={15} /></button>
              <button className="zoom-btn" aria-label="Zoom out" onClick={() => zoomAround((view.vs + view.ve) / 2, 1.66)}><ZoomOut size={15} /></button>
              <button className="zoom-btn" aria-label="Fit to span" onClick={fit}><Maximize size={15} /></button>
            </div>
          </div>

          {/* detail */}
          <aside className="detail">
            {sel ? (
              <MilestoneEditor m={sel} onChange={(p) => patch(sel.id, p)} onDelete={() => removeMilestone(sel.id)} />
            ) : (
              <div className="detail-empty">
                Pick a node on the timeline to edit it, or drag any node left/right to reschedule.
                Scroll or pinch to zoom — granular objectives reveal as you zoom in. Add a new one with the button up top.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
