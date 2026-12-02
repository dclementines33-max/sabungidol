// Bakes the card photos from the repo seed (seed/idols.json, one 229×256 WebP per idol) into public/photos/<cardIdolId>.webp,
// matched to the Gwent card idols by name + group, and lists the ids that have one in src/client/photoIds.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../../../", import.meta.url);
const seed = JSON.parse(readFileSync(new URL("seed/idols.json", root), "utf8"));
const cards = JSON.parse(readFileSync(new URL("packages/gwent/src/cards/fixtureIdols.json", root), "utf8"));
const photoOf = new Map(seed.idols.map((i) => [`${i.name}|${i.girlGroup ?? ""}`, i.photoUrl]));

const out = new URL("../public/photos/", import.meta.url);
mkdirSync(out, { recursive: true });
const ids = [];
for (const idol of cards) {
  const url = photoOf.get(`${idol.name}|${idol.group ?? ""}`);
  const data = url?.match(/^data:image\/webp;base64,(.+)$/)?.[1];
  if (!data) continue;
  writeFileSync(new URL(`${idol.id}.webp`, out), Buffer.from(data, "base64"));
  ids.push(idol.id);
}
writeFileSync(new URL("../src/client/photoIds.json", import.meta.url), JSON.stringify(ids));
console.log(`photos: ${ids.length} of ${cards.length}`);
