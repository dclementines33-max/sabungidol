// The cards of the online game: the same idols as the Gwent engine's fixture (287 idols from the 21 Nov backup).
import { buildCardPool, type IdolIn } from "@sabung/gwent";
import fixture from "../../../../packages/gwent/src/cards/fixtureIdols.json";

export const POOL = buildCardPool(fixture as IdolIn[]);
