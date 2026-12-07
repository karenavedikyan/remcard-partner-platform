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
        onValueChange(local);
        props.onBlur?.(e);
      }}
      onChange={(e) => setLocal(e.target.value)}
    />
  );
}