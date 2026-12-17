import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";
import type { StageOwnKind } from "@/lib/repair-projects/ownership";

type Props = {
  kind: StageOwnKind;
  testId?: string;
  swatch?: boolean;
  teamIcon?: "eye" | "users-round" | "pencil" | "lock";
  othersLabel?: string;
  title?: string;
};

export function RtOwnTag({
  kind,
  testId = "rt-own",
  swatch = false,
  teamIcon = "eye",
  othersLabel = "",
  title,
}: Props) {
  const mixIcon = kind === "mix" ? "users-round" : teamIcon;
  return (
    <span
      className={`rt-own${swatch ? " rt-own--swatch" : ""} is-${kind}`}
      data-own={kind}
      data-testid={testId}
      title={title}
      aria-hidden={swatch ? true : undefined}
    >
      {kind !== "team" ? (
        <b>
          <RtIconByName name="user-round" />
          Я
        </b>
      ) : null}
      {kind !== "me" ? (
        <i>
          <RtIconByName name={mixIcon} />
          {othersLabel}
        </i>
      ) : null}
    </span>
  );
}