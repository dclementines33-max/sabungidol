// Home (mockup Online.html, sheet 1): your name, Make a room, or join with a friend's code. Two leaders crash into a VS.
import { IdolPhoto } from "@sabung/ui";
import { useState } from "react";
import { savedName, saveName } from "../client/useRoom";
import { POOL } from "../shared/pool";
import "../online.css";

const face = (name: string) => POOL.leaders.find((l) => l.name.includes(name))?.idolId;
const RED = face("Karina");
const BLUE = face("Wonyoung");

export function Home() {
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const make = async () => {
    saveName(name.trim());
    setBusy(true);
    const res = await fetch("/api/rooms", { method: "POST" }).catch(() => null);
    if (!res?.ok) { setBusy(false); return setError("Could not make a room. Check your connection and try again."); }
    location.assign(`/r/${((await res.json()) as { code: string }).code}`);
  };
  const join = () => { if (name.trim()) saveName(name.trim()); location.assign(`/r/${code}`); };

  return (
    <main className="sd on">
      <div className="on-grit" />
      <div className="on-home-art" aria-hidden="true">
        {RED && <div className="on-duo red"><IdolPhoto idolId={RED} size={1024} className="" /></div>}
        {BLUE && <div className="on-duo blue"><IdolPhoto idolId={BLUE} size={1024} className="" /></div>}
        <span className="on-vs">VS</span>
      </div>
      <div className="on-home-main">
        <div className="flex flex-col gap-5">
          <span className="sd-kick">Sabung Deck</span>
          <h1 className="on-huge">Bring<br />a friend</h1>
          <p className="on-say">Make a room, send the link, and play a full Sabung Deck series against each other. Your hand stays yours: neither of you can see the other's cards.</p>
        </div>
        <label className="flex max-w-[420px] flex-col gap-2"><span className="on-label">Your name</span>
          <input className="on-input" value={name} maxLength={24} autoComplete="nickname" onChange={(e) => setName(e.target.value)} /></label>
        <button type="button" className="sd-btn on-big self-start" disabled={!name.trim() || busy} onClick={make}><span>Make a room</span></button>
        {error && <p role="alert" className="on-say" style={{ color: "var(--hot)" }}>{error}</p>}
        <div className="h-px max-w-[760px] bg-[linear-gradient(90deg,var(--text2),transparent)]" />
        <div className="flex flex-wrap items-end gap-6">
          <label className="flex flex-col gap-3"><span className="on-label">Got a code from a friend?</span>
            <input className="on-input on-code" value={code} maxLength={6} autoComplete="off" spellCheck={false}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))} onKeyDown={(e) => { if (e.key === "Enter" && code.length === 6) join(); }} /></label>
          <button type="button" className="sd-btn on-big on-line" disabled={code.length !== 6} onClick={join}><span>Join</span></button>
        </div>
      </div>
    </main>
  );
}
