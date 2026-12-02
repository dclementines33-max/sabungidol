// @vitest-environment jsdom
// Career entry (Phase 3 Task 7): the world switch in the header and the Career Home.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("Worker", class {}); // the season hooks only run where a Worker can
const switchWorld = vi.fn();
vi.mock("../../data/world", () => ({ currentWorld: () => "career", switchWorld: (w: string) => switchWorld(w) }));
let state: unknown = { started: false, player: null, decks: {}, live: null };
vi.mock("../../data/careerClient", () => ({ career: async () => state, CAREER_STATE: ["career-state"] }));
const row = (idolId: string, rank: number, points: number) => ({ idolId, rank, played: 3, wins: 2, draws: 0, losses: 1, points, gamesWon: 6, gamesLost: 4, gameDiff: 2 });
vi.mock("../../data/engineClient", () => ({ engine: () => ({
  seasonOverview: async () => ({ pending: [{ id: "S01-D1A-LG-MD01-M01", comp: "D1A", stage: "LG", round: "MD01", idolA: "me", idolB: "x" }] }),
  currentSeason: async () => ({ id: "S01", name: "Season 1", status: "live" }),
  leagueView: async () => ({ standings: [row("x", 1, 9), row("me", 2, 6)], form: { me: ["W", "L", "W"] } }),
  seasonStory: async () => [], listIdols: async () => [{ id: "me", role: "Main Vocalist" }], listCompetitions: async () => [],
}) }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ to, params, children }: { to: string; params?: { comp: string }; children: React.ReactNode }) => <a href={params ? to.replace("$comp", params.comp) : to}>{children}</a> }));
vi.mock("../play/PlayMatchDialog", () => ({ PlayMatchDialog: () => null }));
vi.mock("@sabung/ui", () => ({ IdolPhoto: () => null, IdolCard: ({ idolId }: { idolId: string }) => <article data-testid="idol-card">{idolId}</article>, useIdolSource: () => ({ idol: (id: string) => ({ name: id === "x" ? "Winter" : id }) }) }));

const { WorldSwitch } = await import("./WorldSwitch");
const { CareerHome } = await import("./CareerHome");
const { queryClient } = await import("../../data/queryClient");
afterEach(() => { cleanup(); queryClient.clear(); });

describe("WorldSwitch", () => {
  it("shows the current world pressed and switches on a click", () => {
    render(<WorldSwitch />);
    expect(screen.getByRole("button", { name: "Career" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Sabung Idol" }));
    expect(switchWorld).toHaveBeenCalledWith("sabung");
  });
});

describe("CareerHome", () => {
  it("with no career yet, points to the start", async () => {
    state = { started: false, player: null, decks: {}, live: null };
    render(<CareerHome />);
    expect((await screen.findByRole("link", { name: "Start your career" })).getAttribute("href")).toBe("/career/start");
  });
  it("with a series in progress, offers Resume first; lists her pending matches", async () => {
    state = { started: true, player: { id: "me", name: "Nadia", custom: true, league: "D1A" }, decks: {}, live: { matchId: "S01-D1A-LG-MD01-M01", state: {} } };
    render(<CareerHome />);
    expect(await screen.findByRole("link", { name: /Resume/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Nadia" })).toBeTruthy();
    expect((await screen.findAllByText("Winter")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Simulate" })).toBeTruthy();
  });
  it("shows her league place, W-D-L, games won, form and the league table (mockup Hub)", async () => {
    state = { started: true, player: { id: "me", name: "Nadia", custom: true, league: "D1A" }, decks: {}, live: null };
    render(<CareerHome />);
    expect(await screen.findByText("2nd")).toBeTruthy();
    expect(screen.getByText(/2 wins, 0 draws, 1 loss/)).toBeTruthy();
    expect(screen.getByText("60%")).toBeTruthy();
    expect(screen.getByLabelText("Form: W L W")).toBeTruthy();
    expect(screen.getByTestId("idol-card").textContent).toBe("me"); // the Sabung Idol card, not a Gwent card (user, 2026-12-02)
    expect(screen.getAllByRole("row").map((r) => r.className)).toEqual(["", "", "me"]);
  });
});
