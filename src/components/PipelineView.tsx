import { useState } from "react";
import { Layers, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { State, ColKey } from "../types";
import { COLS, COL_LABEL, FORMATS, uid } from "../types";

export default function PipelineView({ state, setState }: {
  state: State; setState: (fn: (s: State) => State) => void;
}) {
  const [title, setTitle] = useState("");
  const [fmt, setFmt] = useState(FORMATS[0]);

  const add = () => {
    if (!title.trim()) return;
    const accent = fmt === "Learned today" || fmt === "Money journey" ? "ice" : "ember";
    setState((s) => ({ ...s, pipeline: { ...s.pipeline, idea: [{ id: uid(), title: title.trim(), fmt, accent }, ...s.pipeline.idea] } }));
    setTitle("");
  };

  const move = (col: ColKey, id: string, dir: number) => setState((s) => {
    const i = COLS.indexOf(col), j = i + dir;
    if (j < 0 || j > 3) return s;
    const card = s.pipeline[col].find((c) => c.id === id);
    if (!card) return s;
    return { ...s, pipeline: { ...s.pipeline, [col]: s.pipeline[col].filter((c) => c.id !== id), [COLS[j]]: [card, ...s.pipeline[COLS[j]]] } };
  });

  const del = (col: ColKey, id: string) =>
    setState((s) => ({ ...s, pipeline: { ...s.pipeline, [col]: s.pipeline[col].filter((c) => c.id !== id) } }));

  return (
    <div className="panel">
      <div className="ph"><Layers /> Content pipeline — idea to posted</div>
      <div className="addrow">
        <input type="text" placeholder="New idea — what's the clip?" value={title}
          onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <select value={fmt} onChange={(e) => setFmt(e.target.value)}>
          {FORMATS.map((f) => <option key={f}>{f}</option>)}
        </select>
        <button className="btn" onClick={add}><Plus /> Add</button>
      </div>
      <div className="kb">
        {COLS.map((col) => (
          <div className="col" key={col}>
            <h4>{COL_LABEL[col]} <span className="ct">{state.pipeline[col].length}</span></h4>
            {state.pipeline[col].length === 0 && <div className="empty" style={{ fontSize: 10, padding: "8px 0" }}>—</div>}
            {state.pipeline[col].map((c) => (
              <div className={"card" + (c.accent === "ice" ? " ice" : "")} key={c.id}>
                <div className="ct">{c.title}</div>
                <div className="fmt">{c.fmt}</div>
                <div className="ops">
                  <button className="iconbtn" disabled={col === "idea"} onClick={() => move(col, c.id, -1)}><ChevronLeft /></button>
                  <button className="iconbtn" disabled={col === "posted"} onClick={() => move(col, c.id, 1)}><ChevronRight /></button>
                  <button className="iconbtn" style={{ marginLeft: "auto" }} onClick={() => del(col, c.id)}><X /></button>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
