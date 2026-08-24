import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2, Braces, Sigma, AlertTriangle, Plus, UserPlus, Puzzle, Settings, Users, ArrowRight, ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroups } from '../context/GroupsContext';
import ProgressRing from '../components/ProgressRing';
import CreateGroupModal from '../components/CreateGroupModal';
import JoinGroupModal from '../components/JoinGroupModal';
import UpcomingContests from '../components/UpcomingContests';

const PLATFORMS = [
  { key: 'codeforces', label: 'Codeforces', icon: Sigma, color: 'var(--cyan)' },
  { key: 'leetcode', label: 'LeetCode', icon: Braces, color: 'var(--accent)' },
  { key: 'gfg', label: 'GeeksforGeeks', icon: Code2, color: 'var(--green)' },
];

const DIFFICULTY_COLORS = { easy: 'var(--green)', medium: 'var(--accent)', hard: 'var(--red)' };

function getPlatformUrl(platformKey, handle) {
  switch (platformKey) {
    case 'codeforces':
      return handle ? `https://codeforces.com/profile/${encodeURIComponent(handle)}` : 'https://codeforces.com';
    case 'leetcode':
      return handle ? `https://leetcode.com/${encodeURIComponent(handle)}/` : 'https://leetcode.com';
    case 'gfg':
      return handle
        ? `https://auth.geeksforgeeks.org/user/${encodeURIComponent(handle)}/practice/`
        : 'https://www.geeksforgeeks.org';
    default:
      return null;
  }
}

export default function Dashboard() {
  const { user } = useAuth();
  const { groups, refreshGroups } = useGroups();
  const [modal, setModal] = useState(null);

  const totalSolved = PLATFORMS.reduce((sum, p) => {
    const v = user?.platforms?.[p.key]?.totalSolved;
    return sum + (typeof v === 'number' ? v : 0);
  }, 0);
  const anyConnected = PLATFORMS.some((p) => user?.platforms?.[p.key]?.handle);

  return (
    <div className="dashboard-grid">
      <div className="dashboard-top">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="sub">Your solved-problem progress across connected platforms.</p>
        </div>
        <div className="total-stat">
          <div className="total-stat-value">{anyConnected ? totalSolved : '—'}</div>
          <div className="total-stat-label">total solved</div>
        </div>
      </div>

      <div className="platform-row">
        {PLATFORMS.map((p) => {
          const stats = user?.platforms?.[p.key] || {};
          const connected = Boolean(stats.handle);
          const Icon = p.icon;
          return (
            <div
              className="platform-card platform-card-clickable"
              key={p.key}
              role="button"
              tabIndex={0}
              title={`Open ${p.label}${connected ? ` — @${stats.handle}` : ''} in a new tab`}
              onClick={() => window.open(getPlatformUrl(p.key, stats.handle), '_blank', 'noopener,noreferrer')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  window.open(getPlatformUrl(p.key, stats.handle), '_blank', 'noopener,noreferrer');
                }
              }}
            >
              <div className="platform-card-head">
                <span className="platform-icon" style={{ color: p.color }}>
                  <Icon size={16} strokeWidth={2.4} />
                </span>
                <span className="platform-name">{p.label}</span>
                <ExternalLink size={13} strokeWidth={2.3} className="platform-open-hint" />
              </div>
              <div className="platform-card-body">
                <ProgressRing
                  centerValue={connected ? stats.totalSolved ?? '—' : '—'}
                  centerLabel="solved"
                  segments={[
                    { value: stats.easySolved, color: DIFFICULTY_COLORS.easy },
                    { value: stats.mediumSolved, color: DIFFICULTY_COLORS.medium },
                    { value: stats.hardSolved, color: DIFFICULTY_COLORS.hard },
                  ]}
                />
                <div className="difficulty-legend">
                  <LegendRow color={DIFFICULTY_COLORS.easy} label="Easy" value={stats.easySolved} />
                  <LegendRow color={DIFFICULTY_COLORS.medium} label="Medium" value={stats.mediumSolved} />
                  <LegendRow color={DIFFICULTY_COLORS.hard} label="Hard" value={stats.hardSolved} />
                </div>
              </div>
              <div className="platform-card-foot">
                {connected ? (
                  <>
                    <span className="platform-status">@{stats.handle}</span>
                    {stats.lastSyncError && (
                      <span className="sync-warning" title={stats.lastSyncError}>
                        <AlertTriangle size={11} strokeWidth={2.4} /> Sync issue
                      </span>
                    )}
                  </>
                ) : (
                  <Link to="/settings/platforms" className="connect-pill" onClick={(e) => e.stopPropagation()}>
                    Connect in Settings
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <UpcomingContests />

      <div className="section-label">Quick actions</div>
      <div className="quick-actions-row">
        <button className="quick-action-card" onClick={() => setModal('create')}>
          <span className="quick-action-icon qa-coral"><Plus size={18} strokeWidth={2.3} /></span>
          <div>
            <div className="quick-action-title">Create a group</div>
            <div className="quick-action-sub">Start a new practice squad</div>
          </div>
        </button>
        <button className="quick-action-card" onClick={() => setModal('join')}>
          <span className="quick-action-icon qa-teal"><UserPlus size={18} strokeWidth={2.3} /></span>
          <div>
            <div className="quick-action-title">Join a group</div>
            <div className="quick-action-sub">Use an invite code</div>
          </div>
        </button>
        <Link to="/settings/platforms" className="quick-action-card">
          <span className="quick-action-icon qa-violet"><Settings size={18} strokeWidth={2.3} /></span>
          <div>
            <div className="quick-action-title">Connect platforms</div>
            <div className="quick-action-sub">Sync your solved counts</div>
          </div>
        </Link>
        <Link to="/extension" className="quick-action-card">
          <span className="quick-action-icon qa-amber"><Puzzle size={18} strokeWidth={2.3} /></span>
          <div>
            <div className="quick-action-title">Browser extension</div>
            <div className="quick-action-sub">Pin problems in one click</div>
          </div>
        </Link>
      </div>

      <div className="section-label">Your groups</div>
      {groups.length > 0 ? (
        <div className="groups-preview-grid">
          {groups.map((g) => (
            <Link to={`/groups/${g.id}`} className="group-preview-card" key={g.id}>
              <div className="group-preview-avatar">{g.name.slice(0, 1).toUpperCase()}</div>
              <div className="group-preview-info">
                <div className="group-preview-name">
                  {g.name}
                  {g.role === 'admin' && <span className="role-badge admin">admin</span>}
                </div>
                <div className="group-preview-meta">
                  <Users size={11} strokeWidth={2.4} /> {g.memberCount} member{g.memberCount === 1 ? '' : 's'}
                </div>
              </div>
              <ArrowRight size={15} strokeWidth={2.2} className="group-preview-arrow" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state-card">
          <h2>No groups yet</h2>
          <p>Create one, or join with a code from a friend, to start practicing together.</p>
        </div>
      )}

      {modal === 'create' && (
        <CreateGroupModal onClose={() => setModal(null)} onCreated={() => { setModal(null); refreshGroups(); }} />
      )}
      {modal === 'join' && <JoinGroupModal onClose={() => setModal(null)} />}
    </div>
  );
}

function LegendRow({ color, label, value }) {
  return (
    <div className="legend-row">
      <span className="dot" style={{ background: color }} />
      <span className="legend-label">{label}</span>
      <span className="legend-value">{typeof value === 'number' ? value : '—'}</span>
    </div>
  );
}
