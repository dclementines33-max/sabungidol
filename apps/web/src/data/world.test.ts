import { describe, expect, it } from "vitest";
import { CAREER_DATABASE, MAIN_DATABASE } from "./storageChoice";
import { currentDatabase, currentWorld, WORLD_KEY } from "./world";

const store = (value: string | null): Storage => ({ getItem: (k: string) => (k === WORLD_KEY ? value : null) }) as Storage;

describe("world choice (spec §5: Sabung Idol | Career, remembered per browser)", () => {
  it("is Sabung Idol unless Career was chosen", () => {
    expect([currentWorld(store(null)), currentDatabase(store(null))]).toEqual(["sabung", MAIN_DATABASE]);
    expect([currentWorld(store("career")), currentDatabase(store("career"))]).toEqual(["career", CAREER_DATABASE]);
    expect(currentWorld(store("junk"))).toBe("sabung");
    expect(CAREER_DATABASE).toBe("sabung-career");
  });
  it("a storage that throws (private mode) means Sabung Idol", () => {
    const broken = { getItem: () => { throw new Error("denied"); } } as unknown as Storage;
    expect(currentWorld(broken)).toBe("sabung");
  });
});
