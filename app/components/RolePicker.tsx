'use client';

import { SPECIAL_ROLES, ROLE_LIST, type SpecialRole } from '@/lib/roles';

interface RolePickerProps {
  currentRole?: SpecialRole | null;
  onSelectRole: (role: SpecialRole | null) => void;
  disabled?: boolean;
}

export default function RolePicker({
  currentRole,
  onSelectRole,
  disabled = false,
}: RolePickerProps) {
  return (
    <div className="role-picker-panel" role="group" aria-label="Assign Special Role">
      {ROLE_LIST.map((roleKey) => {
        const config = SPECIAL_ROLES[roleKey];
        const isSelected = currentRole === roleKey;

        return (
          <button
            key={roleKey}
            type="button"
            className={`role-picker-btn ${isSelected ? 'active' : ''}`}
            title={isSelected ? `Remove ${config.name}` : `Assign ${config.name} (${config.description})`}
            aria-label={`${isSelected ? 'Remove' : 'Assign'} ${config.name}`}
            aria-pressed={isSelected}
            disabled={disabled}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              // Toggle: if already active on this row, clicking again deselects it
              onSelectRole(isSelected ? null : roleKey);
            }}
            style={
              isSelected
                ? {
                    backgroundColor: config.colorBg,
                    borderColor: config.color,
                    color: config.colorDark,
                    boxShadow: `0 0 0 2px ${config.colorLight}, 0 1px 3px rgba(0,0,0,0.08)`,
                  }
                : undefined
            }
          >
            <span className="role-picker-symbol">{config.symbol}</span>
            <span className="role-picker-label">{config.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
