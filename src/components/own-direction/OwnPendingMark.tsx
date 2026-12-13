import { OWN_PENDING_MARK } from "@/lib/own-directions";

type Props = {
  /** When false, nothing is rendered. */
  show?: boolean;
  className?: string;
  title?: string;
};

/** Inline «на проверке» for own-direction rows in invites and policy lists. */
export function OwnPendingMark({
  show = true,
  className,
  title = "Название проверяет администратор",
}: Props) {
  if (!show) return null;
  return (
    <em className={className} title={title} data-testid="own-pending-mark">
      {OWN_PENDING_MARK}
    </em>
  );
}