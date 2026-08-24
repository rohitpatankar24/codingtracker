import { useState } from 'react';
import api from '../api/axios';

export default function LeaveGroupModal({ group, onClose, onLeft }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = group.role === 'admin';
  const isLastMember = group.members.length === 1;

  const handleLeave = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.post(`/groups/${group.id}/leave`);
      onLeft();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not leave the group');
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Leave "{group.name}"?</h3>
        {isAdmin && isLastMember && (
          <p className="modal-sub">
            You're the only member — leaving will permanently delete this group and its entire
            chat history for everyone. This can't be undone.
          </p>
        )}
        {isAdmin && !isLastMember && (
          <p className="modal-sub">
            You're the admin. Leaving will hand off admin rights to the longest-standing other
            member — the group and its chat history stay intact for everyone else.
          </p>
        )}
        {!isAdmin && (
          <p className="modal-sub">
            You can rejoin later with the group's invite code, but you'll need the admin to
            approve you again.
          </p>
        )}
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={handleLeave} disabled={submitting}>
            {submitting ? 'Leaving…' : isAdmin && isLastMember ? 'Delete group' : 'Leave group'}
          </button>
        </div>
      </div>
    </div>
  );
}
