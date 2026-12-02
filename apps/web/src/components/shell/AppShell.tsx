// The frame around every screen (agreed shell, Fase 1 step 7): skip link, rail, header, content, bottom bar,
// plus the notification layers (PRD §14.1): pinned warnings/errors, toasts, blocker dialog.
import { BlockerDialog, EmptyState, Toasts } from "@sabung/ui";
import { Link, useLocation } from "@tanstack/react-router";
import { Cards } from "@sabung/ui/icons";
import { type ReactNode, useEffect, useState } from "react";
import { trackLastAction } from "../../data/errorReport";
import { useNotices } from "../../data/notices";
import { useRememberedFlag } from "../../data/rememberedFlag";
import { useWorld } from "../../data/useWorld";
import { startDefaultData } from "../../data/startDefaultData";
import { startNotifications } from "../../data/startNotifications";
import { BottomBar } from "./BottomBar";
import { CommandPalette } from "./CommandPalette";
import { Header } from "./Header";
import { NavRail } from "./NavRail";
import { NOT_IN_CAREER } from "./nav";
import { DatabaseResetOffer } from "./DatabaseResetOffer";
import { replayEarlyInput } from "./earlyInput";
import { PinnedNotices } from "./PinnedNotices";
import { SimTimeline } from "../play/SimTimeline";
import { GrandFinalCelebration } from "../play/GrandFinalCelebration";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useRememberedFlag("sabung.railCollapsed");
  const toasts = useNotices((s) => s.toasts);
  const dismissToast = useNotices((s) => s.dismissToast);
  const blocker = useNotices((s) => s.blocker);
  const closeBlocker = useNotices((s) => s.closeBlocker);
  const markRead = useNotices((s) => s.markRead);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const world = useWorld();
  const { pathname } = useLocation();
  const hidden = world === "career" && NOT_IN_CAREER.has(pathname.replace(/\/$/, ""));
  useEffect(startNotifications, []);
  useEffect(trackLastAction, []);
  useEffect(startDefaultData, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); // the browser's own Ctrl+K would focus its address bar
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => replayEarlyInput(() => setPaletteOpen(true)), []);
  const openPalette = () => setPaletteOpen(true);
  const runCommand = (command: string) => {
    if (command === "toggle-rail") setCollapsed(!collapsed);
    else if (command === "mark-read") markRead();
  };
  return (
    <>
      <a
        href="#content"
        className="sr-only rounded-control bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        Skip to content
      </a>
      <div className="flex min-h-dvh">
        <NavRail collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header onSearch={openPalette} />
          <main id="content" tabIndex={-1} className="min-w-0 flex-1 overflow-x-clip px-4 pt-4 pb-24 focus:outline-none sm:pb-8 md:px-8">
            <PinnedNotices />
            <DatabaseResetOffer />
            {hidden
              ? <EmptyState icon={Cards} title="Not in the Career world" description="This panel belongs to Sabung Idol. Switch worlds in the header to open it." action={<Link to="/" className="text-sm text-accent-bright underline underline-offset-4">Back to your career</Link>} />
              : children}
          </main>
        </div>
      </div>
      <BottomBar onSearch={openPalette} />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} onCommand={runCommand} />
      <Toasts notices={toasts} onDismiss={dismissToast} />
      <BlockerDialog notice={blocker} onClose={closeBlocker} />
      <SimTimeline />
      <GrandFinalCelebration />
    </>
  );
}
