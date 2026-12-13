import { describe, expect, it } from "vitest";
import { RemcardApiError } from "./api-client";
import { workingProfileSaveErrorMessage } from "./working-profile-save-error";

describe("workingProfileSaveErrorMessage", () => {
  it("shows contract error string", () => {
    const err = new RemcardApiError(400, "fallback", {
      error: "Проверьте направления.",
      code: "OWN_NAME_LENGTH",
    });
    expect(workingProfileSaveErrorMessage(err)).toBe("Проверьте направления.");
  });

  it("uses fallback for unknown errors", () => {
    expect(workingProfileSaveErrorMessage(new Error("x"))).toBe("Не удалось сохранить профиль");
  });
});