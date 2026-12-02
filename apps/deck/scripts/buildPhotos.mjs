// Bakes the card photos into public/photos/<cardIdolId>.webp (+ <id>-1024.webp when a big one exists) and lists them in
// src/client/photoIds.json ({ small, big }). Source: the user's Full backup (.sabung zip; path as the first argument or
// SABUNG_BACKUP) matched by name + group — every card idol has one there. Without a source, photos already baked from a
// backup are kept (marker .backup); else the repo seed (seed/idols.json, 229×256, 235/287 idols).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { unzipSync } from "fflate";

const root = new URL("../../../", import.meta.url);
const out = new URL("../public/photos/", import.meta.url);
const list = new URL("../src/client/photoIds.json", import.meta.url);
const marker = new URL(".backup", out);
const cards = JSON.parse(readFileSync(new URL("packages/gwent/src/cards/fixtureIdols.json", root), "utf8"));
const source = process.argv[2] ?? process.env.SABUNG_BACKUP;
const isWebp = (b) => !!b && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP";

if (!source && existsSync(marker) && existsSync(list)) {
  console.log("photos: kept (from backup)");
  process.exit(0);
}
mkdirSync(out, { recursive: true });
const small = [], big = [];

if (source) {
  const zip = readFileSync(source);
  const rows = (name) => new TextDecoder().decode(unzipSync(zip, { filter: (f) => f.name === `data/${name}.ndjson` })[`data/${name}.ndjson`]).trim().split("\n").map((l) => JSON.parse(l));
  const groups = new Map(rows("groups").map((g) => [g.id, g.name]));
  const idols = new Map(rows("idols").map((i) => [`${i.name}|${groups.get(i.groupId) ?? ""}`, i]));
  const photos = new Map(rows("photos").map((p) => [p.id, p]));
  const want = new Map(); // photoId -> card ids
  for (const card of cards) {
    const p = idols.get(`${card.name}|${card.group ?? ""}`)?.photoId;
    if (p) want.set(p, [...(want.get(p) ?? []), card.id]);
  }
  const files = unzipSync(zip, { filter: (f) => /^photos\/[^/]+\/(1024|256|orig)$/.test(f.name) && want.has(f.name.split("/")[1]) });
  for (const [photoId, ids] of want) {
    const get = (size) => files[`photos/${photoId}/${size}`];
    const card = [get("256"), photos.get(photoId)?.sizes.orig?.type === "image/webp" ? get("orig") : null, get("1024")].find(isWebp);
    if (!card) continue;
    for (const id of ids) {
      writeFileSync(new URL(`${id}.webp`, out), card);
      small.push(id);
      if (isWebp(get("1024"))) { writeFileSync(new URL(`${id}-1024.webp`, out), get("1024")); big.push(id); }
    }
  }
  writeFileSync(marker, source);
} else {
  const seed = JSON.parse(readFileSync(new URL("seed/idols.json", root), "utf8"));
  const photoOf = new Map(seed.idols.map((i) => [`${i.name}|${i.girlGroup ?? ""}`, i.photoUrl]));
  for (const idol of cards) {
    const data = photoOf.get(`${idol.name}|${idol.group ?? ""}`)?.match(/^data:image\/webp;base64,(.+)$/)?.[1];
    if (!data) continue;
    writeFileSync(new URL(`${idol.id}.webp`, out), Buffer.from(data, "base64"));
    small.push(idol.id);
  }
}
writeFileSync(list, JSON.stringify({ small, big }));
console.log(`photos: ${small.length} of ${cards.length} (${big.length} big)`);
