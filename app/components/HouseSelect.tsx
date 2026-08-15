'use client';

import { HOUSES, HOUSE_NAMES } from '@/lib/houses';
import type { HouseName } from '@/lib/houses';

interface HouseSelectProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  required?: boolean;
}

export default function HouseSelect({ value, onChange, id, required }: HouseSelectProps) {
  const selectedHouse = HOUSES[value as HouseName];
  const dotColor = selectedHouse?.color || '#CBD5E1';

  return (
    <div className="house-select-wrapper">
      <span
        className="house-select-dot"
        style={{ background: dotColor }}
      />
      <select
        className="house-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        id={id}
        required={required}
      >
        <option value="">Select House</option>
        {HOUSE_NAMES.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <span className="house-select-arrow">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </span>
    </div>
  );
}
