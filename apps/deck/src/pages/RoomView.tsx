// One room, by what its connection says: not found / full, the setup before the series, or the board. The board is the
// Sabung Idol Gwent stage driven by the room (useOnlineSession); a rematch goes back to the setup.
import type { Side } from "@sabung/gwent";
import GwentStage from "@web/components/gwent/GwentStage";
import { useOnlineSession } from "../client/useOnlineSession";
import type { RoomConn } from "../client/useRoom";
import type { ClientMsg } from "../shared/protocol";
import { Setup } from "./Setup";
import "../online.css";

function Message({ code, title, text }: { code: string; title: string; text: string }) {
  return (
    <main className="sd on">
      <div className="on-grit" />
      <div className="on-state">
        <span className="sd-kick" style={{ color: "var(--gold)" }}>Room {code}</span>
        <h1>{title}</h1>
        <p className="on-say">{text}</p>
        <a className="sd-btn" href="/"><span>Make a new room</span></a>
      </div>
    </main>
  );
}

export function RoomView({ code, conn, send }: { code: string; conn: RoomConn; send: (m: ClientMsg) => void }) {
  if (conn.status === "notFound") return <Message code={code} title="Room not found" text="Check the code with your friend. A room closes after 24 hours without a move." />;
  if (conn.status === "full") return <Message code={code} title="Room full" text="Two players are already in this room. Make your own room and send its link." />;
  const room = conn.room;
  if (!room) return <main className="sd on"><div className="on-state"><p className="on-status" role="status"><span className="on-pulse" />Opening room {code}…</p></div></main>;
  const error = conn.error && <p role="alert" className="on-banner" style={{ top: "auto", bottom: 18 }}><span className="on-say">{conn.error}</span></p>;
  if (!room.game) return <>{<Setup key={room.seat} code={code} room={room} send={send} />}{error}</>;

  const you: Side = room.seat;
  const friend: Side = you === "A" ? "B" : "A";
  const friendName = room.names[friend] ?? "Your friend";
  return (
    <>
      <GwentStage start={room.game} you={you} names={{ you: room.names[you] ?? "You", ai: friendName }}
        useSession={(p) => useOnlineSession({ send }, p.start, p.you)}
        endActions={() => <button type="button" className="sd-btn" onClick={() => send({ t: "rematch" })}><span>Rematch</span></button>}
        onLeave={() => location.assign("/")} />
      {room.game.phase !== "over" && !room.online.includes(friend) && (
        <div className="sd on-banner" role="status"><span className="sd-kick">Game {room.game.games.length + 1} of {room.game.bestOf}</span><b>{friendName} dropped out</b><span className="on-say">The game is paused where it was. It goes on as soon as {friendName} opens the link again.</span></div>
      )}
      {conn.status === "connecting" && <div className="sd on-banner" role="status"><b>Reconnecting…</b></div>}
      {error}
    </>
  );
}
