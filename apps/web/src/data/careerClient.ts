// The page's typed handle on the Worker's one career entry (Comlink drops the generic return type on the way).
import type { CareerCall, CareerResults } from "./careerCall";
import { engine } from "./engineClient";

export const career = <C extends CareerCall>(call: C, database?: string) => engine(database).career(call) as Promise<CareerResults[C["kind"]]>;

// The career row's query key (Career Home, the match dialog, Before the match).
export const CAREER_STATE = ["career-state"] as const;
