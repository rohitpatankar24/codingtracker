import { useEffect, useState, useCallback } from 'react';
import { Check, X, Crown, UsersRound } from 'lucide-react';
import api from '../api/axios';

function initialsOf(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export default function MembersPanel({ group, isAdmin, onMembershipChanged }) {
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);

  const loadRequests = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingRequests(true);
    try {
      const { data } = await api.get(`/groups/${group.id}/requests`);
      setRequests(data.requests);
    } finally {
      setLoadingRequests(false);
    }
  }, [group.id, isAdmin]);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const decide = async (userId, decision) => {
    await api.post(`/groups/${group.id}/requests/${userId}`, { decision });
    setRequests((prev) => prev.filter((r) => r.user._id !== userId));
    onMembershipChanged?.();
  };

  return (
    <aside className="members-column">
      {isAdmin && (
        <>
          <h3>Join requests {loadingRequests ? '' : `(${requests.length})`}</h3>
          {requests.length === 0 && <p className="members-empty">No pending requests.</p>}
          {requests.map((r) => (
            <div className="request-item" key={r.user._id}>
              <div className="member-avatar">{initialsOf(r.user.name)}</div>
              <div className="info"><div className="name">{r.user.name}</div></div>
              <div className="request-actions">
                <button className="approve" onClick={() => decide(r.user._id, 'approve')} title="Approve"><Check size={13} strokeWidth={2.8} /></button>
                <button className="reject" onClick={() => decide(r.user._id, 'reject')} title="Reject"><X size={13} strokeWidth={2.8} /></button>
              </div>
            </div>
          ))}
          <div className="members-divider" />
        </>
      )}
      <h3><UsersRound size={12} strokeWidth={2.6} style={{ marginRight: 5, verticalAlign: -1 }} /> Members ({group.members.length})</h3>
      {group.members.map((m) => (
        <div className="member-item" key={m.user._id}>
          <div className="member-avatar">{initialsOf(m.user.name)}</div>
          <div className="info">
            <div className="name">
              {m.user.name}
              {m.role === 'admin' && <span className="role-badge admin"><Crown size={10} strokeWidth={2.8} /></span>}
            </div>
          </div>
        </div>
      ))}
    </aside>
  );
}
