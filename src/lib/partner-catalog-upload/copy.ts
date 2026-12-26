import { num, plural } from "@/lib/partner-1c-catalog/text";

export function formatMissingTrimLinksNotice(linkCount: number): string {
  const links = plural(linkCount, "связь", "связи", "связей");
  const verb = linkCount === 1 ? "ведёт" : "ведут";
  return `${num(linkCount)} ${links} с погонажем ${verb} на товары, которых нет в выгрузке. Эти позиции в комплекты не попадут.`;
}