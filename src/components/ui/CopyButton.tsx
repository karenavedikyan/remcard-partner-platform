"use client";

/**
 * Any in-cabinet copy action must go through CopyButton (or useCopyToClipboard
 * for non-button surfaces such as toolbar menus). Do not call
 * navigator.clipboard.writeText directly from feature components.
 */

import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import {
  useCopyToClipboard,
  type CopyStatus,
} from "./useCopyToClipboard";
import styles from "./CopyButton.module.css";

export type CopyButtonVariant = "primary" | "ghost" | "secondary";
export type CopyButtonSize = "sm" | "md" | "lg";

export const COMPACT_COPY_FAILED_LABEL = "Не скопировано";

export type CopyButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onClick" | "children" | "value"
> & {
  /** Text to copy, or a sync getter evaluated on click. */
  value: string | (() => string);
  /** Optional async resolver (e.g. load full requisites before copy). Overrides `value` when set. */
  resolveValue?: () => Promise<string>;
  label?: string;
  copiedLabel?: string;
  copyingLabel?: string;
  /** Compact error label next to the icon (default «Не скопировано»). */
  failedLabel?: string;
  variant?: CopyButtonVariant;
  size?: CopyButtonSize;
  /** Icon/row compact mode: icon → check + nearby «Скопировано». */
  compact?: boolean;
  /** Shown under the button on success (role=status). */
  successMessage?: string;
  /** Override default error guidance under the button. */
  errorMessage?: string;
  /** Focus + select this field when clipboard fails. */
  fallbackTarget?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** Prefer mini-app / host clipboard. */
  copyFn?: (text: string) => Promise<boolean>;
  onCopied?: (text: string) => void;
  onCopyFailed?: (text: string) => void;
  /** Extra content inside the idle button (e.g. custom icon for compact). */
  idleIcon?: ReactNode;
  /** Hide the status line under the button (status still announced via aria-live). */
  hideStatus?: boolean;
  /** Reserve width for longest copy-state label (default on). Turn off for natural-width toolbars. */
  stableLabelWidth?: boolean;
  /** Class for the outer wrapper (layout in flex rows). */
  wrapClassName?: string;
  /** Test id for the status line. */
  statusTestId?: string;
};

function resolveSyncValue(value: string | (() => string)): string {
  return typeof value === "function" ? value() : value;
}

function CheckIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <rect x="7" y="7" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M5 13V5.8A1.8 1.8 0 0 1 6.8 4H13"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function buttonLabel(
  status: CopyStatus,
  labels: {
    label: string;
    copiedLabel: string;
    copyingLabel: string;
    failedLabel: string;
  },
): string {
  if (status === "copying") return labels.copyingLabel;
  if (status === "copied") return labels.copiedLabel;
  if (status === "error") return labels.failedLabel;
  return labels.label;
}

export const CopyButton = forwardRef<HTMLButtonElement, CopyButtonProps>(
  function CopyButton(
    {
      value,
      resolveValue,
      label = "Скопировать",
      copiedLabel = "Скопировано",
      copyingLabel = "Копируем…",
      failedLabel = COMPACT_COPY_FAILED_LABEL,
      variant = "primary",
      size = "md",
      compact = false,
      successMessage,
      errorMessage,
      fallbackTarget,
      copyFn,
      onCopied,
      onCopyFailed,
      idleIcon,
      hideStatus = false,
      stableLabelWidth = true,
      statusTestId,
      wrapClassName,
      className,
      disabled,
      type = "button",
      ...rest
    },
    ref,
  ) {
    const statusId = useId();
    const { status, statusMessage, copy } = useCopyToClipboard({
      copyFn,
      fallbackTarget,
      onCopied,
      onCopyFailed,
      errorMessage,
    });

    const labels = { label, copiedLabel, copyingLabel, failedLabel };
    const visibleLabel = buttonLabel(status, labels);
    const busy = status === "copying";
    const saved = status === "copied";
    const failed = status === "error";

    const liveMessage =
      status === "copied"
        ? successMessage || copiedLabel
        : status === "error"
          ? statusMessage
          : status === "copying"
            ? copyingLabel
            : "";

    async function handleClick() {
      let text = "";
      try {
        text = resolveValue ? await resolveValue() : resolveSyncValue(value);
      } catch (caught) {
        await copy("", {
          errorMessage: caught instanceof Error ? caught.message : undefined,
        });
        return;
      }
      await copy(text);
    }

    const classes = [
      styles.root,
      styles[variant],
      styles[`size_${size}`],
      compact ? styles.compact : null,
      saved ? styles.saved : null,
      failed ? styles.failed : null,
      className,
    ]
      .filter(Boolean)
      .join(" ");

    const showCompactLabel = saved || failed || status === "copying" || Boolean(label);

    return (
      <div className={[styles.wrap, wrapClassName].filter(Boolean).join(" ")}>
        <button
          {...rest}
          ref={ref}
          type={type}
          className={classes}
          disabled={disabled || busy}
          aria-busy={busy || undefined}
          aria-describedby={liveMessage ? statusId : undefined}
          onClick={() => void handleClick()}
        >
          {compact ? (
            <>
              <span className={styles.compactIcon} aria-hidden="true">
                {saved ? <CheckIcon /> : idleIcon ?? <CopyIcon />}
              </span>
              {showCompactLabel ? (
                <span className={styles.compactLabel} data-testid={failed ? "copy-compact-failed" : undefined}>
                  {visibleLabel}
                </span>
              ) : null}
            </>
          ) : stableLabelWidth ? (
            <span className={styles.labelStack} aria-hidden={false}>
              {/* Keep width stable across label changes */}
              <span className={styles.sizer} aria-hidden="true">
                {[label, copiedLabel, copyingLabel, failedLabel].reduce((a, b) =>
                  a.length >= b.length ? a : b,
                )}
              </span>
              <span className={styles.labelFace}>
                {saved ? (
                  <CheckIcon />
                ) : idleIcon ? (
                  <span className={styles.leadingIcon} aria-hidden="true">
                    {idleIcon}
                  </span>
                ) : null}
                {status === "error" ? label : visibleLabel}
              </span>
            </span>
          ) : (
            <span className={styles.labelFace}>
              {saved ? (
                <CheckIcon />
              ) : idleIcon ? (
                <span className={styles.leadingIcon} aria-hidden="true">
                  {idleIcon}
                </span>
              ) : null}
              {status === "error" ? label : visibleLabel}
            </span>
          )}
        </button>
        {!hideStatus ? (
          <p
            id={statusId}
            className={[
              styles.status,
              status === "copied" && successMessage ? styles.statusOk : null,
              status === "error" ? styles.statusError : null,
              !liveMessage ? styles.statusEmpty : null,
            ]
              .filter(Boolean)
              .join(" ")}
            role="status"
            aria-live="polite"
            data-testid={statusTestId}
          >
            {status === "copied" && successMessage
              ? successMessage
              : status === "error"
                ? statusMessage
                : ""}
          </p>
        ) : liveMessage ? (
          <span id={statusId} className={styles.srOnly} role="status" aria-live="polite" data-testid={statusTestId}>
            {liveMessage}
          </span>
        ) : (
          <span id={statusId} className={styles.srOnly} />
        )}
      </div>
    );
  },
);
