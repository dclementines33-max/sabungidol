// Pick or create your idol (spec §5), built like the mockup (design/mockups/sabung-deck/PickIdol.html) but with Sabung Idol cards: an idol of the
// Sabung Idol world (she keeps her league; one in no league picks one) or your own custom idol, who replaces the
// lowest-rated idol of the league you pick; a live preview card on the right. The setup is read from the Sabung Idol
// world's database and copied into the empty Career database.
import { D1_LEAGUES, D2_LEAGUES } from "@sabung/shared";
import { IdolCardFace, useGalleryPhoto } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { career } from "../../data/careerClient";
import type { PlayerChoice } from "../../data/careerWorld";
import { engine } from "../../data/engineClient";
import { queryClient } from "../../data/queryClient";
import { MAIN_DATABASE } from "../../data/storageChoice";
import { silhouette } from "../gwent/deckIcons";
import "../gwent/sabungDeck.css";

const FIELD = "mt-1.5 block h-[46px] w-full border-0 bg-[var(--surface)] px-3.5 text-[15px] font-semibold text-[var(--text)] shadow-[inset_0_-2px_0_var(--steel)]";
const LABEL = "flex flex-col text-[10px] font-extrabold tracking-[.18em] text-[var(--text2)] uppercase";
const LEAGUES = [...D1_LEAGUES, ...D2_LEAGUES];
const KINDS = [{ id: "existing", label: "Use an existing idol" }, { id: "custom", label: "Create your own" }] as const;
// The Sabung Idol world idols are not in the (still empty) Career database, so photos go by photo id, not IdolPhoto.
function Face({ photoId }: { photoId: string | null }) {
  const src = useGalleryPhoto(photoId ?? "", 256);
  return src ? <img src={src} alt="" className="h-full w-full object-cover" /> : silhouette();
}
// The photo inside a Sabung Idol card (idol cards outside the Gwent game use the Sabung Idol card; user, 2026-12-02).
const ART = "absolute inset-0 [&_img]:h-full [&_img]:w-full [&_img]:object-cover";

export function PickIdol({ onStarted }: { onStarted?: () => void }) {
  const { data: idols = [] } = useQuery({ queryKey: ["sabung-world-idols"], queryFn: () => engine(MAIN_DATABASE).listIdols() });
  const [kind, setKind] = useState<"existing" | "custom">("existing");
  const [idolId, setIdolId] = useState("");
  const [league, setLeague] = useState("");
  const [custom, setCustom] = useState({ name: "", groupName: "", role: "", nationality: "", rating: "75" });
  const [photo, setPhoto] = useState<File | undefined>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : null), [photo]);
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);
  const field = (key: keyof typeof custom, label: string, type = "text") => (
    <label className={LABEL}>{label}<input type={type} min={45} max={98} className={FIELD} value={custom[key]} onChange={(e) => setCustom({ ...custom, [key]: e.target.value })} /></label>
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
  const picked = idols.find((i) => i.id === idolId);
  const stars = useMemo(() => [...idols].sort((a, b) => b.rating - a.rating).slice(0, 6), [idols]);
  const rating = kind === "existing" ? picked?.rating ?? 75 : Number(custom.rating) || 75;
  const name = kind === "existing" ? picked?.name ?? "Pick an idol" : custom.name || "Your idol";
  return (
    <section aria-labelledby="start-career" className="sd sd-stage grid gap-[60px] px-4 py-8 md:px-[72px] md:py-12 lg:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex min-w-0 flex-col gap-[22px]">
        <span className="sd-kick">New career</span>
        <h2 id="start-career" className="m-0 text-[clamp(36px,5vw,60px)] leading-[.95] font-black uppercase [font-stretch:125%]">Who do you play as?</h2>
        <div role="group" aria-label="Your idol" className="flex flex-wrap gap-1.5">
          {KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} className={`sd-btn small ${kind === k.id ? "" : "ghost"}`}><span>{k.label}</span></button>)}
        </div>
        <div className="grid max-w-[760px] gap-x-6 gap-y-[18px] sm:grid-cols-2">
          {kind === "existing" ? (
            <label className={`${LABEL} sm:col-span-2`}>Idol
              <select className={FIELD} value={idolId} onChange={(e) => setIdolId(e.target.value)}>
                <option value="">Pick an idol…</option>
                {idols.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.groupName ?? "Soloist"})</option>)}
              </select>
            </label>
          ) : (<>
            {field("name", "Name")}{field("groupName", "Group (empty = soloist)")}{field("role", "Position")}{field("nationality", "Nationality (e.g. KR)")}{field("rating", "Rating (45–98)", "number")}
            <label className={LABEL}>Photo (optional)<input type="file" accept="image/*" className={`${FIELD} pt-3`} onChange={(e) => setPhoto(e.target.files?.[0])} /></label>
          </>)}
          <label className={`${LABEL} sm:col-span-2`}>League {kind === "existing" ? "(only if she is in no league)" : ""}
            <select className={FIELD} value={league} onChange={(e) => setLeague(e.target.value)}>
              <option value="">—</option>
              {LEAGUES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
        </div>
        {stars.length > 0 && (
          <div className="mt-auto flex flex-col gap-2.5">
            <span className="sd-kick" style={{ color: "var(--text2)" }}>Or play as an idol already in the database</span>
            <div className="flex flex-wrap gap-3">
              {stars.map((i) => (
                <button key={i.id} type="button" aria-pressed={kind === "existing" && idolId === i.id} onClick={() => { setKind("existing"); setIdolId(i.id); }}
                  className={`cursor-pointer border-0 bg-transparent p-0 transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)] ${kind === "existing" && idolId === i.id ? "-translate-y-2 drop-shadow-[0_0_18px_var(--hot)]" : ""}`}>
                  <IdolCardFace idol={i} className="w-[124px]" photo={<span className={ART}><Face photoId={i.photoId} /></span>} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-col items-center gap-[22px] pt-[30px]">
        <span className="sd-kick self-start">Live preview</span>
        <div aria-hidden="true">
          <IdolCardFace className="w-[300px]"
            idol={kind === "existing" && picked ? picked : { name, groupName: custom.groupName || null, rating, nationality: custom.nationality.length === 2 ? custom.nationality.toUpperCase() : null }}
            photo={<span className={ART}>{kind === "existing" && picked ? <Face photoId={picked.photoId} /> : photoUrl ? <img src={photoUrl} alt="" /> : silhouette()}</span>} />
        </div>
        <div className="sd-panel flex w-full flex-col gap-1.5 px-4 py-3.5">
          <span className="text-[10px] font-extrabold tracking-[.18em] text-[var(--text2)]">STARTS IN</span>
          <span className="font-extrabold">{league ? (kind === "custom" ? `${league}, replacing its lowest-rated idol` : `${league}, if she is in no league yet`) : kind === "existing" ? "Her own league" : "Pick a league"}</span>
        </div>
        {error && <p role="alert" className="m-0 text-[var(--hot)]">{error}</p>}
        <button type="button" className="sd-btn w-full" onClick={start} disabled={busy}><span>Start career</span></button>
      </div>
    </section>
  );
}
