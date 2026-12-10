import type { RepairProjectEventDto } from "@/lib/repair-projects/lifecycle-types";

export function repairProjectEventLabel(event: RepairProjectEventDto): string {
  const meta = event.meta ?? {};
  switch (event.kind) {
    case "created":
      if (meta.imported === true) return "Проект загружен из файла";
      if (typeof meta.copiedFrom === "string" && meta.copiedFrom) {
        return "Проект создан копированием";
      }
      return "Создал проект";
    case "copied":
      return "Создана копия проекта";
    case "archived":
      return "Отправил проект в архив";
    case "unarchived":
      return "Вернул проект из архива";
    case "trashed":
      return "Перенёс проект в корзину";
    case "restored":
      return "Восстановил проект из корзины";
    case "purged":
      return "Удалил проект навсегда";
    case "exported": {
      const version = meta.version === "full" ? "полная версия" : "для заказчика";
      const format = meta.format === "zip" ? "ZIP" : "PDF";
      return `Скачал проект: ${version}, ${format}`;
    }
    case "download_for_workers_enabled":
      return "Разрешил исполнителям скачивать проект";
    case "download_for_workers_disabled":
      return "Запретил исполнителям скачивать проект";
    case "transfer_offered": {
      const toName = typeof meta.toName === "string" ? meta.toName : "получатель";
      return `Предложена передача проекта: ${toName}`;
    }
    case "transfer_cancelled":
      return "Передача отменена";
    case "transfer_accepted": {
      const fromName = typeof meta.fromName === "string" ? meta.fromName : "отправитель";
      const toName = typeof meta.toName === "string" ? meta.toName : "получатель";
      return `Проект передан: ${fromName} → ${toName}`;
    }
    case "transfer_declined":
      return "Получатель отказался от проекта";
    default:
      return event.kind;
  }
}