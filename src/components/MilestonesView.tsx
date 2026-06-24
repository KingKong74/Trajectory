import { ListChecks, Check } from "lucide-react";
import type { State } from "../types";
import { ICONS } from "./icons";
import { fmtDate } from "../lib/trajectory";

export default function MilestonesView({ state, setState }: {
  state: State; setState: (fn: (s: State) => State) => void;
}) {
  const setProgress = (id: string, v: number) =>
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === id ? { ...m, progress: v } : m) }));

  const sorted = [...state.milestones].sort((a, b) => +new Date(a.date) - +new Date(b.date));

  return (
    <div className="panel">
      <div className="ph"><ListChecks /> Milestone arc — drag to update progress</div>
      <div className="ms">
        {sorted.map((m) => {
          const Ic = ICONS[m.icon];
          const col = m.accent === "ice" ? "var(--ice)" : "var(--ember)";
          const dim = m.accent === "ice" ? "var(--ice-dim)" : "var(--ember-dim)";
          return (
            <div className="mrow" key={m.id}>
              <div className="mico" style={{ background: dim }}><Ic style={{ color: col }} /></div>
              <div>
                <div className="mtit">{m.title}<div className="meta">{m.meta || "—"} · {fmtDate(m.date)}</div></div>
                <input type="range" min={0} max={100} value={m.progress}
                  style={{ accentColor: col }} onChange={(e) => setProgress(m.id, Number(e.target.value))} />
                <div className="bar"><i style={{ width: m.progress + "%", background: col }} /></div>
              </div>
              <div className="mpct" style={{ color: m.progress >= 100 ? "var(--good)" : "var(--bone)" }}>
                {m.progress >= 100 ? <Check size={18} style={{ verticalAlign: "middle" }} /> : m.progress + "%"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
