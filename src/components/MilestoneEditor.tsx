import { Trash2 } from "lucide-react";
import type { Milestone, Accent, Level } from "../types";
import { LEVELS, LEVEL_LABEL } from "../types";
import { ICON_KEYS } from "./icons";
import { toDateInput, fromDateInput } from "../lib/trajectory";

/** the single source of truth for editing a milestone — reused by the timeline map and the Milestones tab */
export default function MilestoneEditor({ m, onChange, onDelete }: {
  m: Milestone;
  onChange: (patch: Partial<Milestone>) => void;
  onDelete: () => void;
}) {
  const accentVar = m.accent === "ice" ? "var(--ice)" : "var(--ember)";
  return (
    <div className="ms-editor">
      <div className="field">
        <label>Milestone</label>
        <input type="text" value={m.title} onChange={(e) => onChange({ title: e.target.value })} />
      </div>
      <div className="field">
        <label>Note</label>
        <input type="text" value={m.meta} placeholder="why it matters" onChange={(e) => onChange({ meta: e.target.value })} />
      </div>
      <div className="field">
        <label>Target date</label>
        <input type="date" value={toDateInput(m.date)} onChange={(e) => onChange({ date: fromDateInput(e.target.value) })} />
      </div>
      <div className="field">
        <label>Progress — {m.progress}%</label>
        <input type="range" min={0} max={100} value={m.progress}
          style={{ accentColor: accentVar }}
          onChange={(e) => onChange({ progress: Number(e.target.value) })} />
      </div>
      <div className="field">
        <label>Scale</label>
        <div className="seg-toggle">
          {LEVELS.map((lv: Level) => (
            <button key={lv} className={"seg-btn" + (m.level === lv ? " on" : "")}
              onClick={() => onChange({ level: lv })}>{LEVEL_LABEL[lv]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Icon</label>
        <select value={m.icon} onChange={(e) => onChange({ icon: e.target.value as Milestone["icon"] })}>
          {ICON_KEYS.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
      </div>
      <div className="field">
        <label>Accent</label>
        <div className="accent-toggle">
          {(["ember", "ice"] as Accent[]).map((a) => (
            <button key={a} className={"accent-btn " + a + (m.accent === a ? " on" : "")}
              onClick={() => onChange({ accent: a })}>{a}</button>
          ))}
        </div>
      </div>
      <button className="del-btn" onClick={onDelete}><Trash2 /> Remove milestone</button>
    </div>
  );
}
