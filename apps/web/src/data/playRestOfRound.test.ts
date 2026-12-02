import { describe, expect, it } from "vitest";
import { restOfRound } from "./playRestOfRound";

describe("restOfRound (user, 2026-12-02)", () => {
  it("a league match plays that matchday in every league", () => {
    expect(restOfRound("S01-D1E-LG-MD02-M03")).toMatchObject({ kind: "comps", round: "MD02" });
    expect((restOfRound("S01-D1E-LG-MD02-M03") as { comps: string[] }).comps).toEqual(expect.arrayContaining(["D1A", "D2F"]));
  });
  it("a cup match plays only that cup's round", () => {
    expect(restOfRound("S01-NUG-KO-R1-M01")).toEqual({ kind: "round", comp: "NUG", stage: "KO", round: "R1" });
  });
});
