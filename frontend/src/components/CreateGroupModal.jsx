import { useState } from 'react';
import api from '../api/axios';

export default function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/groups', { name, description });
      onCreated(data.group);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create the group');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Create a group</h3>
        <p className="modal-sub">You'll be the admin and can approve who joins.</p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="group-name">Group name</label>
            <input id="group-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Weekend DSA grinders" maxLength={80} required autoFocus />
          </div>
          <div className="field">
            <label htmlFor="group-desc">Description (optional)</label>
            <textarea id="group-desc" value={description} onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this group about?" maxLength={300} />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating…' : 'Create group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
