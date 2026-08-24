import { useEffect, useState } from 'react';
import { Sigma, Braces, AlertTriangle, ExternalLink, CalendarClock } from 'lucide-react';
import api from '../api/axios';

const PLATFORM_META = {
  codeforces: { label: 'Codeforces', icon: Sigma, color: 'var(--cyan)' },
  leetcode: { label: 'LeetCode', icon: Braces, color: 'var(--accent)' },
};

function formatCountdown(startTime) {
  const diffMs = new Date(startTime).getTime() - Date.now();
  if (diffMs <= 0) return 'starting now';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${minutes}m`;
  return `in ${minutes}m`;
}

function formatDateTime(startTime) {
  return new Date(startTime).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function UpcomingContests() {
  const [contests, setContests] = useState(null);
  const [errors, setErrors] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [, setTick] = useState(0);

  useEffect(() => {
    api.get('/contests')
      .then(({ data }) => { setContests(data.contests); setErrors(data.errors || []); })
      .catch((err) => setLoadError(err.response?.data?.error || 'Could not load upcoming contests'));
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(interval);
  }, []);

  if (loadError) return null;

  return (
    <>
      <div className="section-label">Upcoming contests</div>
      {errors.length > 0 && (
        <div className="contest-partial-warning">
          <AlertTriangle size={12} strokeWidth={2.4} />
          {errors.map((e) => PLATFORM_META[e.platform]?.label || e.platform).join(' and ')} couldn't be loaded right now — showing what's available.
        </div>
      )}
      {contests === null && <p className="members-empty">Loading contests…</p>}
      {contests && contests.length === 0 && (
        <div className="empty-state-card" style={{ marginBottom: 24 }}>
          <h2>No upcoming contests found</h2>
          <p>Check back later, or visit the platforms directly.</p>
        </div>
      )}
      {contests && contests.length > 0 && (
        <div className="contest-list">
          {contests.slice(0, 6).map((c) => {
            const meta = PLATFORM_META[c.platform] || { label: c.platform, icon: CalendarClock, color: 'var(--text-dim)' };
            const Icon = meta.icon;
            return (
              <a href={c.url} target="_blank" rel="noreferrer" className="contest-card" key={c.id}>
                <span className="contest-icon" style={{ color: meta.color }}><Icon size={15} strokeWidth={2.3} /></span>
                <div className="contest-info">
                  <div className="contest-name">{c.name}</div>
                  <div className="contest-datetime">{formatDateTime(c.startTime)}</div>
                </div>
                <div className="contest-countdown">{formatCountdown(c.startTime)}</div>
                <ExternalLink size={13} strokeWidth={2.2} className="contest-open-hint" />
              </a>
            );
          })}
        </div>
      )}
    </>
  );
}
