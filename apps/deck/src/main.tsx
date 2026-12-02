// Sabung Deck Online: "/" = Home, "/r/<CODE>" = that room. A friend who opens a link first gives a name.
import "./styles.css"; // first: it sets the layer order (theme, base, components, utilities)
import { IdolSourceProvider } from "@sabung/ui";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "@web/components/gwent/sabungDeck.css";
import { deckIdolSource } from "./client/idolSource";
import { savedName, saveName, useRoom } from "./client/useRoom";
import { Home } from "./pages/Home";
import { RoomView } from "./pages/RoomView";

function Room({ code }: { code: string }) {
  const { conn, send } = useRoom(code);
  return <RoomView code={code} conn={conn} send={send} />;
}

function NameFirst({ code }: { code: string }) {
  const [name, setName] = useState(savedName);
  const [ready, setReady] = useState(!!savedName());
  if (ready) return <Room code={code} />;
  const go = () => { saveName(name.trim()); setReady(true); };
  return (
    <main className="sd on">
      <div className="on-grit" />
      <form className="on-state" onSubmit={(e) => { e.preventDefault(); if (name.trim()) go(); }}>
        <span className="sd-kick">Room {code}</span>
        <h1>A friend is waiting</h1>
        <label className="flex w-full max-w-[420px] flex-col gap-2"><span className="on-label">Your name</span>
          <input className="on-input" value={name} maxLength={24} autoComplete="nickname" autoFocus onChange={(e) => setName(e.target.value)} /></label>
        <button type="submit" className="sd-btn on-big" disabled={!name.trim()}><span>Enter the room</span></button>
      </form>
    </main>
  );
}

const code = location.pathname.match(/^\/r\/([A-Za-z]{6})\/?$/)?.[1]?.toUpperCase();
createRoot(document.getElementById("root")!).render(
  <StrictMode><IdolSourceProvider source={deckIdolSource}>{code ? <NameFirst code={code} /> : <Home />}</IdolSourceProvider></StrictMode>,
);
