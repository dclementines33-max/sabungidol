import { describe, expect, it } from "vitest";
import { photoHomes } from "./photoFiles";

describe("where photo files are found (spec §5: the career reads the normal world's photos, never copies them)", () => {
  it("career: its own folder first, then the normal one; any other database: only its own", () => {
    expect(photoHomes("sabung-career")).toEqual(["sabung-career", "sabung-idol"]);
    expect(photoHomes("sabung-idol")).toEqual(["sabung-idol"]);
    expect(photoHomes("check-db")).toEqual(["check-db"]);
  });
});
