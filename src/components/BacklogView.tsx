import { useState } from "react";
import { Lightbulb, Plus, Trash2 } from "lucide-react";
import type { State } from "../types";
import { TAGS, uid } from "../types";

const ICE_TAGS = ["tech", "stats"];

export default function BacklogView({ state, setState }: {
  state: State; setState: (fn: (s: State) => State) => void;
}) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState(TAGS[0]);

  const add = () => {
    if (!text.trim()) return;
    setState((s) => ({ ...s, backlog: [{ id: uid(), text: text.trim(), tag }, ...s.backlog] }));
    setText("");
  };
  const del = (id: string) => setState((s) => ({ ...s, backlog: s.backlog.filter((b) => b.id !== id) }));

  return (
    <div className="panel">
      <div className="ph"><Lightbulb /> Backlog — park ideas across your interests</div>
      <div className="addrow">
        <input type="text" placeholder="Capture an idea, topic, or interest…" value={text}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
        <select value={tag} onChange={(e) => setTag(e.target.value)}>
          {TAGS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="btn" onClick={add}><Plus /> Park</button>
      </div>
      {state.backlog.length === 0 && (
        <div className="empty">Nothing parked yet. Drop the first idea that's been rattling around.</div>
      )}
      <div className="blist">
        {state.backlog.map((b) => (
          <div className="chip" key={b.id}>
            <span className={"tag" + (ICE_TAGS.includes(b.tag) ? " ice" : "")}>{b.tag}</span>
            <span style={{ flex: 1 }}>{b.text}</span>
            <button className="iconbtn" onClick={() => del(b.id)}><Trash2 /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
