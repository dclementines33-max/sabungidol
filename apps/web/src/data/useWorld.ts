// The world the page shows, read after hydration: the shell is prerendered without localStorage (server snapshot = Sabung Idol).
import { useSyncExternalStore } from "react";
import { currentWorld, type World } from "./world";

const noChange = () => () => {};
export const useWorld = () => useSyncExternalStore<World>(noChange, () => currentWorld(), () => "sabung");
