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
      // ── majors: the big-picture arc (visible at every zoom) ──
      { id: uid(), title: "SA trip — Patagonia + Bolivia", icon: "plane", accent: "ice", date: at(3), progress: 30, meta: "tentpole content", level: "major" },
      { id: uid(), title: "Finish CA (safety floor)", icon: "ca", accent: "ember", date: at(11), progress: 25, meta: "the anchor", level: "major" },
      { id: uid(), title: "Latvian passport granted", icon: "passport", accent: "ice", date: at(15), progress: 10, meta: "EU basing", level: "major" },
      { id: uid(), title: "Moniqr — first paying users", icon: "mrr", accent: "ice", date: at(18), progress: 5, meta: "the upside", level: "major" },
      { id: uid(), title: "6-month cash runway", icon: "runway", accent: "ember", date: at(21), progress: 40, meta: "earned, not drawn", level: "major" },
      { id: uid(), title: "Go location-independent", icon: "leap", accent: "ember", date: at(24), progress: 0, meta: "the leap", level: "major" },

      // ── minors: granular near-term objectives (reveal as you zoom in) ──
      { id: uid(), title: "Lodge Latvian citizenship paperwork", icon: "passport", accent: "ice", date: at(0.4), progress: 15, meta: "slowest item — start now", level: "minor" },
      { id: uid(), title: "Film 3 'Learned today' clips", icon: "spark", accent: "ice", date: at(0.75), progress: 0, meta: "build the posting habit", level: "minor" },
      { id: uid(), title: "Pass CA Tax module 1 exam", icon: "ca", accent: "ember", date: at(1.2), progress: 40, meta: "keep the floor moving", level: "minor" },
      { id: uid(), title: "Moniqr v1 scope + landing page", icon: "mrr", accent: "ice", date: at(1.6), progress: 10, meta: "lock the commercial cut", level: "minor" },
      { id: uid(), title: "Book Patagonia flights", icon: "plane", accent: "ember", date: at(2.1), progress: 0, meta: "prices climb — pin it", level: "minor" },
    ],
    pipeline: {
      idea: [{ id: uid(), title: "Why I'm finishing the CA before I leave", fmt: "The arc", accent: "ember" }],
      captured: [{ id: uid(), title: "6am study session — Tax Ch.1", fmt: "Grind", accent: "ember" }],
      scheduled: [{ id: uid(), title: "Franking credits in 40 seconds", fmt: "Learned today", accent: "ice" }],
      posted: [{ id: uid(), title: "Moniqr running-balance fix demo", fmt: "Build log", accent: "ice" }],
    },
    backlog: [
      {
        id: uid(), name: "Personal", ideas: [
          { id: uid(), text: "Latvian passport — chase down the missing birth record", tag: "lifestyle" },
          { id: uid(), text: "6-month runway tracker — automate the spreadsheet", tag: "finance" },
        ],
      },
      {
        id: uid(), name: "Work", ideas: [
          { id: uid(), text: "Series: 'reading a balance sheet' for non-accountants", tag: "accounting" },
          { id: uid(), text: "Portfolio overlap tool walkthrough (no advice framing)", tag: "finance" },
          { id: uid(), text: "Stats concept of the week — base rates", tag: "stats" },
          { id: uid(), text: "Self-hosting BK-OS on the mini PC — build log", tag: "tech" },
        ],
      },
      {
        id: uid(), name: "Photography", ideas: [
          { id: uid(), text: "Patagonia shot list — golden hour at Fitz Roy", tag: "lifestyle" },
          { id: uid(), text: "Edit a 'grind → freedom' visual identity preset", tag: "lifestyle" },
        ],
      },
    ],
  };
}
