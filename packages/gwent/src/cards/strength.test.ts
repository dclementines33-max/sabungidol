import { expect, test } from "vitest";
import { strengthOf } from "./strength";

test("strength by tier", () => {
  expect([100, 96, 95, 90, 89, 87, 86, 83, 82, 79, 78, 75, 74, 70, 69, 65, 64, 60, 59, 55, 54, 48].map((r) => strengthOf(r, false)))
    .toEqual([15, 11, 10, 10, 9, 9, 8, 8, 7, 7, 6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1]);
});
test("heroes are at least 10", () => {
  expect(strengthOf(85, true)).toBe(10);
  expect(strengthOf(98, true)).toBe(13);
});
