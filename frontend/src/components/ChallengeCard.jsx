import { useEffect, useState, useMemo, useCallback } from 'react';
import { Swords, ExternalLink, Trophy, Clock, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';
import api from '../api/axios';
import { getSocket } from '../api/socket';
import { useAuth } from '../context/AuthContext';

function formatDuration(seconds) {
  if (seconds == null) return '—';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function statusLabel(status) {
  switch (status) {
    case 'pending':
      return 'Solving…';
    case 'solved_awaiting_code':
      return 'Solved — submitting code';
    case 'complete':
      return 'Done';
    case 'timed_out':
      return 'Timed out';
    default:
      return status;
  }
}

export default function ChallengeCard({ challengeId, isGroupAdmin = false }) {
  const { user } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now());
  const [codeDraft, setCodeDraft] = useState('');
  const [langDraft, setLangDraft] = useState('');
  const [submittingCode, setSubmittingCode] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback(() => {
    api
      .get(`/challenges/${challengeId}`)
      .then(({ data }) => setChallenge(data.challenge))
      .catch((err) => setError(err.response?.data?.error || 'Could not load this challenge'));
  }, [challengeId]);

  useEffect(() => {
    load();
    const socket = getSocket();
    const handleUpdate = (updated) => {
      if (updated.id === challengeId) setChallenge(updated);
    };
    socket.on('challenge:update', handleUpdate);
    return () => socket.off('challenge:update', handleUpdate);
  }, [challengeId, load]);

  // Only run a ticking clock while it's actually needed (someone's timer is
  // running) rather than re-rendering this card every second forever.
  const anyoneRunning = challenge?.participants?.some((p) => p.status === 'pending');
  useEffect(() => {
    if (!anyoneRunning) return undefined;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [anyoneRunning]);

  const myEntry = useMemo(
    () => challenge?.participants?.find((p) => String(p.user?._id || p.user) === String(user?.id)),
    [challenge, user]
  );

  if (error) {
    return (
      <div className="challenge-card">
        <div className="form-error">{error}</div>
      </div>
    );
  }
  if (!challenge) {
    return (
      <div className="challenge-card">
        <p className="members-empty">Loading challenge…</p>
      </div>
    );
  }

  const isGfg = challenge.problem.platform === 'gfg';
  const isClosed = challenge.status === 'closed';
  const canEnd = !isClosed && (isGroupAdmin || String(challenge.createdBy) === String(user?.id));

  const handleStart = () => {
    // Open the problem tab synchronously, in direct response to the click,
    // so browsers don't treat it as an unrequested popup — then fire the
    // API call to actually start the timer.
    window.open(challenge.problem.url, '_blank', 'noopener,noreferrer');
    setActionError('');
    api.post(`/challenges/${challengeId}/start`).catch((err) => {
      setActionError(err.response?.data?.error || 'Could not start the challenge');
    });
  };

  const handleMarkSolvedManually = () => {
    setActionError('');
    api.post(`/challenges/${challengeId}/mark-solved-manual`).catch((err) => {
      setActionError(err.response?.data?.error || 'Could not mark this as solved');
    });
  };

  const handleSubmitCode = async () => {
    if (!codeDraft.trim()) {
      setActionError('Paste your code first');
      return;
    }
    setActionError('');
    setSubmittingCode(true);
    try {
      await api.post(`/challenges/${challengeId}/submit-code`, {
        code: codeDraft,
        language: langDraft || null,
      });
      setCodeDraft('');
    } catch (err) {
      setActionError(err.response?.data?.error || 'Could not submit your code');
    } finally {
      setSubmittingCode(false);
    }
  };

  const handleClose = () => {
    setActionError('');
    api.post(`/challenges/${challengeId}/close`).catch((err) => {
      setActionError(err.response?.data?.error || 'Could not end the challenge');
    });
  };

  return (
    <div className="challenge-card">
      <div className="challenge-header">
        <span className="challenge-icon">
          <Swords size={16} strokeWidth={2.3} />
        </span>
        <div className="challenge-header-text">
          <div className="challenge-title">{challenge.title}</div>
          <div className="challenge-problem-line">
            {challenge.problem.title}
            <span className="platform-tag" style={{ marginLeft: 6 }}>
              {challenge.problem.platform}
            </span>
            {challenge.problem.difficulty && (
              <span className="platform-tag" style={{ marginLeft: 6 }}>
                {challenge.problem.difficulty}
              </span>
            )}
            <a href={challenge.problem.url} target="_blank" rel="noreferrer" style={{ marginLeft: 8 }}>
              Open <ExternalLink size={11} strokeWidth={2.4} />
            </a>
          </div>
        </div>
        <span className={`challenge-status-pill ${isClosed ? 'closed' : 'open'}`}>
          {isClosed ? 'Closed' : challenge.durationMinutes ? `${challenge.durationMinutes} min limit` : 'Open'}
        </span>
      </div>

      {actionError && <div className="form-error" style={{ marginTop: 10 }}>{actionError}</div>}

      {/* --- My status / actions --- */}
      {!isClosed && !myEntry && (
        <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={handleStart}>
          <Clock size={14} strokeWidth={2.4} />
          Start challenge
        </button>
      )}

      {!isClosed && myEntry?.status === 'pending' && (
        <div className="challenge-my-timer">
          <Loader2 size={14} strokeWidth={2.4} className="spin" />
          <span>
            Solving… <strong>{formatDuration((now - new Date(myEntry.startedAt).getTime()) / 1000)}</strong>
            {myEntry.platformVerified
              ? ' — we\u2019ll detect your accepted submission automatically'
              : ' — click below once you\u2019ve solved it'}
          </span>
          {isGfg && (
            <button className="btn btn-ghost" style={{ marginLeft: 10 }} onClick={handleMarkSolvedManually}>
              I solved it
            </button>
          )}
        </div>
      )}

      {!isClosed && myEntry?.status === 'solved_awaiting_code' && (
        <div className="challenge-code-submit">
          <div className="challenge-solved-banner">
            <CheckCircle2 size={14} strokeWidth={2.4} />
            Solved in {formatDuration(myEntry.timeTakenSeconds)}
            {!myEntry.platformVerified && <span className="unverified-tag">self-reported</span>}
            — paste your code so Gemini can judge its complexity.
          </div>
          <div className="field-row">
            <div className="field" style={{ flex: 1, marginBottom: 8 }}>
              <input
                type="text"
                placeholder="language (e.g. python)"
                value={langDraft}
                onChange={(e) => setLangDraft(e.target.value)}
              />
            </div>
          </div>
          <textarea
            className="code"
            rows={6}
            placeholder="Paste your accepted solution here…"
            value={codeDraft}
            onChange={(e) => setCodeDraft(e.target.value)}
          />
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={handleSubmitCode} disabled={submittingCode}>
            {submittingCode ? (
              <>
                <Loader2 size={14} strokeWidth={2.4} className="spin" /> Analyzing…
              </>
            ) : (
              'Submit for complexity check'
            )}
          </button>
        </div>
      )}

      {myEntry?.status === 'complete' && (
        <div className="challenge-complexity-result">
          {myEntry.complexity ? (
            <>
              <span className="diff-chip diff-chip-medium">{myEntry.complexity}</span>
              <span className="challenge-complexity-note">{myEntry.complexityJustification}</span>
            </>
          ) : (
            <span className="challenge-complexity-note">
              <AlertTriangle size={12} strokeWidth={2.4} /> AI couldn't classify this submission
              {myEntry.complexityError ? `: ${myEntry.complexityError}` : ''}
            </span>
          )}
        </div>
      )}

      {/* --- Roster --- */}
      <div className="challenge-roster">
        {challenge.participants.map((p) => (
          <div className="challenge-participant-row" key={p.user?._id || p.user}>
            <span className="challenge-participant-name">
              {String(p.user?._id || p.user) === String(user?.id) ? 'You' : p.user?.name || 'Member'}
            </span>
            <span className={`challenge-status-chip status-${p.status}`}>{statusLabel(p.status)}</span>
            {p.status === 'complete' && p.complexity && <span className="challenge-mini-complexity">{p.complexity}</span>}
            {p.timeTakenSeconds != null && p.status !== 'pending' && (
              <span className="challenge-mini-time">{formatDuration(p.timeTakenSeconds)}</span>
            )}
          </div>
        ))}
        {challenge.participants.length === 0 && (
          <p className="members-empty">Nobody has started yet — be the first.</p>
        )}
      </div>

      {/* --- Final ranking --- */}
      {isClosed && challenge.ranking && (
        <div className="challenge-final-ranking">
          <div className="challenge-final-label">
            <Trophy size={13} strokeWidth={2.4} /> Final ranking
          </div>
          {challenge.ranking.length === 0 && (
            <p className="members-empty">Nobody finished in time.</p>
          )}
          {challenge.ranking.map((r, i) => (
            <div className="challenge-ranking-row" key={r.user?._id || r.user || i}>
              <span className="challenge-rank-num">{i + 1}</span>
              <span className="challenge-participant-name">
                {String(r.user?._id || r.user) === String(user?.id) ? 'You' : r.user?.name || 'Member'}
                {i === 0 && ' \uD83C\uDFC6'}
              </span>
              <span className="diff-chip diff-chip-medium">{r.complexity || 'unclassified'}</span>
              <span className="challenge-mini-time">{formatDuration(r.timeTakenSeconds)}</span>
            </div>
          ))}
        </div>
      )}

      {canEnd && (
        <button className="btn btn-ghost" style={{ marginTop: 12 }} onClick={handleClose}>
          End challenge now
        </button>
      )}
    </div>
  );
}
