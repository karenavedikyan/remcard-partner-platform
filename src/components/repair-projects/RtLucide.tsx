type Props = {
  name: string;
  className?: string;
};

export function RtLucide({ name, className }: Props) {
  return <i data-lucide={name} aria-hidden="true" className={className} />;
}