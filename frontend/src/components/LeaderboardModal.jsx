import { useEffect, useState } from 'react';
import { Trophy, Sigma, Braces, Code2, Info } from 'lucide-react';
import api from '../api/axios';

const PLATFORM_ICONS = { codeforces: Sigma, leetcode: Braces, gfg: Code2 };
const RANK_STYLES = ['rank-gold', 'rank-silver', 'rank-bronze'];

function initialsOf(name) {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

export default function LeaderboardModal({ groupId, onClose }) {
  const [rows, setRows] = useState(null);
  const [weights, setWeights] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/groups/${groupId}/leaderboard`)
      .then(({ data }) => { setRows(data.leaderboard); setWeights(data.weights); })
      .catch((err) => setError(err.response?.data?.error || 'Could not load the leaderboard'));
  }, [groupId]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal leaderboard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="leaderboard-header">
          <span className="leaderboard-trophy"><Trophy size={18} strokeWidth={2.2} /></span>
          <div>
            <h3>Leaderboard</h3>
            <p className="modal-sub" style={{ margin: 0 }}>Ranked by a difficulty-weighted score, not just solved count.</p>
          </div>
        </div>
        {weights && (
          <div className="weight-legend">
            <Info size={12} strokeWidth={2.3} />
            <span>Score = Easy×{weights.easy} + Medium×{weights.medium} + Hard×{weights.hard} — a Hard problem counts for more than an Easy one.</span>
          </div>
        )}
        {error && <div className="form-error">{error}</div>}
        {!rows && !error && <p className="members-empty">Loading…</p>}
        {rows && rows.length === 0 && <p className="members-empty">No members yet.</p>}
        {rows && rows.length > 0 && (
          <div className="leaderboard-list">
            {rows.map((row, i) => (
              <div className="leaderboard-row" key={row.userId}>
                <div className={`leaderboard-rank ${RANK_STYLES[i] || ''}`}>{i + 1}</div>
                <div className="leaderboard-avatar">{initialsOf(row.name)}</div>
                <div className="leaderboard-info">
                  <div className="leaderboard-name">{row.name}</div>
                  {row.anyConnected ? (
                    <>
                      <div className="leaderboard-breakdown">
                        {Object.entries(row.platformBreakdown).filter(([, v]) => typeof v === 'number').map(([platform, v]) => {
                          const Icon = PLATFORM_ICONS[platform];
                          return <span className="leaderboard-chip" key={platform}><Icon size={11} strokeWidth={2.4} />{v}</span>;
                        })}
                      </div>
                      <div className="difficulty-chips">
                        <span className="diff-chip diff-chip-easy">{row.difficultyBreakdown.easy}E</span>
                        <span className="diff-chip diff-chip-medium">{row.difficultyBreakdown.medium}M</span>
                        <span className="diff-chip diff-chip-hard">{row.difficultyBreakdown.hard}H</span>
                      </div>
                    </>
                  ) : (
                    <div className="leaderboard-breakdown leaderboard-none">No platforms connected</div>
                  )}
                </div>
                <div className="leaderboard-score-col">
                  <div className="leaderboard-total">{row.anyConnected ? row.weightedScore : '—'}</div>
                  {row.anyConnected && <div className="leaderboard-raw">{row.totalSolved} solved</div>}
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
