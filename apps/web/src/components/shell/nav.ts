// Every panel the shell links to (PRD §8), in the order the agreed shell shows them.
// phase = the PRD §15 phase that builds the panel; until then it shows a placeholder.
import {
  Archive, ChartColumn, Contact, Cards, Crown, Database, FilePlus2, Gauge, GitCompareArrows, House, LayoutDashboard, Marble, Medal,
  Newspaper, Ranks, Settings, Skull, Swords, Tiers, TrendingUp, Trophy, UserRoundX, Users, UsersRound, type Icon as IconType,
} from "@sabung/ui/icons";
import type { World } from "../../data/world";

export type NavItem = { label: string; to: string; icon: IconType; phase: number };
export type NavSpace = { id: "play" | "wiki" | "studio"; label: string; items: NavItem[] };

// The 9 competition panels (PRD §8). Division 1/2 each hold their six leagues as tabs.
export const COMPETITIONS: NavItem[] = [
  ["Division 1", "d1"], ["Division 2", "d2"], ["The Idols", "the-idols"], ["Unzure Cup", "unzure"],
  ["Inkigayo Cup", "inkigayo"], ["Nugu Cup", "nugu"], ["B-Side Cup", "b-side"], ["Daesang Cup", "daesang"], ["Music Bank Cup", "music-bank"],
].map(([label, slug]) => ({ label, to: `/play/${slug}`, icon: Trophy, phase: 3 }));

export const SPACES: NavSpace[] = [
  {
    id: "play",
    label: "Play",
    items: [
      { label: "Home", to: "/", icon: House, phase: 4 },
      { label: "Dashboard", to: "/dashboard", icon: LayoutDashboard, phase: 4 },
      { label: "Sabung Idol", to: "/play", icon: Swords, phase: 3 },
      { label: "Season Story", to: "/story", icon: Newspaper, phase: 4 },
    ],
  },
  {
    id: "wiki",
    label: "Wiki",
    items: [
      { label: "Idol Database", to: "/wiki/idols", icon: Users, phase: 2 },
      { label: "Idol Profile", to: "/wiki/profile", icon: Contact, phase: 4 },
      { label: "Girl Group Stats", to: "/wiki/groups", icon: UsersRound, phase: 4 },
      { label: "Career Stats", to: "/wiki/career", icon: ChartColumn, phase: 4 },
      { label: "Ranking", to: "/wiki/ranking", icon: Ranks, phase: 4 },
      { label: "Tier List", to: "/wiki/tiers", icon: Tiers, phase: 4 },
      { label: "Head to Head", to: "/wiki/h2h", icon: GitCompareArrows, phase: 4 },
      { label: "Arenas", to: "/wiki/arenas", icon: Marble, phase: 4 },
      { label: "Hall of Champions", to: "/wiki/champions", icon: Crown, phase: 4 },
      { label: "All-time Records", to: "/wiki/records", icon: Medal, phase: 4 },
      { label: "Hall of Shame", to: "/wiki/shame", icon: Skull, phase: 4 },
      { label: "Match Database", to: "/wiki/matches", icon: Database, phase: 4 },
      { label: "Season Progression", to: "/wiki/progression", icon: TrendingUp, phase: 4 },
      { label: "Season Archive", to: "/wiki/seasons", icon: Archive, phase: 4 },
    ],
  },
  {
    id: "studio",
    label: "Studio",
    items: [
      { label: "Input Data", to: "/studio/input", icon: FilePlus2, phase: 2 },
      { label: "Rating Manager", to: "/studio/ratings", icon: Gauge, phase: 3 },
      { label: "Inactive Manager", to: "/studio/inactive", icon: UserRoundX, phase: 2 },
      { label: "Marble Race", to: "/studio/marble", icon: Marble, phase: 3 },
      { label: "Sabung Deck", to: "/studio/deck", icon: Cards, phase: 3 },
      { label: "Settings", to: "/studio/settings", icon: Settings, phase: 2 },
    ],
  },
];

// Panels with nothing to do with Sabung Deck or the career (user, 2026-12-02): not in the Career world's menu or pages.
export const NOT_IN_CAREER = new Set(["/wiki/ranking", "/wiki/tiers", "/wiki/arenas", "/wiki/shame", "/studio/input", "/studio/marble"]);
export const spacesIn = (world: World): NavSpace[] =>
  world === "sabung" ? SPACES : SPACES.map((s) => ({ ...s, items: s.items.filter((i) => !NOT_IN_CAREER.has(i.to)) }));

const ALL = [...SPACES.flatMap((s) => s.items), ...COMPETITIONS];

// The panel a path belongs to; an idol's own page is not in the menu.
export function panelFor(pathname: string): NavItem | undefined {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path.startsWith("/wiki/group/")) return { label: "Girl Group", to: path, icon: UsersRound, phase: 4 };
  if (path.startsWith("/wiki/idols/")) return { label: "Idol Profile", to: path, icon: Users, phase: 4 };
  if (path === "/dev/worker") return { label: "Worker Test", to: path, icon: Gauge, phase: 1 }; // Fase 1 checks, not in the menu
  if (path === "/dev/notices") return { label: "Notice Test", to: path, icon: Gauge, phase: 1 };
  if (path === "/dev/crash") return { label: "Error Test", to: path, icon: Gauge, phase: 1 };
  if (path === "/dev/photos") return { label: "Photo Test", to: path, icon: Gauge, phase: 2 };
  if (path === "/dev/data") return { label: "Fill Database", to: path, icon: Gauge, phase: 2 };
  if (path === "/career/start") return { label: "New Career", to: path, icon: Cards, phase: 3 }; // Sabung Deck, not in the menu
  if (path === "/career/deck") return { label: "Your Decks", to: path, icon: Cards, phase: 3 };
  if (path === "/dev/icons") return { label: "Icon Kit", to: path, icon: Gauge, phase: 2 };
  return ALL.find((item) => item.to === path);
}

export const spaceOf = (pathname: string) =>
  SPACES.find((s) => s.items.some((i) => i.to === pathname) || (s.id === "play" && pathname.startsWith("/play")))?.id
  ?? (pathname.startsWith("/wiki") ? "wiki" : pathname.startsWith("/studio") ? "studio" : "play");
