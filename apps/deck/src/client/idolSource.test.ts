import { describe, expect, it } from "vitest";
import fixture from "../../../../packages/gwent/src/cards/fixtureIdols.json";
import { deckIdolSource } from "./idolSource";
import photos from "./photoIds.json";

const byName = (name: string, group: string) => fixture.find((i) => i.name === name && i.group === group)!;

describe("deckIdolSource", () => {
  it("serves a card photo for every idol (baked from the Full backup)", () => {
    const w = byName("Jang Wonyoung", "IVE");
    expect(deckIdolSource.photo(w.id, 256)).toBe(`/photos/${w.id}.webp`);
    expect(deckIdolSource.idol(w.id)).toMatchObject({ id: w.id, name: "Jang Wonyoung", groupName: "IVE", rating: w.rating });
    expect(fixture.filter((i) => !deckIdolSource.photo(i.id, 256))).toEqual([]);
  });

  it("serves the big photo for a large size when one was baked, else the card photo", () => {
    const big = photos.big[0]!;
    expect(deckIdolSource.photo(big, 1024)).toBe(`/photos/${big}-1024.webp`);
    expect(deckIdolSource.photo(big, 256)).toBe(`/photos/${big}.webp`);
    const small = fixture.find((i) => !photos.big.includes(i.id))!.id;
    expect(deckIdolSource.photo(small, 1024)).toBe(`/photos/${small}.webp`);
  });

  it("knows nothing about an unknown id", () => {
    expect(deckIdolSource.idol("nobody")).toBeUndefined();
    expect(deckIdolSource.photo("nobody", 256)).toBeUndefined();
  });
});
