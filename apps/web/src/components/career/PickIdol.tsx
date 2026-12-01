// Pick or create your idol (spec §5, mockup PickIdol): an idol of the Sabung Idol world (she keeps her league; one in no
// league picks one) or your own custom idol, who replaces the lowest-rated idol of the league you pick. The setup is read
// from the Sabung Idol world's database and copied into the empty Career database.
import { D1_LEAGUES, D2_LEAGUES } from "@sabung/shared";
import { Button } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Choice } from "../Choice";
import { career } from "../../data/careerClient";
import type { PlayerChoice } from "../../data/careerWorld";
import { engine } from "../../data/engineClient";
import { queryClient } from "../../data/queryClient";
import { MAIN_DATABASE } from "../../data/storageChoice";

const FIELD = "mt-1 block rounded-none border-0 border-b-2 border-border-strong bg-surface/70 px-2 py-2 text-text-primary";
const LEAGUES = [...D1_LEAGUES, ...D2_LEAGUES];

const KINDS = [{ id: "existing", label: "Use an existing idol" }, { id: "custom", label: "Create your own" }] as const;

export function PickIdol({ onStarted }: { onStarted?: () => void }) {
  const { data: idols = [] } = useQuery({ queryKey: ["sabung-world-idols"], queryFn: () => engine(MAIN_DATABASE).listIdols() });
  const [kind, setKind] = useState<"existing" | "custom">("existing");
  const [idolId, setIdolId] = useState("");
  const [league, setLeague] = useState("");
  const [custom, setCustom] = useState({ name: "", groupName: "", role: "", nationality: "", rating: "75" });
  const [photo, setPhoto] = useState<File | undefined>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (key: keyof typeof custom, label: string, type = "text") => (
    <label className="text-sm">{label}<input type={type} min={45} max={98} className={FIELD} value={custom[key]} onChange={(e) => setCustom({ ...custom, [key]: e.target.value })} /></label>
  );
  const start = async () => {
    setBusy(true);
    setError("");
    const player: PlayerChoice = kind === "existing"
      ? { kind, idolId, league: league || undefined }
      : { kind, name: custom.name, groupName: custom.groupName || null, role: custom.role, nationality: custom.nationality || null, rating: Number(custom.rating), league, photo };
    try {
      const tables = await career({ kind: "source" }, MAIN_DATABASE);
      await career({ kind: "start", tables, player });
      await queryClient.invalidateQueries();
      onStarted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  };
  return (
    <section className="space-y-4" aria-labelledby="start-career">
      <h2 id="start-career" className="section-title m-0">Who do you play as?</h2>
      <Choice label="Your idol" value={kind} options={KINDS} onChange={setKind} />
      {kind === "existing" ? (
        <label className="text-sm">Idol
          <select className={FIELD} value={idolId} onChange={(e) => setIdolId(e.target.value)}>
            <option value="">Pick an idol…</option>
            {idols.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.groupName ?? "Soloist"})</option>)}
          </select>
        </label>
      ) : (
        <div className="flex flex-wrap gap-4">{field("name", "Name")}{field("groupName", "Group (empty = soloist)")}{field("role", "Position")}{field("nationality", "Nationality (e.g. KR)")}{field("rating", "Rating (45–98)", "number")}
          <label className="text-sm">Photo (optional)<input type="file" accept="image/*" className={FIELD} onChange={(e) => setPhoto(e.target.files?.[0])} /></label>
        </div>
      )}
      <label className="text-sm">League {kind === "existing" ? "(only if she is in no league)" : ""}
        <select className={FIELD} value={league} onChange={(e) => setLeague(e.target.value)}>
          <option value="">—</option>
          {LEAGUES.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <Button variant="primary" onClick={start} disabled={busy}>Start career</Button>
    </section>
  );
}
