// Idol data for the board's photo components (@sabung/ui IdolSourceProvider): names from the card fixture, photos baked
// from the seed by scripts/buildPhotos.mjs. An idol without a seed photo gets none (the card shows its placeholder).
import type { IdolInfo, IdolSource } from "@sabung/ui";
import fixture from "../../../../packages/gwent/src/cards/fixtureIdols.json";
import photoIds from "./photoIds.json";

const idols = new Map<string, IdolInfo>(fixture.map((i) => [i.id, { id: i.id, name: i.name, groupName: i.group, rating: i.rating }]));
const hasPhoto = new Set<string>(photoIds);

export const deckIdolSource: IdolSource = {
  idol: (id) => idols.get(id),
  photo: (id) => (hasPhoto.has(id) ? `/photos/${id}.webp` : undefined),
};
