import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sigma, Braces, Code2, RefreshCw, Unlink, Loader2, ArrowLeft } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const PLATFORMS = [
  { key: 'codeforces', label: 'Codeforces', icon: Sigma, color: 'var(--cyan)', placeholder: 'tourist',
    note: 'Uses the official Codeforces API — the most reliable of the three.' },
  { key: 'leetcode', label: 'LeetCode', icon: Braces, color: 'var(--accent)', placeholder: 'your-leetcode-username',
    note: "Uses LeetCode's unofficial API. Works today, but undocumented — may break without notice." },
  { key: 'gfg', label: 'GeeksforGeeks', icon: Code2, color: 'var(--green)', placeholder: 'your-gfg-username',
    note: 'GfG has no API at all — this reads the public profile page directly, the most fragile of the three.' },
];

function timeAgo(iso) {
  if (!iso) return null;
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function PlatformSettings() {
  const { user, patchPlatforms } = useAuth();
  const [handleDrafts, setHandleDrafts] = useState({});
  const [busy, setBusy] = useState({});
  const [errors, setErrors] = useState({});

  const setBusyFor = (platform, state) => setBusy((prev) => ({ ...prev, [platform]: state }));
  const setErrorFor = (platform, message) => setErrors((prev) => ({ ...prev, [platform]: message }));

  const handleConnect = async (platform) => {
    const handle = (handleDrafts[platform] || '').trim();
    if (!handle) { setErrorFor(platform, 'Enter a handle first'); return; }
    setErrorFor(platform, null);
    setBusyFor(platform, 'connecting');
    try {
      const { data } = await api.put(`/users/me/platforms/${platform}`, { handle });
      patchPlatforms(data.platforms);
      if (data.syncError) setErrorFor(platform, data.syncError);
    } catch (err) {
      setErrorFor(platform, err.response?.data?.error || 'Could not connect');
    } finally {
      setBusyFor(platform, null);
    }
  };

  const handleResync = async (platform) => {
    setErrorFor(platform, null);
    setBusyFor(platform, 'syncing');
    try {
      const { data } = await api.post(`/users/me/platforms/${platform}/sync`);
      patchPlatforms(data.platforms);
      if (data.syncError) setErrorFor(platform, data.syncError);
    } catch (err) {
      setErrorFor(platform, err.response?.data?.error || 'Sync failed');
    } finally {
      setBusyFor(platform, null);
    }
  };

  const handleDisconnect = async (platform) => {
    setBusyFor(platform, 'disconnecting');
    try {
      const { data } = await api.delete(`/users/me/platforms/${platform}`);
      patchPlatforms(data.platforms);
      setErrorFor(platform, null);
      setHandleDrafts((prev) => ({ ...prev, [platform]: '' }));
    } catch (err) {
      setErrorFor(platform, err.response?.data?.error || 'Could not disconnect');
    } finally {
      setBusyFor(platform, null);
    }
  };

  return (
    <div className="dashboard-grid" style={{ maxWidth: 720 }}>
      <div className="page-back-row">
        <Link to="/" className="icon-btn home-btn"><ArrowLeft size={15} strokeWidth={2.4} /> Home</Link>
      </div>
      <h1>Connect your platforms</h1>
      <p className="sub">
        Link your handles so your solved-problem progress shows up on the dashboard. Each platform
        syncs independently — feel free to connect just one.
      </p>

      {PLATFORMS.map((p) => {
        const stats = user?.platforms?.[p.key] || {};
        const connected = Boolean(stats.handle);
        const Icon = p.icon;
        const isBusy = Boolean(busy[p.key]);
        const error = errors[p.key];

        return (
          <div className="ext-card" key={p.key}>
            <div className="platform-card-head" style={{ marginBottom: 12 }}>
              <span className="platform-icon" style={{ color: p.color }}><Icon size={16} strokeWidth={2.4} /></span>
              <span className="platform-name">{p.label}</span>
              {connected && <span className="connected-pill">{stats.lastSyncError ? 'Sync issue' : 'Connected'}</span>}
            </div>
            <p className="ext-card-body" style={{ marginBottom: 14 }}>{p.note}</p>

            {connected ? (
              <>
                <div className="platform-settings-stats">
                  <div>
                    <span className="stat-num">{stats.totalSolved ?? '—'}</span>
                    <span className="stat-label">solved</span>
                  </div>
                  <div className="platform-settings-handle">
                    @{stats.handle}
                    {stats.lastSyncedAt && <span className="synced-at"> · synced {timeAgo(stats.lastSyncedAt)}</span>}
                  </div>
                </div>
                {(error || stats.lastSyncError) && (
                  <div className="form-error" style={{ marginTop: 10 }}>{error || stats.lastSyncError}</div>
                )}
                <div className="platform-settings-actions">
                  <button className="btn btn-ghost" onClick={() => handleResync(p.key)} disabled={isBusy}>
                    {busy[p.key] === 'syncing' ? <Loader2 size={14} strokeWidth={2.4} className="spin" /> : <RefreshCw size={14} strokeWidth={2.4} />}
                    Resync
                  </button>
                  <button className="btn btn-danger" onClick={() => handleDisconnect(p.key)} disabled={isBusy}>
                    <Unlink size={14} strokeWidth={2.4} /> Disconnect
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="platform-settings-connect-row">
                  <input type="text" placeholder={p.placeholder} value={handleDrafts[p.key] || ''}
                    onChange={(e) => setHandleDrafts((prev) => ({ ...prev, [p.key]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && handleConnect(p.key)} />
                  <button className="btn btn-primary" onClick={() => handleConnect(p.key)} disabled={isBusy}>
                    {busy[p.key] === 'connecting' ? <Loader2 size={14} strokeWidth={2.4} className="spin" /> : null}
                    Connect
                  </button>
                </div>
                {error && <div className="form-error" style={{ marginTop: 10 }}>{error}</div>}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
