'use client';

import { useState, useEffect, useCallback } from 'react';
import { fetchSubmissions, fetchSubmissionStats } from '@/app/actions';
import HouseBadge from './HouseBadge';
import PasscodeModal from './PasscodeModal';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { HOUSE_NAMES } from '@/lib/houses';

type Submission = {
  id: string;
  name: string;
  house: string;
  is_prefect: boolean;
  message: string;
  created_at: string;
};

type Stats = {
  total: number;
  byHouse: Record<string, number>;
  prefectCount: number;
  nonPrefectCount: number;
  recentCount: number;
};

export default function AdminDashboard() {
  const router = useRouter();
  const [passcodeHash, setPasscodeHash] = useState<string | null>(null);
  const [showPasscodeModal, setShowPasscodeModal] = useState(true);
  
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [filterHouse, setFilterHouse] = useState<string | null>(null);
  const [filterPrefect, setFilterPrefect] = useState<boolean | null>(null);

  useEffect(() => {
    const savedHash = sessionStorage.getItem('admin_session');
    if (savedHash) {
      setPasscodeHash(savedHash);
      setShowPasscodeModal(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    if (!passcodeHash) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const [subsRes, statsRes] = await Promise.all([
        fetchSubmissions(passcodeHash, {
          house: filterHouse || undefined,
          isPrefect: filterPrefect !== null ? filterPrefect : undefined,
        }),
        fetchSubmissionStats(passcodeHash)
      ]);
      
      if (subsRes.error) setError(subsRes.error);
      else setSubmissions(subsRes.data || []);
      
      if (statsRes.data && !filterHouse && filterPrefect === null) {
        setStats(statsRes.data);
      }
    } catch (err) {
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [passcodeHash, filterHouse, filterPrefect]);

  useEffect(() => {
    if (passcodeHash) {
      loadData();
    }
  }, [passcodeHash, filterHouse, filterPrefect, loadData]);

  const handleUnlock = (hash: string) => {
    setPasscodeHash(hash);
    sessionStorage.setItem('admin_session', hash);
    setShowPasscodeModal(false);
  };

  const handleLock = () => {
    setPasscodeHash(null);
    sessionStorage.removeItem('admin_session');
    setShowPasscodeModal(true);
  };

  if (!passcodeHash) {
    return (
      <>
        {showPasscodeModal && (
          <PasscodeModal
            onSuccess={handleUnlock}
            onCancel={() => router.push('/')}
          />
        )}
      </>
    );
  }

  return (
    <div>
      <div className="toolbar no-print">
        <div className="edit-badge">
          <span className="edit-badge-dot" />
          Admin Session Active
        </div>
        <div className="toolbar-divider" />
        <button className="btn" onClick={loadData} disabled={loading}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 2v6h6"/></svg>
          Refresh Data
        </button>
        <Link href="/intelligence" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          <span>✨</span> Roster Intelligence
        </Link>
        <button className="btn" onClick={handleLock}>Lock Session</button>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-label">Total Submissions</div>
            <div className="stat-card-value">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">New (Last 7 Days)</div>
            <div className="stat-card-value" style={{ color: 'var(--color-success)' }}>
              +{stats.recentCount}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">From Prefects</div>
            <div className="stat-card-value">{stats.prefectCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">From Non-Prefects</div>
            <div className="stat-card-value">{stats.nonPrefectCount}</div>
          </div>
        </div>
      )}

      <div className="card mb-xl">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: '16px' }}>
          <h2 className="card-title">Filter Submissions</h2>
          <div className="filter-bar" style={{ marginBottom: 0 }}>
            <button
              className={`filter-btn ${!filterHouse ? 'active' : ''}`}
              onClick={() => setFilterHouse(null)}
            >
              All Houses
            </button>
            {HOUSE_NAMES.map(h => (
              <button
                key={h}
                className={`filter-btn ${filterHouse === h ? 'active' : ''}`}
                onClick={() => setFilterHouse(h)}
              >
                <HouseBadge house={h} size="sm" />
              </button>
            ))}
            <div className="toolbar-divider" />
            <button
              className={`filter-btn ${filterPrefect === null ? 'active' : ''}`}
              onClick={() => setFilterPrefect(null)}
            >
              All Roles
            </button>
            <button
              className={`filter-btn ${filterPrefect === true ? 'active' : ''}`}
              onClick={() => setFilterPrefect(true)}
            >
              Prefects
            </button>
            <button
              className={`filter-btn ${filterPrefect === false ? 'active' : ''}`}
              onClick={() => setFilterPrefect(false)}
            >
              Non-Prefects
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">⚠️</div>
          <h3>Failed to load submissions</h3>
          <p>{error}</p>
        </div>
      ) : submissions.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"> inbox </div>
          <h3>No submissions found</h3>
          <p>Try adjusting your filters or check back later.</p>
        </div>
      ) : (
        <div className="submissions-list">
          {submissions.map((sub) => (
            <div key={sub.id} className="submission-card">
              <div className="submission-header">
                <div className="submission-meta">
                  <span className="submission-name">{sub.name}</span>
                  {sub.is_prefect && <span className="submission-prefect-tag">Prefect</span>}
                  <HouseBadge house={sub.house} size="sm" />
                </div>
                <div className="submission-date">
                  {new Date(sub.created_at).toLocaleString()}
                </div>
              </div>
              <div className="submission-message">
                {sub.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
