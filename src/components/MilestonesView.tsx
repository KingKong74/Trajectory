import { useState } from "react";
import { ListChecks, Check, Plus, Pencil, X } from "lucide-react";
import type { State, Milestone } from "../types";
import { uid } from "../types";
import { ICONS } from "./icons";
import { fmtDate, fracToDate } from "../lib/trajectory";
import MilestoneEditor from "./MilestoneEditor";

export default function MilestonesView({ state, setState }: {
  state: State; setState: (fn: (s: State) => State) => void;
}) {
  const [editId, setEditId] = useState<string | null>(null);

  const setProgress = (id: string, v: number) =>
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === id ? { ...m, progress: v } : m) }));

  const patch = (id: string, p: Partial<Milestone>) =>
    setState((s) => ({ ...s, milestones: s.milestones.map((m) => m.id === id ? { ...m, ...p } : m) }));

  const add = () => {
    const id = uid();
    const date = fracToDate(0.4, state.startDate, state.endDate);
    const m: Milestone = { id, title: "New milestone", icon: "spark", accent: "ember", date, progress: 0, meta: "", level: "minor" };
    setState((s) => ({ ...s, milestones: [...s.milestones, m] }));
    setEditId(id);
  };

  const remove = (id: string) => {
    setState((s) => ({ ...s, milestones: s.milestones.filter((m) => m.id !== id) }));
    setEditId(null);
  };

  const sorted = [...state.milestones].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  const editing = state.milestones.find((m) => m.id === editId) ?? null;

  return (
    <div className="panel">
      <div className="ph">
        <ListChecks /> Milestone arc — drag to update, tap to edit
        <span className="grow" />
        <button className="ghost" onClick={add}><Plus /> Add milestone</button>
      </div>
      <div className="ms">
        {sorted.length === 0 && <div className="empty">No milestones yet. Add the first marker on your arc.</div>}
        {sorted.map((m) => {
          const Ic = ICONS[m.icon];
          const col = m.accent === "ice" ? "var(--ice)" : "var(--ember)";
          const dim = m.accent === "ice" ? "var(--ice-dim)" : "var(--ember-dim)";
          return (
            <div className="mrow" key={m.id}>
              <div className="mico" style={{ background: dim }}><Ic style={{ color: col }} /></div>
              <div>
                <div className="mtit">
                  {m.title}
                  <span className={"lvl-badge " + m.level}>{m.level}</span>
                  <div className="meta">{m.meta || "—"} · {fmtDate(m.date)}</div>
                </div>
                <input type="range" min={0} max={100} value={m.progress}
                  style={{ accentColor: col }} onChange={(e) => setProgress(m.id, Number(e.target.value))} />
                <div className="bar"><i style={{ width: m.progress + "%", background: col }} /></div>
              </div>
              <div className="mright">
                <div className="mpct" style={{ color: m.progress >= 100 ? "var(--good)" : "var(--bone)" }}>
                  {m.progress >= 100 ? <Check size={18} style={{ verticalAlign: "middle" }} /> : m.progress + "%"}
                </div>
                <button className="iconbtn" aria-label="Edit milestone" onClick={() => setEditId(m.id)}><Pencil /></button>
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setEditId(null)}>
          <div className="editor-modal">
            <div className="editor-modal-top">
              <div className="eyebrow">edit milestone</div>
              <button className="icon-x" onClick={() => setEditId(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <MilestoneEditor m={editing} onChange={(p) => patch(editing.id, p)} onDelete={() => remove(editing.id)} />
          </div>
        </div>
      )}
    </div>
  );
}
