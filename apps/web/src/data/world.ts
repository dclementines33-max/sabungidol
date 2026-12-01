// Which world the app shows (spec §5): Sabung Idol (the main database) or Career (its own database).
// Remembered per browser; switching reloads, because a Worker holds one database for its whole life.
import { CAREER_DATABASE, MAIN_DATABASE } from "./storageChoice";

export type World = "sabung" | "career";
export const WORLD_KEY = "sabung-world";

export function currentWorld(storage: Storage | undefined = globalThis.localStorage): World {
  try {
    return storage?.getItem(WORLD_KEY) === "career" ? "career" : "sabung";
  } catch {
    return "sabung"; // storage blocked: the normal world
  }
}

export const currentDatabase = (storage?: Storage) => (currentWorld(storage) === "career" ? CAREER_DATABASE : MAIN_DATABASE);

export function switchWorld(world: World): void {
  localStorage.setItem(WORLD_KEY, world);
  location.reload();
}
