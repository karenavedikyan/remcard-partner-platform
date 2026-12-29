import { DoorOfferRemcardIcon } from './DoorOfferRemcardIcon';

type DoorOfferBrandMarkProps = {
  iconSize?: number;
  titleSize?: 'default' | 'large';
  subtitle: string;
};

export function DoorOfferBrandMark({
  iconSize = 32,
  titleSize = 'default',
  subtitle,
}: DoorOfferBrandMarkProps) {
  return (
    <span className={`rcb${titleSize === 'large' ? ' rcb--lg' : ''}`}>
      <DoorOfferRemcardIcon size={iconSize} />
      <span className="rcb__t">
        <b>
          remcard<span>.</span>
        </b>
        <small>{subtitle}</small>
      </span>
    </span>
  );
}