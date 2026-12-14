import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ClipboardField } from "@/components/ClipboardField";

afterEach(cleanup);

describe("ClipboardField", () => {
  it("hides image markdown from the text field and preserves it when editing text", () => {
    const imageMarkdown = "![Pasted image](data:image/png;base64,abc123)";
    const onChange = vi.fn();

    render(
      <ClipboardField
        label="Note"
        value={`Before ${imageMarkdown} after`}
        onChange={onChange}
        multiline
      />,
    );

    const textField = screen.getByRole("textbox", { name: "Note" });
    expect(textField).toHaveValue("Before  after");
    expect(screen.getByRole("img", { name: "Pasted image" })).toHaveAttribute(
      "src",
      "data:image/png;base64,abc123",
    );

    fireEvent.change(textField, { target: { value: "Updated note" } });

    expect(onChange).toHaveBeenCalledWith(`Updated note${imageMarkdown}`);
  });
});
