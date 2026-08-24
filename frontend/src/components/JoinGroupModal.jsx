import { useState } from 'react';
import api from '../api/axios';

export default function JoinGroupModal({ onClose }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/groups/join', { groupCode: code });
      setStatus(data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not send the join request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Join a group</h3>
        <p className="modal-sub">Ask the group admin for their invite code.</p>
        {error && <div className="form-error">{error}</div>}
        {status ? (
          <>
            <p style={{ fontSize: 14 }}>{status}</p>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={onClose}>Done</button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="join-code">Group code</label>
              <input id="join-code" type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="K3F9QZ7" required autoFocus style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }} />
            </div>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Sending…' : 'Request to join'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
