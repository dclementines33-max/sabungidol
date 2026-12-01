// The page's typed handle on the Worker's one career entry (Comlink drops the generic return type on the way).
import type { CareerCall, CareerResults } from "./careerCall";
import { engine } from "./engineClient";

export const career = <C extends CareerCall>(call: C, database?: string) => engine(database).career(call) as Promise<CareerResults[C["kind"]]>;
