// The header's world switch (spec §5): Sabung Idol or Career. Each world is its own database, so switching reloads.
import { currentWorld, switchWorld } from "../../data/world";
import { Choice } from "../Choice";

const WORLDS = [{ id: "sabung", label: "Sabung Idol" }, { id: "career", label: "Career" }] as const;

export function WorldSwitch() {
  const world = currentWorld();
  return <Choice label="World" value={world} options={WORLDS} onChange={(w) => w !== world && switchWorld(w)} />;
}
