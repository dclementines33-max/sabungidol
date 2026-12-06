// Esc closes only the top board layer (the last .sd.on-info on the page), so stacked layers close one at a time.
import { useEffect, useRef } from "react";

export function useLayerEsc(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      const layers = document.querySelectorAll(".sd.on-info");
      if (e.key === "Escape" && layers[layers.length - 1] === ref.current) onClose();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return ref;
}
