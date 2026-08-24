import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Copy, Check, Users, LogOut, Trophy } from 'lucide-react';
import api from '../api/axios';
import { useGroups } from '../context/GroupsContext';
import ChatWindow from '../components/ChatWindow';
import MembersPanel from '../components/MembersPanel';
import LeaveGroupModal from '../components/LeaveGroupModal';
import LeaderboardModal from '../components/LeaderboardModal';

export default function GroupPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { refreshGroups, markGroupRead, setActiveGroup, clearActiveGroup } = useGroups();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const loadGroup = useCallback(async () => {
    try {
      const { data } = await api.get(`/groups/${groupId}`);
      setGroup(data.group);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load this group');
    }
  }, [groupId]);

  useEffect(() => {
    setGroup(null);
    setError('');
    loadGroup();
  }, [loadGroup]);

  useEffect(() => {
    setActiveGroup(groupId);
    markGroupRead(groupId);
    return () => clearActiveGroup();
  }, [groupId, setActiveGroup, clearActiveGroup, markGroupRead]);

  const copyCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.groupCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const handleLeft = async () => {
    setShowLeaveModal(false);
    await refreshGroups();
    navigate('/', { replace: true });
  };

  if (error) {
    return (
      <div className="main-panel">
        <div className="group-header">
          <Link to="/" className="icon-btn home-btn"><ArrowLeft size={15} strokeWidth={2.4} /> Home</Link>
        </div>
        <div className="empty-state"><h2>{error}</h2></div>
      </div>
    );
  }

  if (!group) {
    return <div className="spinner-page">Loading group…</div>;
  }

  const isGroupAdmin = group.role === 'admin';

  return (
    <div className="main-panel">
      <div className="group-header">
        <Link to="/" className="icon-btn home-btn" title="Back to dashboard">
          <ArrowLeft size={15} strokeWidth={2.4} /> Home
        </Link>
        <div className="group-header-title">
          <h2>{group.name}</h2>
          {group.description && <p className="group-header-desc">{group.description}</p>}
        </div>
        <div className="group-header-right">
          <span className="member-count-chip"><Users size={13} strokeWidth={2.4} /> {group.members.length}</span>
          <button className="code-chip" onClick={copyCode} title="Copy invite code">
            {group.groupCode}
            {copied ? <Check size={13} strokeWidth={2.6} /> : <Copy size={13} strokeWidth={2.4} />}
          </button>
          <button className="icon-btn" onClick={() => setShowLeaderboard(true)} title="View leaderboard">
            <Trophy size={13} strokeWidth={2.4} /> Leaderboard
          </button>
          <button className="icon-btn leave-btn" onClick={() => setShowLeaveModal(true)} title="Leave this group">
            <LogOut size={13} strokeWidth={2.4} /> Leave
          </button>
        </div>
      </div>
      <div className="group-body">
        <ChatWindow groupId={group.id} isGroupAdmin={isGroupAdmin} />
        <MembersPanel group={group} isAdmin={isGroupAdmin} onMembershipChanged={loadGroup} />
      </div>

      {showLeaveModal && <LeaveGroupModal group={group} onClose={() => setShowLeaveModal(false)} onLeft={handleLeft} />}
      {showLeaderboard && <LeaderboardModal groupId={group.id} onClose={() => setShowLeaderboard(false)} />}
    </div>
  );
}
