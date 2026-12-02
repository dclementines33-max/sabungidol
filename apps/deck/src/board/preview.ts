// What an action would do, before it is done (spec §7: the selected card's effect preview): it is applied to a copy
// (apply never changes its input) and the score change and knocked-out idols are read back.
import { type Action, apply, type GameState, scoreOf, type Side } from "@sabung/gwent";

export function previewOf(state: GameState, action: Action, you: Side, names: (id: string) => string, rival: string): string {
  const next = apply(state, action);
  const them: Side = you === "A" ? "B" : "A";
  const before = scoreOf(state), after = scoreOf(next);
  const delta = (s: Side) => after[s].total - before[s].total;
  const sign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
  const out = next.log.slice(state.log.length).flatMap((e) => (e.detail?.knockedOut as string[] | undefined) ?? []);
  const parts = [`Kamu ${sign(delta(you))}`, `${rival} ${sign(delta(them))}`];
  if (out.length) parts.push(`menyingkirkan ${out.map(names).join(", ")}`);
  return `${parts.join(" · ")} → ${after[you].total}–${after[them].total}`;
}
