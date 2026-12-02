// The rival strip at the top of the phone board (mockup Phone.html): portrait, name and cards in hand, and
// a lightstick per game needed. Wide screens show all this in the left panel instead.
import { seriesTarget } from "@sabung/engine";
import type { GameState, Side } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import { silhouette } from "./deckIcons";

export function PhoneStrip({ state, side, name, face }: { state: GameState; side: Side; name: string; face?: string | null }) {
  const won = state.games.filter((g) => g === side).length;
  return (
    <div className="relative flex h-14 items-center gap-2.5 px-3 md:hidden">
      <span className="sd-portrait h-11 w-9 shrink-0" style={{ clipPath: "polygon(12% 0, 100% 0, 88% 100%, 0 100%)", boxShadow: "inset 0 0 0 2px var(--cool)" }}>{face ? <IdolPhoto idolId={face} size={256} className="" /> : silhouette()}</span>
      <div className="flex min-w-0 flex-col gap-0.5"><b className="truncate text-[13px] uppercase">{name}</b><span className="sd-cap text-[10px]">{state.sides[side].hand.length} kartu</span></div>
      <div aria-hidden="true" className="ml-auto flex gap-1">{Array.from({ length: seriesTarget(state.bestOf) }, (_, i) => <span key={i} className={`sd-pip ${i < won ? "on cool" : ""}`} style={{ height: 20, width: 7 }} />)}</div>
    </div>
  );
}
