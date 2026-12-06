// The Gelanggang on the whole screen as a dialog (the Marble Race's RaceDialog pattern: focus, Esc and a screen-reader
// title stay right). The board and @sabung/gwent load only when a game opens; a new `run` deals a fresh series.
import * as Dialog from "@radix-ui/react-dialog";
import { Suspense, lazy } from "react";
import type { StageProps } from "./GwentStage";

const GwentStage = lazy(() => import("./GwentStage"));

export function GwentDialog({ open, onOpenChange, label, run, stage }: {
  open: boolean; onOpenChange: (open: boolean) => void; label: string; run: number; stage: Omit<StageProps, "onLeave"> | null;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-50"
          onEscapeKeyDown={(e) => { if (document.querySelector(".sd.on-info")) e.preventDefault(); }}>{/* Esc closes an open layer, not the game */}
          <Dialog.Title className="sr-only">{label}</Dialog.Title>
          {open && stage && (
            <Suspense fallback={<p className="score fixed inset-0 m-0 grid place-items-center bg-bg-base text-xl">Setting up the Gelanggang…</p>}>
              <GwentStage key={run} {...stage} onLeave={() => onOpenChange(false)} />
            </Suspense>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
