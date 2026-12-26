import type { PartnerCatalog1cUploadMode } from "./types";

/** Имя поля multipart: один файл — `file`, несколько — имя файла в нижнем регистре. */
export function partnerCatalog1cUploadFieldName(file: File, fileCount: number): string {
  if (fileCount === 1) return "file";
  return file.name.toLocaleLowerCase("en-US");
}

export function buildPartnerCatalog1cUploadFormData(
  mode: PartnerCatalog1cUploadMode,
  files: readonly File[],
): FormData {
  const formData = new FormData();
  formData.append("mode", mode);
  const count = files.length;
  for (const file of files) {
    formData.append(partnerCatalog1cUploadFieldName(file, count), file, file.name);
  }
  return formData;
}