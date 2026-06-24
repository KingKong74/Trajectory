import { useEffect, useRef, useState } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import type { State, Milestone, Accent } from "../types";
import { ICONS, ICON_KEYS } from "./icons";
import {
  curvePath, dateFrac, fracToDate, nodeXY, monthTicks, fmtDate,
  toDateInput, fromDateInput, clamp01, type Pad,
} from "../lib/trajectory";

const W = 1000, H = 460;
const PAD: Pad = { l: 54, r: 60, t: 60, b: 70 };

export default function TrajectoryMap({ state, setState, onClose }: {
  state: State; setState: (fn: (s: State) => State) => void; onClose: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [selId, setSelId] = useState<string | null>(state.milestones[0]?.id ?? null);

  const sel = state.milestones.find((m) => m.id === selId) ?? null;
  const path = curvePath(W, H, PAD);
  const ticks = monthTicks(state.startDate, state.endDate);
  const todayF = dateFrac(new Date().toISOString(), state.startDate, state.endDate);

  const pointerToFrac = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const xVB = (clientX - rect.left) * (W / rect.width);
    return clamp01((xVB - PAD.l) / (W - PAD.l - PAD.r));
  };

  const onMove = (e: React.PointerEvent) => {
    if (!dragId) return;
    const f = pointerToFrac(e.clientX);
    const date = fracToDate(f, state.startDate, state.endDate);
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === dragId ? { ...m, date } : m) }));
  };

  useEffect(() => {
    const up = () => setDragId(null);
    window.addEventListener("pointerup", up);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("keydown", esc); };
  }, [onClose]);

  const patch = (id: string, p: Partial<Milestone>) =>
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === id ? { ...m, ...p } : m) }));

  const addMilestone = () => {
    const id = Math.random().toString(36).slice(2, 9);
    const date = fracToDate(0.5, state.startDate, state.endDate);
    const m: Milestone = { id, title: "New milestone", icon: "spark", accent: "ember", date, progress: 0, meta: "" };
    setState((s) => ({ ...s, milestones: [...s.milestones, m] }));
    setSelId(id);
  };

  const removeMilestone = (id: string) => {
    setState((s) => ({ ...s, milestones: s.milestones.filter((m) => m.id !== id) }));
    setSelId(null);
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="map-shell">
        <div className="map-top">
          <div className="l">
            <div>
              <div className="eyebrow">trajectory map</div>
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
              preserveAspectRatio="xMidYMid meet" onPointerMove={onMove}>
              <defs>
                <linearGradient id="mgrad" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stopColor="#E8A33D" /><stop offset="100%" stopColor="#74C0D6" />
                </linearGradient>
              </defs>

              {/* axis */}
              <line className="axis" x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r} y2={H - PAD.b} />
              {ticks.map((t, i) => {
                const x = PAD.l + t.f * (W - PAD.l - PAD.r);
                return (
                  <g key={i}>
                    <line className={t.major ? "tick-major" : "axis"} x1={x} y1={H - PAD.b} x2={x} y2={H - PAD.b + (t.major ? 9 : 5)} />
                    <text className={"tick-lab" + (t.major ? " major" : "")} x={x} y={H - PAD.b + 24} textAnchor="middle">{t.label}</text>
                  </g>
                );
              })}

              {/* today marker */}
              <line className="today" x1={PAD.l + todayF * (W - PAD.l - PAD.r)} y1={PAD.t - 14}
                x2={PAD.l + todayF * (W - PAD.l - PAD.r)} y2={H - PAD.b} />
              <text className="ndate" x={PAD.l + todayF * (W - PAD.l - PAD.r)} y={PAD.t - 20} textAnchor="middle" fill="#74C0D6">today</text>

              {/* curve */}
              <path className="arc-line animate" stroke="url(#mgrad)" d={path} />
              <path className="arc-travel" d={path} />

              {/* nodes */}
              {state.milestones.map((m) => {
                const f = dateFrac(m.date, state.startDate, state.endDate);
                const { x, y } = nodeXY(f, W, H, PAD);
                const col = m.accent === "ice" ? "#74C0D6" : "#E8A33D";
                const isSel = selId === m.id;
                const short = m.title.split(" —")[0].split(" (")[0];
                return (
                  <g key={m.id} className={"node-hit" + (dragId === m.id ? " drag" : "")}
                    onPointerDown={() => { setSelId(m.id); setDragId(m.id); }}>
                    <line className="guide" x1={x} y1={y} x2={x} y2={H - PAD.b} />
                    <circle cx={x} cy={y} r={isSel ? 9 : 6} fill="var(--ink)" stroke={col} strokeWidth={isSel ? 3 : 2} />
                    {m.progress >= 100 && <circle cx={x} cy={y} r={3} fill={col} />}
                    <text className="nlab" x={x} y={y - 16} textAnchor={f > 0.88 ? "end" : f < 0.08 ? "start" : "middle"}>{short}</text>
                    <text className="ndate" x={x} y={y - 30} textAnchor={f > 0.88 ? "end" : f < 0.08 ? "start" : "middle"}>{fmtDate(m.date)}</text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* detail */}
          <aside className="detail">
            {sel ? (
              <>
                <div className="field">
                  <label>Milestone</label>
                  <input type="text" value={sel.title} onChange={(e) => patch(sel.id, { title: e.target.value })} />
                </div>
                <div className="field">
                  <label>Note</label>
                  <input type="text" value={sel.meta} placeholder="why it matters" onChange={(e) => patch(sel.id, { meta: e.target.value })} />
                </div>
                <div className="field">
                  <label>Target date</label>
                  <input type="date" value={toDateInput(sel.date)} onChange={(e) => patch(sel.id, { date: fromDateInput(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Progress — {sel.progress}%</label>
                  <input type="range" min={0} max={100} value={sel.progress}
                    style={{ accentColor: sel.accent === "ice" ? "var(--ice)" : "var(--ember)" }}
                    onChange={(e) => patch(sel.id, { progress: Number(e.target.value) })} />
                </div>
                <div className="field">
                  <label>Icon</label>
                  <select value={sel.icon} onChange={(e) => patch(sel.id, { icon: e.target.value as Milestone["icon"] })}>
                    {ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Accent</label>
                  <div className="accent-toggle">
                    {(["ember", "ice"] as Accent[]).map((a) => (
                      <button key={a} className={"accent-btn " + a + (sel.accent === a ? " on" : "")}
                        onClick={() => patch(sel.id, { accent: a })}>{a}</button>
                    ))}
                  </div>
                </div>
                <button className="del-btn" onClick={() => removeMilestone(sel.id)}><Trash2 /> Remove milestone</button>
              </>
            ) : (
              <div className="detail-empty">
                Pick a node on the timeline to edit it, or drag any node left/right to reschedule.
                Add a new one with the button up top.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
