import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

export function RepairProjectCopyScopeNotices() {
  return (
  <>
    <div className="notice rt-note">
      <RtIconByName name="info" />
      <span>
        <b>Перенесём:</b> этапы и задачи без отметок о выполнении, расчёты и смету, список работ.
      </span>
    </div>
    <div className="notice rt-note">
      <RtIconByName name="lock" />
      <span>
        <b>Не перенесём:</b> сроки, фото и файлы, расходы, покупки и оплаты, команду и ссылки, данные
        заказчика и адрес объекта.
      </span>
    </div>
  </>
  );
}