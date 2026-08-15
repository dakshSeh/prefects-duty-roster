'use client';

import { useState, useRef, useEffect } from 'react';
import { verifyPasscode } from '@/app/actions';

interface PasscodeModalProps {
  onSuccess: (hash: string) => void;
  onCancel: () => void;
}

export default function PasscodeModal({ onSuccess, onCancel }: PasscodeModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setLoading(true);
    setError('');

    try {
      const result = await verifyPasscode(passcode);
      if (result.success) {
        // Compute hash client-side to use as session token
        const encoder = new TextEncoder();
        const data = encoder.encode(passcode);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        onSuccess(hashHex);
      } else {
        setError(result.error || 'Incorrect passcode');
      }
    } catch {
      setError('Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal">
        <h2 className="modal-title">Authentication Required</h2>
        <p className="modal-subtitle">
          Enter the admin passcode to access editing features.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="passcode-input" className="form-label">
              Passcode
            </label>
            <input
              ref={inputRef}
              id="passcode-input"
              type="password"
              className="form-input"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              autoComplete="off"
              disabled={loading}
            />
            {error && <p className="form-error">{error}</p>}
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="btn"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || !passcode.trim()}
            >
              {loading ? 'Verifying...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
