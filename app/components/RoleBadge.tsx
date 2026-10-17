'use client';

import { SPECIAL_ROLES, type SpecialRole } from '@/lib/roles';

interface RoleBadgeProps {
  role: SpecialRole | string | null | undefined;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export default function RoleBadge({ role, size = 'sm', showLabel = true }: RoleBadgeProps) {
  if (!role) return null;
  const config = SPECIAL_ROLES[role as SpecialRole];
  if (!config) return null;

  return (
    <span
      className={`role-badge role-badge-${size}`}
      title={`${config.name}: ${config.description}`}
      style={{
        backgroundColor: config.colorBg,
        borderColor: config.borderColor,
        color: config.colorDark,
      }}
    >
      <span className="role-badge-symbol">{config.symbol}</span>
      {showLabel && <span className="role-badge-name">{config.name}</span>}
    </span>
  );
}
