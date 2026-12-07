import { Panel } from "@/components/ui/Panel";

type Props = {
  name: string;
};

export function CreatedProjectBanner({ name }: Props) {
  return (
    <div className="rt-created-banner" data-testid="rt-created-banner" role="status">
      <Panel>
        <p>
          Проект «<strong>{name}</strong>» создан. План взят из расчёта, факт вносите в этапах по
          ходу работ.
        </p>
      </Panel>
    </div>
  );
}