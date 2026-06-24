export type Accent = "ember" | "ice";

export type IconKey =
  | "plane" | "ca" | "passport" | "runway" | "mrr" | "audience" | "leap" | "spark";

export interface Milestone {
  id: string;
  title: string;
  icon: IconKey;
  accent: Accent;
  date: string; // ISO
  progress: number; // 0-100
  meta: string;
}

export interface Card {
  id: string;
  title: string;
  fmt: string;
  accent: Accent;
}

export type ColKey = "idea" | "captured" | "scheduled" | "posted";

export interface Idea {
  id: string;
  text: string;
  tag: string;
}

export interface State {
  startDate: string; // ISO — fixed "origin" of the arc
  endDate: string;   // ISO — the horizon / leap target
  milestones: Milestone[];
  pipeline: Record<ColKey, Card[]>;
  backlog: Idea[];
}

export const COLS: ColKey[] = ["idea", "captured", "scheduled", "posted"];
export const COL_LABEL: Record<ColKey, string> = {
  idea: "Idea", captured: "Captured", scheduled: "Scheduled", posted: "Posted",
};
export const FORMATS = ["Grind", "Learned today", "Build log", "Money journey", "The arc"];
export const TAGS = ["finance", "tech", "accounting", "stats", "lifestyle"];

export const uid = () => Math.random().toString(36).slice(2, 9);
