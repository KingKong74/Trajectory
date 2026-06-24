import { State, uid } from "./types";

const MONTH = 30 * 24 * 3600 * 1000;

export function buildSeed(now = Date.now()): State {
  const start = new Date(now).toISOString();
  const end = new Date(now + 24 * MONTH).toISOString();
  const at = (months: number) => new Date(now + months * MONTH).toISOString();

  return {
    startDate: start,
    endDate: end,
    milestones: [
      { id: uid(), title: "SA trip — Patagonia + Bolivia", icon: "plane", accent: "ice", date: at(3), progress: 30, meta: "tentpole content" },
      { id: uid(), title: "Finish CA (safety floor)", icon: "ca", accent: "ember", date: at(11), progress: 25, meta: "the anchor" },
      { id: uid(), title: "Latvian passport granted", icon: "passport", accent: "ice", date: at(15), progress: 10, meta: "EU basing" },
      { id: uid(), title: "Moniqr — first paying users", icon: "mrr", accent: "ice", date: at(18), progress: 5, meta: "the upside" },
      { id: uid(), title: "6-month cash runway", icon: "runway", accent: "ember", date: at(21), progress: 40, meta: "earned, not drawn" },
      { id: uid(), title: "Go location-independent", icon: "leap", accent: "ember", date: at(24), progress: 0, meta: "the leap" },
    ],
    pipeline: {
      idea: [{ id: uid(), title: "Why I'm finishing the CA before I leave", fmt: "The arc", accent: "ember" }],
      captured: [{ id: uid(), title: "6am study session — Tax Ch.1", fmt: "Grind", accent: "ember" }],
      scheduled: [{ id: uid(), title: "Franking credits in 40 seconds", fmt: "Learned today", accent: "ice" }],
      posted: [{ id: uid(), title: "Moniqr running-balance fix demo", fmt: "Build log", accent: "ice" }],
    },
    backlog: [
      { id: uid(), text: "Series: 'reading a balance sheet' for non-accountants", tag: "accounting" },
      { id: uid(), text: "Portfolio overlap tool walkthrough (no advice framing)", tag: "finance" },
      { id: uid(), text: "Stats concept of the week — base rates", tag: "stats" },
      { id: uid(), text: "Self-hosting BK-OS on the mini PC — build log", tag: "tech" },
    ],
  };
}
