// The header's world switch (spec §5): Sabung Idol or Career. Each world is its own database, so switching reloads.
// The shell is prerendered without localStorage: the stored world is read after hydration (server snapshot = Sabung Idol).
import { useSyncExternalStore } from "react";
import { currentWorld, switchWorld, type World } from "../../data/world";
import { Choice } from "../Choice";

const WORLDS = [{ id: "sabung", label: "Sabung Idol" }, { id: "career", label: "Career" }] as const;
const noChange = () => () => {};

export function WorldSwitch() {
  const world = useSyncExternalStore<World>(noChange, () => currentWorld(), () => "sabung");
  return <Choice label="World" value={world} options={WORLDS} onChange={(w) => w !== world && switchWorld(w)} />;
}
