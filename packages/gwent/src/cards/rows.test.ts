import { expect, test } from "vitest";
import { rowsOf } from "./rows";

test("rows from role", () => {
  expect(rowsOf("Main Dancer, Lead Rapper, Vocalist")).toEqual(["dance"]); // Main wins
  expect(rowsOf("Lead Vocalist, Dancer")).toEqual(["vocal"]); // else the first
  expect(rowsOf("Main Rapper, Lead Vocalist")).toEqual(["rap"]);
  expect(rowsOf("Vocalist, Visual, Maknae")).toEqual(["vocal"]);
  expect(rowsOf("Visual, Center")).toEqual(["vocal", "dance"]); // All-rounder
  expect(rowsOf("No official position")).toEqual(["vocal", "dance"]);
  expect(rowsOf(null)).toEqual(["vocal", "dance"]);
  expect(rowsOf("Guitarist")).toEqual(["rap"]); // band roles → Rap (Claude's call)
});
