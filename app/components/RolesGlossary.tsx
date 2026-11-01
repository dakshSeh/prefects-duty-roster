'use client';

import { SPECIAL_ROLES, ROLE_LIST, type SpecialRole } from '@/lib/roles';
import type { DutyAssignment } from '@/lib/data';

interface RolesGlossaryProps {
  assignments: DutyAssignment[];
}

export default function RolesGlossary({ assignments }: RolesGlossaryProps) {
  // Find who has each role assigned
  const assignmentsByRole: Record<SpecialRole, DutyAssignment | undefined> = {
    Drumbeat: assignments.find((a) => a.special_role === 'Drumbeat'),
    Command: assignments.find((a) => a.special_role === 'Command'),
    Pledge: assignments.find((a) => a.special_role === 'Pledge'),
  };

  return (
    <section className="card roles-glossary-card no-print">
      <div className="card-header">
        <div className="glossary-header-content">
          <h2 className="card-title">Assembly Ceremonial Duties & Symbols</h2>
          <span className="glossary-subtitle">
            One prefect per ceremony is assigned each role. Symbols appear next to their duty assignment.
          </span>
        </div>
      </div>
      <div className="glossary-grid">
        {ROLE_LIST.map((roleKey) => {
          const config = SPECIAL_ROLES[roleKey];
          const assignee = assignmentsByRole[roleKey];

          return (
            <div
              key={roleKey}
              className="glossary-item"
              style={{
                borderLeftColor: config.color,
                backgroundColor: config.colorBg,
              }}
            >
              <div className="glossary-item-top">
                <div className="glossary-item-badge" style={{ backgroundColor: 'white', borderColor: config.borderColor }}>
                  <span className="glossary-item-symbol">{config.symbol}</span>
                  <span className="glossary-item-title" style={{ color: config.colorDark }}>
                    {config.name}
                  </span>
                </div>
              </div>

              <p className="glossary-item-desc">{config.description}</p>

              <div className="glossary-assignee">
                <span className="glossary-assignee-label">Current Assignee:</span>
                {assignee ? (
                  <span className="glossary-assignee-val">
                    <strong style={{ color: config.colorDark }}>{assignee.prefect_name}</strong>
                    <span className="glossary-assignee-loc">({assignee.location})</span>
                  </span>
                ) : (
                  <span className="glossary-unassigned">Unassigned</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
