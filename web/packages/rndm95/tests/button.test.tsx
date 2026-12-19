import { fireEvent, render, screen } from "@testing-library/react";
import type { ButtonHTMLAttributes, ComponentType } from "react";
import { expect, test, vi } from "vitest";
import * as library from "../src/index";

test("a labeled button activates from native input and disabled buttons cannot activate", () => {
  const controls = library as unknown as Record<
    string,
    ComponentType<ButtonHTMLAttributes<HTMLButtonElement>>
  >;
  expect(controls.Button95, "Button95 is not implemented yet").toBeTypeOf(
    "function",
  );
  const Button = controls.Button95;
  if (!Button) throw new Error("Button95 missing");
  const action = vi.fn();
  render(
    <>
      <Button onClick={action}>Apply</Button>
      <Button disabled onClick={action}>
        Unavailable
      </Button>
    </>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  fireEvent.click(screen.getByRole("button", { name: "Unavailable" }));
  expect(action).toHaveBeenCalledTimes(1);
  expect(
    screen.getByRole("button", { name: "Apply" }).getAttribute("type"),
  ).toBe("button");
});
