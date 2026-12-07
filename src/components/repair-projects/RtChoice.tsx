import type { InputHTMLAttributes, ReactNode } from "react";

type RadioProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: ReactNode;
  className?: string;
};

export function RtRadio({ name, value, checked, onChange, label, className = "" }: RadioProps) {
  return (
    <label className={`rt-radio${checked ? " is-on" : ""}${className ? ` ${className}` : ""}`}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}

type FieldsetProps = {
  legend?: string;
  columns?: 2 | 3;
  children: ReactNode;
};

export function RtChoice({ legend, columns = 2, children }: FieldsetProps) {
  const colClass = columns === 3 ? " rt-choice--3" : "";
  return (
    <fieldset className={`rt-choice${colClass}`}>
      {legend ? <legend>{legend}</legend> : null}
      {children}
    </fieldset>
  );
}

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function RtField({ label, hint, children, className }: FieldProps) {
  return (
    <label className={`field${className ? ` ${className}` : ""}`}>
      {label}
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

type TextInputProps = InputHTMLAttributes<HTMLInputElement>;

export function RtInput(props: TextInputProps) {
  return <input {...props} />;
}