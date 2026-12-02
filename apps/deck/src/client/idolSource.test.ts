import { describe, expect, it } from "vitest";
import fixture from "../../../../packages/gwent/src/cards/fixtureIdols.json";
import { deckIdolSource } from "./idolSource";

const byName = (name: string, group: string) => fixture.find((i) => i.name === name && i.group === group)!;

describe("deckIdolSource", () => {
  it("serves a seed photo for an idol the seed has", () => {
    const w = byName("Jang Wonyoung", "IVE");
    expect(deckIdolSource.photo(w.id, 256)).toBe(`/photos/${w.id}.webp`);
    expect(deckIdolSource.idol(w.id)).toMatchObject({ id: w.id, name: "Jang Wonyoung", groupName: "IVE", rating: w.rating });
  });

  it("has no photo for an idol added after the seed (tripleS)", () => {
    const t = fixture.find((i) => i.group === "tripleS")!;
    expect(deckIdolSource.photo(t.id, 256)).toBeUndefined();
    expect(deckIdolSource.idol(t.id)?.name).toBe(t.name);
  });

  it("knows nothing about an unknown id", () => {
    expect(deckIdolSource.idol("nobody")).toBeUndefined();
  });
});
