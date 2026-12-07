import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

export type RtButtonVariant = "default" | "primary" | "ghost" | "icon";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: RtButtonVariant;
  children: ReactNode;
};

function variantClass(variant: RtButtonVariant): string {
  switch (variant) {
    case "primary":
      return "btn primary";
    case "ghost":
      return "btn ghost";
    case "icon":
      return "btn icon ghost";
    default:
      return "btn";
  }
}

export const RtButton = forwardRef<HTMLButtonElement, Props>(function RtButton(
  { variant = "default", className, type = "button", children, ...rest },
  ref,
) {
  const classes = [variantClass(variant), className].filter(Boolean).join(" ");
  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {children}
    </button>
  );
});