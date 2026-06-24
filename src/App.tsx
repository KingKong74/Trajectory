import { useEffect, useState } from "react";
import type { State } from "./types";
import { loadState, saveState, clearState } from "./storage";
import { buildSeed } from "./seed";
import Nav, { type TabKey } from "./components/Nav";
import Cockpit, { type CockpitStats } from "./components/Cockpit";
import TrajectoryView from "./components/TrajectoryView";
import TrajectoryMap from "./components/TrajectoryMap";
import PipelineView from "./components/PipelineView";
import MilestonesView from "./components/MilestonesView";
import BacklogView from "./components/BacklogView";

export default function App() {
  const [state, setState] = useState<State>(loadState);
  const [tab, setTab] = useState<TabKey>("trajectory");
  const [mapOpen, setMapOpen] = useState(false);

  useEffect(() => { saveState(state); }, [state]);

  const update = (fn: (s: State) => State) => setState(fn);

  const reset = () => {
    if (confirm("Reset the deck to its seeded state? This clears your edits.")) {
      clearState();
      setState(buildSeed());
    }
  };

  // derived cockpit
  const ms = state.milestones;
  const arc = ms.length ? Math.round(ms.reduce((a, m) => a + m.progress, 0) / ms.length) : 0;
  const stats: CockpitStats = {
    arc,
    phase: arc < 18 ? "00 · Foundation" : arc < 45 ? "01 · Build" : arc < 80 ? "02 · Transition" : "03 · Launch",
    done: ms.filter((m) => m.progress >= 100).length,
    total: ms.length,
    posted: state.pipeline.posted.length,
    inPipe: state.pipeline.idea.length + state.pipeline.captured.length + state.pipeline.scheduled.length,
    ideas: state.backlog.length,
  };

  return (
    <div className="wrap">
      <div className="head">
        <div>
          <div className="eyebrow">grind → freedom · personal command centre</div>
          <div className="title">TRA<b>JE</b>CTORY</div>
        </div>
        <div className="phase-pill">Phase {stats.phase}</div>
      </div>

      <Cockpit s={stats} />
      <Nav tab={tab} setTab={setTab} onReset={reset} />

      {tab === "trajectory" && <TrajectoryView state={state} onExpand={() => setMapOpen(true)} />}
      {tab === "pipeline" && <PipelineView state={state} setState={update} />}
      {tab === "milestones" && <MilestonesView state={state} setState={update} />}
      {tab === "backlog" && <BacklogView state={state} setState={update} />}

      {mapOpen && <TrajectoryMap state={state} setState={update} onClose={() => setMapOpen(false)} />}
    </div>
  );
}
