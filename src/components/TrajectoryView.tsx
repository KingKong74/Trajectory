import { Activity, Target, Maximize2 } from "lucide-react";
import type { State } from "../types";
import { ICONS } from "./icons";
import { curvePath, dateFrac, nodeXY, type Pad } from "../lib/trajectory";

const W = 800, H = 280;
const PAD: Pad = { l: 44, r: 120, t: 40, b: 48 };

const NEXT = [
  "Start the Latvian citizenship paperwork — it's the slowest item",
  "Film one 'Learned today' clip from this week's CA study",
  "Lock Moniqr v1 commercial scope + a landing page",
];

export default function TrajectoryView({ state, onExpand }: { state: State; onExpand: () => void }) {
  const path = curvePath(W, H, PAD);

  return (
    <>
      <div className="panel arc-card" onClick={onExpand} role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onExpand()}>
        <div className="ph">
          <Activity /> The arc — long through the grind, steep at the leap
          <span className="grow" />
          <span className="expand-hint"><Maximize2 /> Expand to edit</span>
        </div>
        <svg className="arc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trajectory arc">
          <defs>
            <linearGradient id="grad" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0%" stopColor="#E8A33D" />
              <stop offset="100%" stopColor="#74C0D6" />
            </linearGradient>
          </defs>
          <line x1={PAD.l} y1={H - PAD.b} x2={W - PAD.r + 60} y2={H - PAD.b} stroke="var(--line)" />
          <path className="arc-line animate" d={path} />
          <path className="arc-travel" d={path} />
          {state.milestones.filter((m) => m.level === "major").map((m) => {
            const f = dateFrac(m.date, state.startDate, state.endDate);
            const { x, y } = nodeXY(f, W, H, PAD);
            const col = m.accent === "ice" ? "#74C0D6" : "#E8A33D";
            const Ic = ICONS[m.icon];
            const label = m.title.split(" —")[0].split(" (")[0];
            return (
              <g className="node" key={m.id}>
                <circle className="ring" cx={x} cy={y} r={5.5} fill="var(--ink)" stroke={col} strokeWidth={2} />
                {m.progress >= 100 && <circle cx={x} cy={y} r={2.4} fill={col} />}
                <foreignObject x={x - 9} y={y - 34} width={18} height={18} style={{ overflow: "visible" }}>
                  <Ic size={14} color={col} />
                </foreignObject>
                <text x={x} y={y + 22} textAnchor={f > 0.9 ? "end" : "middle"}>{label}</text>
              </g>
            );
          })}
          <circle className="now-dot" cx={PAD.l} cy={H - PAD.b} r={5} fill="#E8A33D" />
          <text x={PAD.l} y={H - PAD.b + 20} textAnchor="start" fill="#E8A33D" fontSize={10}>now</text>
        </svg>
      </div>

      <div className="panel">
        <div className="ph"><Target /> Next 3 moves</div>
        <div className="next">
          {NEXT.map((n, i) => (
            <div className="row" key={i}><span className="idx">0{i + 1}</span>{n}</div>
          ))}
        </div>
      </div>
    </>
  );
}
