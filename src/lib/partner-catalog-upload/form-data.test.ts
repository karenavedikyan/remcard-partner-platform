import { describe, expect, it } from "vitest";
import { buildPartnerCatalog1cUploadFormData, partnerCatalog1cUploadFieldName } from "./form-data";

describe("partnerCatalog1cUploadFormData", () => {
  it("один файл — поле file", () => {
    const file = new File(["x"], "catalog.zip", { type: "application/zip" });
    expect(partnerCatalog1cUploadFieldName(file, 1)).toBe("file");
    const fd = buildPartnerCatalog1cUploadFormData("check", [file]);
    expect(fd.get("mode")).toBe("check");
    expect(fd.get("file")).toBe(file);
    expect(fd.get("products.json")).toBeNull();
  });

  it("четыре файла — поля по имени в нижнем регистре, порядок выбора не важен", () => {
    const files = [
      new File(["s"], "STOCK.JSON"),
      new File(["p"], "products.json"),
      new File(["g"], "products_group.json"),
      new File(["r"], "price.json"),
    ];
    const fd = buildPartnerCatalog1cUploadFormData("apply", files);
    expect(fd.get("mode")).toBe("apply");
    expect(fd.get("stock.json")).toBe(files[0]);
    expect(fd.get("products.json")).toBe(files[1]);
    expect(fd.get("products_group.json")).toBe(files[2]);
    expect(fd.get("price.json")).toBe(files[3]);
    expect(fd.get("file")).toBeNull();
  });
});