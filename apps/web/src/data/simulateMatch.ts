// Simulate one of the player's matches with the normal engine (Before the match, Career Home), the rest of its round,
// then refresh every query.
import { playRestOfRound } from "./playRestOfRound";
import { engine, onProgress } from "./engineClient";
import { notify } from "./notices";
import { queryClient } from "./queryClient";

export async function simulateMatch(id: string) {
  try {
    await engine().playSeason({ kind: "ids", ids: [id] }, onProgress(() => {}));
    notify({ level: "success", message: "Match simulated" });
    await playRestOfRound(id);
  } catch (e) {
    notify({ level: "error", code: "E-PLAY-002", message: "The match wasn't simulated.", context: e instanceof Error ? e.message : String(e) });
  }
  await queryClient.invalidateQueries();
}
