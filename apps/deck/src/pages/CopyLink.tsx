// Copies the room's link (this page's address) for sending to a friend.
import { useState } from "react";

export function CopyLink() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.href); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* no clipboard: the link is on screen */ }
  };
  return <button type="button" className="sd-btn self-start" onClick={copy} aria-label="Salin link"><span>{done ? "Tersalin" : "Salin link"}</span></button>;
}
