/**
 * @vitest-environment jsdom
 */
import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { blankCardFields } from "@/lib/partner-supplier-card/form";
import type { SupplierCardFormFields } from "@/lib/partner-supplier-card/types";
import * as catalogUpload from "@/lib/catalog-image-upload";
import { SupplierCardPreview } from "./SupplierCardPreview";
import { SupplierCardSection } from "./SupplierCardSection";

function Harness({
  initial,
  onChange,
}: {
  initial?: Partial<SupplierCardFormFields>;
  onChange?: (next: SupplierCardFormFields) => void;
}) {
  const [value, setValue] = useState<SupplierCardFormFields>({
    ...blankCardFields(),
    supplierDisplayName: "Тандор",
    supplierCity: "Краснодар",
    ...initial,
  });

  return (
    <>
      <SupplierCardSection
        value={value}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
        onCopyFromProfile={() => undefined}
      />
      <SupplierCardPreview form={{ ...value, categories: ["doors"], supplierRole: "regional" }} />
    </>
  );
}

function fileInput() {
  return screen.getByTestId("pc-sme-logo-input") as HTMLInputElement;
}

function pngFile(name = "logo.png") {
  return new File([new Uint8Array([137, 80, 78, 71])], name, { type: "image/png" });
}

describe("SupplierCardSection supplier logo upload", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("opens file input from Приложить and stores uploaded URL in supplierLogoUrl", async () => {
    const ui = userEvent.setup();
    const uploadSpy = vi.spyOn(catalogUpload, "uploadCatalogImage").mockResolvedValue({
      ok: true,
      url: "https://cdn.example.ru/supplier-logo-uploaded.png",
    });
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    expect(screen.getByTestId("pc-sme-logo-thumb")).toHaveTextContent("Т");
    expect(screen.getByTestId("pc-me-preview").querySelector("img")).toBeNull();

    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => undefined);
    await ui.click(screen.getByTestId("pc-sme-logo-btn"));
    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();

    fireEvent.change(fileInput(), { target: { files: [pngFile()] } });
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          supplierLogoUrl: "https://cdn.example.ru/supplier-logo-uploaded.png",
        }),
      ),
    );
    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Заменить" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Убрать" })).toBeInTheDocument();
    expect(screen.getByTestId("pc-sme-logo-thumb").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.ru/supplier-logo-uploaded.png",
    );
    expect(screen.getByTestId("pc-me-preview").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.ru/supplier-logo-uploaded.png",
    );
  });

  it("shows validation error for wrong file type without calling upload", async () => {
    const uploadSpy = vi.spyOn(catalogUpload, "uploadCatalogImage");
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.change(fileInput(), {
      target: { files: [new File(["not-an-image"], "notes.txt", { type: "text/plain" })] },
    });

    await waitFor(() =>
      expect(screen.getByTestId("pc-sme-logo-error")).toHaveTextContent(
        "Выберите изображение (JPG, PNG, WEBP, HEIC)",
      ),
    );
    expect(uploadSpy).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows validation error for oversized file without calling upload", async () => {
    const uploadSpy = vi.spyOn(catalogUpload, "uploadCatalogImage");
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    const big = new File([new Uint8Array(11 * 1024 * 1024)], "big.png", { type: "image/png" });
    fireEvent.change(fileInput(), { target: { files: [big] } });

    await waitFor(() =>
      expect(screen.getByTestId("pc-sme-logo-error")).toHaveTextContent(
        "Файл слишком большой (макс. 10 МБ)",
      ),
    );
    expect(uploadSpy).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("shows server 503 error under the button and keeps previous logo", async () => {
    vi.spyOn(catalogUpload, "uploadCatalogImage").mockResolvedValue({
      ok: false,
      status: 503,
      error: "Хранилище временно недоступно. Попробуйте позже.",
    });
    const onChange = vi.fn();
    render(
      <Harness
        initial={{ supplierLogoUrl: "https://cdn.example.ru/previous-logo.png" }}
        onChange={onChange}
      />,
    );

    expect(screen.getByTestId("pc-sme-logo-thumb").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.ru/previous-logo.png",
    );

    fireEvent.change(fileInput(), { target: { files: [pngFile("retry.png")] } });
    await waitFor(() =>
      expect(screen.getByTestId("pc-sme-logo-error")).toHaveTextContent(
        "Хранилище временно недоступно. Попробуйте позже.",
      ),
    );
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("pc-sme-logo-thumb").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.ru/previous-logo.png",
    );
  });

  it("replaces logo URL and clears logo on Убрать", async () => {
    const ui = userEvent.setup();
    vi.spyOn(catalogUpload, "uploadCatalogImage").mockResolvedValue({
      ok: true,
      url: "https://cdn.example.ru/supplier-logo-new.png",
    });
    const onChange = vi.fn();
    render(
      <Harness
        initial={{ supplierLogoUrl: "https://cdn.example.ru/supplier-logo-old.png" }}
        onChange={onChange}
      />,
    );

    expect(screen.getByRole("button", { name: "Заменить" })).toBeInTheDocument();
    fireEvent.change(fileInput(), { target: { files: [pngFile("new.png")] } });
    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({
          supplierLogoUrl: "https://cdn.example.ru/supplier-logo-new.png",
        }),
      ),
    );
    expect(screen.getByTestId("pc-sme-logo-thumb").querySelector("img")).toHaveAttribute(
      "src",
      "https://cdn.example.ru/supplier-logo-new.png",
    );

    await ui.click(screen.getByTestId("pc-sme-logo-remove"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ supplierLogoUrl: "" }),
    );
    expect(screen.getByRole("button", { name: "Приложить" })).toBeInTheDocument();
    expect(screen.getByTestId("pc-sme-logo-thumb")).toHaveTextContent("Т");
    expect(screen.getByTestId("pc-me-preview").querySelector("img")).toBeNull();
  });
});
