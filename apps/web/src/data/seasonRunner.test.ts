import type { MatchRef } from "@sabung/engine";
import { describe, expect, it } from "vitest";
import { type PlayTarget, allows, skipsPlayer } from "./seasonRunner";

const ref = (comp: string, stage: string, round: string) => ({ id: `${comp}-${round}`, comp, stage, round }) as unknown as MatchRef;

describe("allows", () => {
  it("plays one round of every group, or one round of several cups", () => {
    const step = allows({ kind: "comps", comps: ["SWS"], round: "R1" }, []);
    expect([ref("SWS", "SW", "A-R1"), ref("SWS", "SW", "P-R1"), ref("SWS", "SW", "A-R2"), ref("LCQ", "LQ", "A-R1")].map(step)).toEqual([true, true, false, false]);
    const bside = allows({ kind: "comps", comps: ["BSA", "BSB"], round: "QF" }, []);
    expect([ref("BSA", "KO", "QF"), ref("BSB", "KO", "QF"), ref("BSA", "KO", "SF"), ref("BSC", "KO", "QF")].map(bside)).toEqual([true, true, false, false]);
    expect(allows({ kind: "comps", comps: ["NUG"] }, [])(ref("NUG", "KO", "R9"))).toBe(true);
  });
});

describe("skipsPlayer (spec §5.1: bulk play leaves the player's matches for Gwent)", () => {
  const mine = { ...ref("D1A", "LG", "MD01"), idolA: "me", idolB: "x" } as MatchRef;
  const other = { ...ref("D1A", "LG", "MD01"), id: "o", idolA: "y", idolB: "z" } as MatchRef;
  it("refuses her matches for every bulk target, allows them when asked by id (Simulate)", () => {
    const targets: PlayTarget[] = [{ kind: "all" }, { kind: "phase" }, { kind: "round", comp: "D1A", stage: "LG", round: "MD01" }, { kind: "comps", comps: ["D1A"] }];
    for (const target of targets) {
      const allowed = skipsPlayer(() => true, target, "me");
      expect([allowed(mine), allowed(other)]).toEqual([false, true]);
    }
    expect(skipsPlayer(() => true, { kind: "ids", ids: [mine.id] }, "me")(mine)).toBe(true);
  });
  it("no player (the normal world) changes nothing", () => {
    expect(skipsPlayer(() => true, { kind: "all" }, null)(mine)).toBe(true);
    expect(skipsPlayer(() => false, { kind: "all" }, null)(other)).toBe(false);
  });
});
