import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TextAreaField, TextField } from "./FormField";

describe("FormField ref forwarding", () => {
  it("forwards ref to the underlying input of TextField", () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField ref={ref} label="Ссылка" defaultValue="https://example.test" readOnly />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toBe(screen.getByRole("textbox", { name: "Ссылка" }));
  });

  it("forwards ref to the underlying textarea of TextAreaField", () => {
    const ref = createRef<HTMLTextAreaElement>();
    render(<TextAreaField ref={ref} label="Готовый текст" defaultValue="body" readOnly />);
    expect(ref.current).toBeInstanceOf(HTMLTextAreaElement);
    expect(ref.current).toBe(screen.getByRole("textbox", { name: "Готовый текст" }));
  });
});
