// @vitest-environment jsdom
import { IdolSourceProvider } from "@sabung/ui";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { deckIdolSource } from "../client/idolSource";
import { Home } from "./Home";

afterEach(cleanup);
const show = () => render(<IdolSourceProvider source={deckIdolSource}><Home /></IdolSourceProvider>);

it("joins only with a full 6-letter code, in capitals", () => {
  show();
  const join = screen.getByRole("button", { name: "Join" }) as HTMLButtonElement;
  const code = screen.getByLabelText("Got a code from a friend?") as HTMLInputElement;
  fireEvent.change(code, { target: { value: "kxr" } });
  expect([code.value, join.disabled]).toEqual(["KXR", true]);
  fireEvent.change(code, { target: { value: "kxrmta" } });
  expect(join.disabled).toBe(false);
});

it("needs a name to make a room", () => {
  show();
  const make = screen.getByRole("button", { name: "Make a room" }) as HTMLButtonElement;
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "  " } });
  expect(make.disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Dani" } });
  expect(make.disabled).toBe(false);
});
