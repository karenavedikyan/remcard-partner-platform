// @vitest-environment node
import { describe, expect, it } from "vitest";
import { RemcardApiError } from "@/lib/api-client";
import { remcardApiErrorCode } from "@/lib/repair-projects/remcard-api-error-code";
import { repairProjectImportErrorFromCaught } from "@/lib/repair-projects/m9-error-messages";

describe("remcardApiErrorCode", () => {
  it("prefers errorCode over BAD_REQUEST code", () => {
    const err = new RemcardApiError(400, "В архиве нет файла project.json", {
      error: "В архиве нет файла project.json",
      code: "BAD_REQUEST",
      errorCode: "import_no_project_json",
    });
    expect(remcardApiErrorCode(err)).toBe("import_no_project_json");
    expect(repairProjectImportErrorFromCaught(err)).toBe(
      "В архиве нет данных проекта. Скачайте проект заново в версии «Полная».",
    );
  });

  it("maps import_customer_version", () => {
    const err = new RemcardApiError(400, "backend text", {
      code: "BAD_REQUEST",
      errorCode: "import_customer_version",
    });
    expect(repairProjectImportErrorFromCaught(err)).toBe(
      "Это версия «Для заказчика». Загрузить можно только версию «Полная».",
    );
  });

  it("maps transfer codes via API message when no dedicated map", () => {
    const err = new RemcardApiError(403, "Принять проект может специалист или компания RemCard.", {
      code: "BAD_REQUEST",
      errorCode: "transfer_wrong_partner_type",
    });
    expect(remcardApiErrorCode(err)).toBe("transfer_wrong_partner_type");
  });
});