// The Career world never gets the default idols, a Season 1 of its own or cloud sync (spec §5): a career starts from
// a copy of the normal world instead.
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const api = new Proxy({}, { get: (_t, name: string) => (...args: unknown[]) => { calls.push(name); return Promise.resolve(name === "integrityCheck" ? [] : args.length ? null : null); } });
vi.mock("./engineClient", () => ({ engine: () => api }));
vi.mock("./world", () => ({ currentWorld: () => "career" }));

describe("start-up in the Career world", () => {
  beforeEach(() => { calls.length = 0; vi.stubGlobal("Worker", class {}); });
  it("loads no default data, makes no season and starts no cloud sync", { timeout: 30_000 }, async () => {
    const { startDefaultData } = await import("./startDefaultData");
    startDefaultData();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).not.toContain("loadDefaultData");
    expect(calls).not.toContain("ensureFirstSeason");
    expect(calls).not.toContain("cloudSync");
    expect(calls).toEqual(expect.arrayContaining(["backupDue", "integrityCheck"]));
  });
});
