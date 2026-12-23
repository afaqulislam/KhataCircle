import {
  ArrowLeftRight,
  Car,
  Film,
  HeartPulse,
  Home,
  Package,
  Receipt,
  ShoppingCart,
  Utensils,
  Zap,
} from 'lucide-react';

export function CategoryIcon({
  category,
  size = 'md',
}: {
  category: string;
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark';
}) {
  const normalized = category.trim().toLowerCase();
  const boxClass = size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const iconClass = 'w-4 h-4';

  let Icon = Receipt;
  let tone = 'bg-card-raised text-ink border border-hairline';

  if (normalized === 'groceries') {
    Icon = ShoppingCart;
  } else if (normalized === 'dining') {
    Icon = Utensils;
  } else if (normalized === 'utilities') {
    Icon = Zap;
  } else if (normalized === 'rent') {
    Icon = Home;
    tone = 'bg-lime-tint text-lime border border-hairline-hot';
  } else if (normalized === 'transport') {
    Icon = Car;
  } else if (normalized === 'supplies') {
    Icon = Package;
  } else if (normalized === 'entertainment') {
    Icon = Film;
  } else if (normalized === 'healthcare') {
    Icon = HeartPulse;
  } else if (normalized === 'settlement') {
    Icon = ArrowLeftRight;
    tone = 'bg-lime-tint text-lime border border-hairline-hot';
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-[14px] shrink-0 ${boxClass} ${tone}`}
    >
      <Icon className={iconClass} />
    </span>
  );
}
