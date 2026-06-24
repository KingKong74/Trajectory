import { useLayoutEffect, useRef, useState } from "react";
import { Map, Layers, ListChecks, Inbox, RotateCcw } from "lucide-react";

export type TabKey = "trajectory" | "pipeline" | "milestones" | "backlog";

const TABS: [TabKey, typeof Map, string][] = [
  ["trajectory", Map, "Trajectory"],
  ["pipeline", Layers, "Pipeline"],
  ["milestones", ListChecks, "Milestones"],
  ["backlog", Inbox, "Backlog"],
];

export default function Nav({ tab, setTab, onReset }: {
  tab: TabKey; setTab: (t: TabKey) => void; onReset: () => void;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [glider, setGlider] = useState({ left: 4, width: 0 });

  useLayoutEffect(() => {
    const el = refs.current[tab];
    if (el) setGlider({ left: el.offsetLeft, width: el.offsetWidth });
  }, [tab]);

  return (
    <div className="nav">
      <div className="tabs">
        <span className="tab-glider" style={{ left: glider.left, width: glider.width }} />
        {TABS.map(([key, Ic, label]) => (
          <button
            key={key}
            ref={(el) => (refs.current[key] = el)}
            className={"tab" + (tab === key ? " on" : "")}
            onClick={() => setTab(key)}
          >
            <Ic /> {label}
          </button>
        ))}
      </div>
      <button className="ghost" style={{ marginLeft: "auto" }} onClick={onReset}>
        <RotateCcw /> Reset
      </button>
    </div>
  );
}
