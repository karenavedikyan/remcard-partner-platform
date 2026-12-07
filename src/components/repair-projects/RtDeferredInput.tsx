"use client";

import { useEffect, useRef, useState } from "react";
import { RtInput } from "@/components/repair-projects/RtChoice";

type Props = Omit<React.ComponentProps<typeof RtInput>, "value" | "onChange" | "defaultValue"> & {
  inputKey: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** Локальный ввод: не сбрасывается при пересчёте с сервера, пока поле в фокусе. */
export function RtDeferredInput({ inputKey, value, onValueChange, ...props }: Props) {
  const [local, setLocal] = useState(value);
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setLocal(value);
  }, [inputKey, value]);

  const commit = () => {
    onValueChange(local);
  };

  return (
    <RtInput
      {...props}
      value={local}
      onFocus={(e) => {
        focused.current = true;
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        focused.current = false;
        commit();
        props.onBlur?.(e);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.target as HTMLInputElement).blur();
        }
        props.onKeyDown?.(e);
      }}
      onChange={(e) => setLocal(e.target.value)}
    />
  );
}