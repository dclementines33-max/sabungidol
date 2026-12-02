// What the info sheet says about one card: where it is, base vs now, why it changed, its skills (spec goal 2).
import { createSeries, type GameState, type LeaderAbility, type Row, type SpecialCard, type UnitCard } from "@sabung/gwent";
import { describe, expect, it } from "vitest";
import { cardFacts, leaderFacts } from "./cardFacts";

const unit = (id: string, strength: number, o: Partial<UnitCard> = {}): UnitCard => ({ kind: "unit", id, idolId: id, name: id, group: null, faction: "neutral", strength, rows: ["dance"], hero: false, abilities: [], ...o });
const leader = (ability: LeaderAbility) => ({ kind: "leader" as const, id: "L", idolId: "L", name: "Hanni", faction: "hybe" as const, ability });
function game(rows: Partial<Record<Row, UnitCard[]>>, o: { incidents?: Row[]; horns?: Partial<Record<Row, boolean>>; ability?: LeaderAbility; hand?: UnitCard[]; discard?: (UnitCard | SpecialCard)[] } = {}): GameState {
  const s = createSeries({ seed: "f", bestOf: 3, allowDraw: false,
    A: { faction: "hybe", leader: leader(o.ability ?? "doubleRap"), deck: Array.from({ length: 22 }, (_, i) => unit(`a${i}`, 3)) },
    B: { faction: "sm", leader: { ...leader("peek3"), faction: "sm" as const }, deck: Array.from({ length: 22 }, (_, i) => unit(`b${i}`, 3)) } });
  const A = { ...s.sides.A, board: { vocal: [], dance: [], rap: [], ...rows }, horns: { vocal: false, dance: false, rap: false, ...o.horns }, hand: o.hand ?? s.sides.A.hand, discard: o.discard ?? [] };
  return { ...s, phase: "turn", turn: "A", incidents: o.incidents ?? [], sides: { ...s.sides, A } };
}

describe("cardFacts", () => {
  it("an idol under Smoke machine is 1 and says why", () => {
    const f = cardFacts(game({ dance: [unit("Winter", 9, { abilities: ["fullUnit"] })] }, { incidents: ["dance"] }), "Winter", "A");
    expect(f).toMatchObject({ where: "board", owner: "A", base: 9, now: 1, hero: false, rows: ["dance"] });
    expect(f.why.join(" ")).toMatch(/Smoke machine/);
    expect(f.skills.join(" ")).toMatch(/Full unit/);
  });

  it("a Fanchant row doubles", () => {
    const f = cardFacts(game({ vocal: [unit("Yujin", 5, { rows: ["vocal"] })] }, { horns: { vocal: true } }), "Yujin", "A");
    expect(f.now).toBe(10);
    expect(f.why.join(" ")).toMatch(/Fanchant ×2/);
  });

  it("an idol next to a leader-aura idol gets +1", () => {
    const f = cardFacts(game({ vocal: [unit("Minji", 5, { rows: ["vocal"] }), unit("Karina", 10, { rows: ["vocal"], abilities: ["leaderAura"] })] }), "Minji", "A");
    expect(f.now).toBe(6);
    expect(f.why.join(" ")).toMatch(/\+1 aura/);
  });

  it("a chemistry pair multiplies", () => {
    const c = (id: string) => unit(id, 4, { group: "aespa", abilities: ["chemistry"] });
    const f = cardFacts(game({ dance: [c("x"), c("y")] }), "x", "A");
    expect(f.now).toBe(8);
    expect(f.why.join(" ")).toMatch(/Chemistry ×2/);
  });

  it("a hero under an incident keeps her strength and nothing explains a change", () => {
    const f = cardFacts(game({ dance: [unit("Wonyoung", 13, { hero: true })] }, { incidents: ["dance"] }), "Wonyoung", "A");
    expect(f).toMatchObject({ now: 13, base: 13, hero: true, why: [] });
    expect(f.skills.join(" ")).toMatch(/Hero/);
  });

  it("a Stand-in on the board is no hero and goes back to the hand", () => {
    const s = unit("s1", 0, { name: "Stand-in", idolId: "", hero: true, standIn: true });
    const f = cardFacts(game({ dance: [s] }), "s1", "A");
    expect(f.hero).toBe(false);
    expect(f.skills.join(" ")).toMatch(/kembali/);
  });

  it("a card in the hand or discard shows its printed strength", () => {
    expect(cardFacts(game({}, { hand: [unit("h", 7)] }), "h", "A")).toMatchObject({ where: "hand", base: 7, now: 7, why: [] });
    expect(cardFacts(game({}, { discard: [{ kind: "special", id: "d", special: "dispatch" }] }), "d", "A")).toMatchObject({ where: "discard", base: null, now: null });
  });

  it("a hidden rival card is never described", () => {
    expect(() => cardFacts(game({}), "hidden:B:hand:0", "A")).toThrow();
  });
});

describe("leaderFacts", () => {
  it("says ready, used or always on", () => {
    expect(leaderFacts(game({}), "A").state).toBe("Siap dipakai");
    const g = game({}); g.sides.A.leaderUsed = true;
    expect(leaderFacts(g, "A").state).toBe("Sudah dipakai");
    expect(leaderFacts(game({}, { ability: "extraCard" }), "A").state).toBe("Selalu aktif");
  });
});
