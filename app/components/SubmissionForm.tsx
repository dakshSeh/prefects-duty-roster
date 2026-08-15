'use client';

import { useState } from 'react';
import HouseSelect from './HouseSelect';
import { submitFeedback } from '@/app/actions';

export default function SubmissionForm() {
  const [formData, setFormData] = useState({
    name: '',
    house: '',
    is_prefect: false,
    message: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { success, error } = await submitFeedback(formData);

    if (success) {
      setSuccess(true);
    } else {
      setError(error || 'Failed to submit feedback. Please try again.');
    }
    setLoading(false);
  };

  if (success) {
    return (
      <div className="card">
        <div className="form-success">
          <div className="form-success-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h3>Submission Received</h3>
          <p>Thank you for reaching out. The Prefectorial Council has received your message.</p>
          <button className="btn mt-lg" onClick={() => {
            setSuccess(false);
            setFormData({ name: '', house: '', is_prefect: false, message: '' });
          }}>
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Send a Message</h2>
      </div>
      <div className="card-body" style={{ padding: '24px' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">Name</label>
            <input
              type="text"
              id="name"
              className="form-input"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="Your full name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="house" className="form-label">House</label>
            <HouseSelect
              id="house"
              value={formData.house}
              onChange={(value) => setFormData({ ...formData, house: value })}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Are you a prefect?</label>
            <div className="form-radio-group">
              <label className={`form-radio-option ${formData.is_prefect ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="is_prefect"
                  checked={formData.is_prefect}
                  onChange={() => setFormData({ ...formData, is_prefect: true })}
                />
                Yes
              </label>
              <label className={`form-radio-option ${!formData.is_prefect ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="is_prefect"
                  checked={!formData.is_prefect}
                  onChange={() => setFormData({ ...formData, is_prefect: false })}
                />
                No
              </label>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="message" className="form-label">Message</label>
            <textarea
              id="message"
              className="form-input"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              required
              placeholder="Your query, complaint, suggestion, or concern..."
            />
          </div>

          {error && <p className="form-error mb-md">{error}</p>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Message'}
          </button>
        </form>
      </div>
    </div>
  );
}
