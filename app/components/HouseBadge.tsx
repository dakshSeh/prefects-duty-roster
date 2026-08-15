'use client';

import { HOUSES } from '@/lib/houses';
import type { HouseName } from '@/lib/houses';

interface HouseBadgeProps {
  house: HouseName | string;
  size?: 'sm' | 'md';
}

export default function HouseBadge({ house, size = 'md' }: HouseBadgeProps) {
  const h = HOUSES[house as HouseName];
  if (!h) return <span>{house}</span>;

  const dotSize = size === 'sm' ? 8 : 10;

  return (
    <span
      className="house-badge"
      style={{
        background: h.colorBg,
        color: h.colorDark,
        border: `1px solid ${h.colorLight}`,
      }}
    >
      <span
        className="house-dot"
        style={{ background: h.color, width: dotSize, height: dotSize }}
      />
      {h.name}
    </span>
  );
}
