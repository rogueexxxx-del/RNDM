import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Dialog95 } from "../src/dialog";

test("custom dialog actions replace the default OK button", () => {
  render(
    <Dialog95
      open={false}
      title="Open file"
      onClose={() => {}}
      actions={<button type="button">Open</button>}
    >
      Choose a local file.
    </Dialog95>,
  );
  expect(screen.queryByText("OK")).toBeNull();
  expect(screen.getByText("Open").tagName).toBe("BUTTON");
});
