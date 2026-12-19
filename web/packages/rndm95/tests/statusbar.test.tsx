import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { StatusBar95 } from "../src/statusbar";

test("status bars expose one live message and independently update additional segments", () => {
  const view = render(
    <StatusBar95
      parts={[
        { id: "message", text: "Ready." },
        { id: "size", text: "0 bytes" },
      ]}
    />,
  );
  expect(screen.getAllByRole("status")).toHaveLength(1);
  expect(screen.getByRole("status").textContent).toBe("Ready.");
  view.rerender(
    <StatusBar95
      parts={[
        { id: "message", text: "Read complete." },
        { id: "size", text: "24 bytes" },
      ]}
    />,
  );
  expect(screen.getByRole("status").textContent).toBe("Read complete.");
  expect(screen.getByText("24 bytes").tagName).toBe("SPAN");
});
