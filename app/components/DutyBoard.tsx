'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchDutyAssignments, saveDutyAssignments } from '@/app/actions';
import { generateRandomAssignments, SECTION_ORDER, NAMES_POOL } from '@/lib/data';
import type { DutyAssignment } from '@/lib/data';
import type { SpecialRole } from '@/lib/roles';
import PasscodeModal from './PasscodeModal';
import RoleBadge from './RoleBadge';
import RolePicker from './RolePicker';
import RolesGlossary from './RolesGlossary';

export default function DutyBoard() {
  const [assignments, setAssignments] = useState<DutyAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [passcodeHash, setPasscodeHash] = useState<string | null>(null);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const loadData = useCallback(async () => {
    setLoading(true);
    const { data, error } = await fetchDutyAssignments();
    if (error) {
      setError(error);
    } else if (data) {
      setAssignments(data);
    } else {
      // First time init
      setAssignments(generateRandomAssignments());
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    // Check for saved session
    const savedHash = sessionStorage.getItem('admin_session');
    if (savedHash) {
      setPasscodeHash(savedHash);
    }
  }, [loadData]);

  const handleUnlock = (hash: string) => {
    setPasscodeHash(hash);
    sessionStorage.setItem('admin_session', hash);
    setIsEditing(true);
    setShowPasscodeModal(false);
  };

  const handleLock = () => {
    setPasscodeHash(null);
    sessionStorage.removeItem('admin_session');
    setIsEditing(false);
  };

  const handleRandomize = () => {
    if (!isEditing) {
      setShowPasscodeModal(true);
      return;
    }

    // Extract all unique current names
    let currentNames = Array.from(new Set(
      assignments.map((a) => a.prefect_name).filter((n) => n !== 'Assign Name' && n.trim() !== '')
    ));

    // Fallback if no names exist
    if (currentNames.length === 0) {
      currentNames = [...NAMES_POOL];
    }

    // Shuffle
    const shuffledNames = [...currentNames];
    for (let i = shuffledNames.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledNames[i], shuffledNames[j]] = [shuffledNames[j], shuffledNames[i]];
    }

    // Preserve special role assigned to each prefect so it moves with them
    const roleByPrefect: Record<string, SpecialRole | null> = {};
    assignments.forEach((a) => {
      if (a.special_role && a.prefect_name) {
        roleByPrefect[a.prefect_name] = a.special_role;
      }
    });

    // Apply shuffled names in order, cycling if necessary
    const newAssignments = assignments.map((assignment, index) => {
      const assignedName = shuffledNames[index % shuffledNames.length];
      return {
        ...assignment,
        prefect_name: assignedName,
        special_role: roleByPrefect[assignedName] || null,
      };
    });

    setAssignments(newAssignments);
    setSaveStatus('idle');
  };

  const handleSave = async () => {
    if (!isEditing || !passcodeHash) return;
    setSaveStatus('saving');
    setNotice(null);

    const res = await saveDutyAssignments(assignments, passcodeHash);
    if (res.success) {
      setSaveStatus('saved');
      if (res.warning) {
        setNotice(res.warning);
      }
      setTimeout(() => setSaveStatus('idle'), 3000);
    } else {
      setSaveStatus('error');
      if (res.error) {
        setNotice(`Save failed: ${res.error}`);
      }
    }
  };

  const updateDuty = (section: string, idx: number, field: keyof DutyAssignment, value: string) => {
    if (!isEditing) return;
    const newAssignments = [...assignments];
    const sectionIndex = newAssignments.findIndex(a => a.section === section && newAssignments.filter(x=>x.section===section).indexOf(a) === idx);
    if (sectionIndex !== -1) {
      newAssignments[sectionIndex] = { ...newAssignments[sectionIndex], [field]: value };
      setAssignments(newAssignments);
      setSaveStatus('idle');
    }
  };

  // Assign special role to a specific row
  // Rule 1: One row can have at most one symbol
  // Rule 2: One symbol cannot be repeated across the list (reassigning transfers it)
  // Rule 3: Clicking the active symbol toggles it off
  const assignRoleToRow = (section: string, idx: number, newRole: SpecialRole | null) => {
    if (!isEditing) return;

    setAssignments((prev) => {
      const sectionMatches = prev.filter((a) => a.section === section);
      const targetRow = sectionMatches[idx];
      if (!targetRow) return prev;

      return prev.map((item) => {
        // If this is the target row:
        if (item === targetRow) {
          return { ...item, special_role: newRole };
        }
        // If another row had this role (and newRole is not null), clear it:
        if (newRole && item.special_role === newRole) {
          return { ...item, special_role: null };
        }
        return item;
      });
    });

    setSaveStatus('idle');
  };

  const addRow = (section: string) => {
    if (!isEditing) return;
    const newAssignments = [...assignments];
    newAssignments.push({
      section,
      location: 'New Location',
      prefect_name: 'Assign Name',
      sort_order: newAssignments.filter((a) => a.section === section).length,
      special_role: null,
    });
    setAssignments(newAssignments);
    setSaveStatus('idle');
  };

  const deleteRow = (section: string, idx: number) => {
    if (!isEditing) return;
    const newAssignments = [...assignments];
    const sectionIndex = newAssignments.findIndex(a => a.section === section && newAssignments.filter(x=>x.section===section).indexOf(a) === idx);
    if (sectionIndex !== -1) {
      newAssignments.splice(sectionIndex, 1);
      setAssignments(newAssignments);
      setSaveStatus('idle');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">⚠️</div>
        <h3>Failed to load assignments</h3>
        <p>{error}</p>
        <button className="btn mt-md" onClick={loadData}>Retry</button>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar no-print">
        {isEditing ? (
          <>
            <div className="edit-badge">
              <span className="edit-badge-dot" />
              Editing Mode
            </div>
            <div className="toolbar-divider" />
            <button className="btn" onClick={handleRandomize}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8m0 0V3m0 5h-5"/></svg>
              Re-randomize
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saveStatus === 'saving'}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              Save Changes
            </button>
            
            <div className="toolbar-divider" />
            
            <span className={`save-status ${saveStatus}`}>
              {saveStatus === 'idle' && 'Unsaved changes'}
              {saveStatus === 'saving' && <><div className="save-spinner"/> Saving...</>}
              {saveStatus === 'saved' && '✓ Saved'}
              {saveStatus === 'error' && 'Save failed'}
            </span>
            
            <div className="toolbar-divider" />
            <button className="btn" onClick={handleLock}>Lock</button>
          </>
        ) : (
          <>
            <button className="btn" onClick={() => setShowPasscodeModal(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              Unlock Editing
            </button>
          </>
        )}
        <button className="btn no-print" onClick={() => window.print()}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
          Print Duty Sheet
        </button>
      </div>

      {notice && (
        <div className="system-notice no-print">
          <span>ℹ️ {notice}</span>
          <button className="notice-close-btn" onClick={() => setNotice(null)}>×</button>
        </div>
      )}

      {/* Official Council Print Header (Print Only) */}
      <div className="print-header-banner print-only">
        <div className="print-header-center">
          <img
            src="/school-crest.jpg"
            alt="Holy Angel School Hisar"
            className="print-school-logo"
          />
          <h1 className="print-council-title">THE PREFECTORIAL COUNCIL • OFFICIAL ROSTER</h1>
          <div className="print-issued-subtitle">
            Issued on {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
        </div>
        <div className="print-header-rule" />
      </div>

      <div id="duty-sections">
        {SECTION_ORDER.map((section) => {
          const sectionAssignments = assignments.filter((a) => a.section === section);
          return (
            <section key={section} className="duty-section card">
              <div className="card-header">
                <h2 className="card-title">{section}</h2>
                <span className="print-section-badge print-only">{sectionAssignments.length} Posts</span>
              </div>
              <div className="card-body">
                <table className="duty-table">
                  <thead>
                    <tr>
                      <th style={{ width: '36px' }} className="col-idx">#</th>
                      <th style={{ width: '45%' }}>Location / Post</th>
                      <th>Assigned Prefect</th>
                      {isEditing && (
                        <th className="col-roles no-print" style={{ width: '230px' }}>
                          Ceremonial Role
                        </th>
                      )}
                      {isEditing && <th className="col-actions no-print"></th>}
                    </tr>
                  </thead>
                  <tbody>
                    {sectionAssignments.map((duty, idx) => (
                      <tr key={idx} className={duty.special_role ? 'row-with-role' : ''}>
                        <td className="row-number col-idx">{idx + 1}</td>
                        <td
                          className={isEditing ? 'cell-editable' : ''}
                          contentEditable={isEditing}
                          suppressContentEditableWarning
                          onBlur={(e) => updateDuty(section, idx, 'location', e.currentTarget.textContent || '')}
                        >
                          {duty.location}
                        </td>
                        <td className="prefect-cell">
                          <div className="prefect-name-container">
                            <span
                              className={`prefect-name-text ${isEditing ? 'cell-editable' : ''}`}
                              contentEditable={isEditing}
                              suppressContentEditableWarning
                              onBlur={(e) => updateDuty(section, idx, 'prefect_name', e.currentTarget.textContent || '')}
                            >
                              {duty.prefect_name}
                            </span>
                            {duty.special_role && (
                              <RoleBadge role={duty.special_role} size="sm" />
                            )}
                          </div>
                        </td>

                        {isEditing && (
                          <td className="col-roles no-print">
                            <RolePicker
                              currentRole={duty.special_role}
                              onSelectRole={(newRole) => assignRoleToRow(section, idx, newRole)}
                            />
                          </td>
                        )}

                        {isEditing && (
                          <td className="col-actions no-print">
                            <button
                              className="btn-icon danger"
                              onClick={() => deleteRow(section, idx)}
                              title="Delete row"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {isEditing && (
                <div className="section-footer no-print">
                  <button className="btn btn-small" onClick={() => addRow(section)}>
                    + Add Row
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Assembly Ceremonial Roles & Symbols Glossary */}
      <RolesGlossary assignments={assignments} />

      {showPasscodeModal && (
        <PasscodeModal
          onSuccess={handleUnlock}
          onCancel={() => setShowPasscodeModal(false)}
        />
      )}
    </>
  );
}
