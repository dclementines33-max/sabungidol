// The header's world switch (spec §5): Sabung Idol or Career. Each world is its own database, so switching reloads.
// The shell is prerendered without localStorage: the stored world is read after hydration (server snapshot = Sabung Idol).
import { useWorld } from "../../data/useWorld";
import { switchWorld } from "../../data/world";
import { Choice } from "../Choice";

const WORLDS = [{ id: "sabung", label: "Sabung Idol" }, { id: "career", label: "Career" }] as const;

export function WorldSwitch() {
  const world = useWorld();
  return <Choice label="World" value={world} options={WORLDS} onChange={(w) => w !== world && switchWorld(w)} />;
}
