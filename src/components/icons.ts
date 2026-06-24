import {
  Plane, GraduationCap, Landmark, Banknote, TrendingUp, Users, Target, Sparkles,
} from "lucide-react";
import type { IconKey } from "../types";

export const ICONS: Record<IconKey, typeof Target> = {
  plane: Plane,
  ca: GraduationCap,
  passport: Landmark,
  runway: Banknote,
  mrr: TrendingUp,
  audience: Users,
  leap: Target,
  spark: Sparkles,
};

export const ICON_KEYS: IconKey[] = [
  "leap", "plane", "ca", "passport", "runway", "mrr", "audience", "spark",
];
