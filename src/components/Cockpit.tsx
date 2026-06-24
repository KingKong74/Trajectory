export interface CockpitStats {
  arc: number; phase: string; done: number; total: number;
  posted: number; inPipe: number; ideas: number;
}

export default function Cockpit({ s }: { s: CockpitStats }) {
  return (
    <div className="cockpit">
      <div className="stat"><div className="k">Arc complete</div><div className="v">{s.arc}<small>%</small></div></div>
      <div className="stat"><div className="k">Current phase</div><div className="v sm">{s.phase}</div></div>
      <div className="stat"><div className="k">Milestones</div><div className="v">{s.done}<small>/ {s.total}</small></div></div>
      <div className="stat"><div className="k">Posted</div><div className="v">{s.posted}</div></div>
      <div className="stat"><div className="k">In pipeline</div><div className="v">{s.inPipe}</div></div>
      <div className="stat"><div className="k">Ideas parked</div><div className="v">{s.ideas}</div></div>
    </div>
  );
}
