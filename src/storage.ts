import { State, Milestone, BacklogFolder, Idea, uid } from "./types";
import { buildSeed } from "./seed";

/* The single storage module the rest of the app talks to.
   - localStorage is a fast local cache so the UI works instantly and survives a backend hiccup.
   - the API (served same-origin under /api, reverse-proxied to the API container) is the source of truth.
   Load = cache now, then reconcile with the server. Save = write cache immediately, push to the server (debounced). */

const KEY = "trajectory-state-v1";
const API = "/api/state";

/* ── normalisation: tolerate older/partial shapes so real data is never lost on a schema bump ── */
function normalizeBacklog(raw: unknown): BacklogFolder[] {
  if (!Array.isArray(raw)) return buildSeed().backlog;
  // already folders?
  if (raw.length && raw.every((f) => f && typeof f === "object" && Array.isArray((f as BacklogFolder).ideas))) {
    return (raw as BacklogFolder[]).map((f) => ({
      id: f.id || uid(),
      name: f.name || "Folder",
      ideas: (f.ideas || []).map((i: Idea) => ({ id: i.id || uid(), text: i.text || "", tag: i.tag || "lifestyle" })),
    }));
  }
  // old flat [{id,text,tag}] → wrap into one folder
  const ideas = (raw as Idea[])
    .filter((i) => i && typeof (i as Idea).text === "string")
    .map((i) => ({ id: i.id || uid(), text: i.text, tag: i.tag || "lifestyle" }));
  return [{ id: uid(), name: "Inbox", ideas }];
}

export function normalizeState(raw: Partial<State> | undefined | null): State {
  const seed = buildSeed();
  if (!raw || typeof raw !== "object") return seed;
  return {
    startDate: raw.startDate || seed.startDate,
    endDate: raw.endDate || seed.endDate,
    milestones: Array.isArray(raw.milestones)
      ? raw.milestones.map((m: Milestone) => ({ ...m, level: m.level === "minor" ? "minor" : "major" }))
      : seed.milestones,
    pipeline: raw.pipeline && typeof raw.pipeline === "object" ? raw.pipeline : seed.pipeline,
    backlog: normalizeBacklog(raw.backlog),
  };
}

/** synchronous local cache read — used to seed React state before the network resolves */
export function loadCachedState(): State {
  try {
    const cached = localStorage.getItem(KEY);
    if (cached) return normalizeState(JSON.parse(cached));
  } catch {
    /* fall through to seed */
  }
  const seed = buildSeed();
  writeCache(seed);
  return seed;
}

/** pull the authoritative state from the server; null if unreachable or empty */
export async function fetchRemoteState(): Promise<State | null> {
  try {
    const res = await fetch(API, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const body = await res.json();
    if (!body || body.empty || !body.state) return null;
    const state = normalizeState(body.state);
    writeCache(state);
    return state;
  } catch {
    return null; // offline / backend down — caller keeps the cache
  }
}

function writeCache(state: State): void {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
}

let pushTimer: ReturnType<typeof setTimeout> | null = null;
async function pushRemote(state: State): Promise<void> {
  try {
    const token = (import.meta.env.VITE_WRITE_TOKEN as string | undefined) || "";
    await fetch(API, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(state),
    });
  } catch {
    /* keep going on the cache; the next successful push carries the whole document */
  }
}

/** persist everywhere: cache immediately, server on a short debounce (whole-document, last write wins) */
export function persistState(state: State): void {
  writeCache(state);
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => pushRemote(state), 600);
}

export function clearState(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
