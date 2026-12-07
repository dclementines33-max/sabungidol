// The Sabung Deck mockups' line icons (rows, specials, Fanchant slot, leader) and each special's effect colour.
import type { Ability, Row, SpecialKind } from "@sabung/gwent";
import type { ReactNode } from "react";

const svg = (children: ReactNode, className = "sd-ic") => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">{children}</svg>
);

const ROW_PATHS: Record<Row, ReactNode> = {
  vocal: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  dance: <><circle cx="12" cy="5" r="2" /><path d="M12 7v6l-4 6M12 13l4 6M7 10h10" /></>,
  rap: <path d="M5 18V10M9 18V6M13 18V12M17 18V4M21 18v-5" />,
};
export const rowIcon = (row: Row) => svg(ROW_PATHS[row]);

// part D: one icon per skill (card stamps, deck filters) and the hero star
const ABILITY_PATHS: Record<Ability | "hero", ReactNode> = {
  leaderAura: <><circle cx="12" cy="12" r="3.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></>,
  fullUnit: <><circle cx="6" cy="9" r="2.5" /><circle cx="12" cy="7" r="2.5" /><circle cx="18" cy="9" r="2.5" /><path d="M2 19c1-3 2.5-5 4-5s3 2 4 2 2.5-4 4-4 3 2 4 2 3 2 4 5" /></>,
  chemistry: <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
  collab: <path d="M3 12h13M12 7l5 5-5 5M21 4v16" />,
  comeback: <><path d="M4 4v6h6" /><path d="M5 10a8 8 0 1 1 2 6" /></>,
  savage: <path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z" />,
  hero: <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" />,
};
export const abilityIcon = (a: Ability | "hero") => svg(ABILITY_PATHS[a]);

const SPECIAL_PATHS: Record<SpecialKind, ReactNode> = {
  fanchant: <><path d="M12 21v-9" /><circle cx="12" cy="7" r="4" /><path d="M12 1v1M17 3l-1 1M7 3l1 1" /></>,
  dispatch: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  standIn: <path d="M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8" />,
  micFeedback: <path d="M2 12h3l2-6 3 12 3-9 2 5 2-2h5" />,
  smokeMachine: <path d="M4 15h11a3 3 0 1 0-3-3M3 19h14M6 11h6a3 3 0 1 0-3-3" />,
  powerCut: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  soundCheck: <path d="M4 12l5 5L20 6" />,
};
export const specialIcon = (kind: SpecialKind) => svg(SPECIAL_PATHS[kind], "glyph sd-ic");

export const FX: Record<SpecialKind, string> = {
  fanchant: "#f0c75e", dispatch: "#ff4d63", standIn: "#a99bf0", micFeedback: "#ff8a7a", smokeMachine: "#b9d3e2", powerCut: "#8fa3f5", soundCheck: "#f0c75e",
};

export const slotIcon = () => svg(<><path d="M12 21v-9" /><circle cx="12" cy="7" r="4" /></>);
export const leaderIcon = () => svg(<path d="M3 18h18M4 16 3 7l5 4 4-6 4 6 5-4-1 9z" />);
export const silhouette = () => (
  <span className="sd-silhouette"><svg style={{ width: 46, height: 46 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-7 8-7s8 3 8 7" /></svg></span>
);
export const eyeIcon = () => svg(<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
