// Idol data for the board's photo components (@sabung/ui IdolSourceProvider): names from the card fixture, photos baked
// by scripts/buildPhotos.mjs (every card from the Full backup; a 1024 px one for big sizes where the backup has it).
import type { IdolInfo, IdolSource } from "@sabung/ui";
import fixture from "../../../../packages/gwent/src/cards/fixtureIdols.json";
import photos from "./photoIds.json";

const idols = new Map<string, IdolInfo>(fixture.map((i) => [i.id, { id: i.id, name: i.name, groupName: i.group, rating: i.rating }]));
const small = new Set<string>(photos.small);
const big = new Set<string>(photos.big);

export const deckIdolSource: IdolSource = {
  idol: (id) => idols.get(id),
  photo: (id, size) => (!small.has(id) ? undefined : size > 256 && big.has(id) ? `/photos/${id}-1024.webp` : `/photos/${id}.webp`),
};
