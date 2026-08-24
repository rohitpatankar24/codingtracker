import { useState } from 'react';

const PLATFORM_OPTIONS = ['codeforces', 'leetcode', 'gfg'];
const DURATION_OPTIONS = [
  { label: '15 minutes', value: 15 },
  { label: '30 minutes', value: 30 },
  { label: '1 hour', value: 60 },
  { label: 'No time limit', value: '' },
];

export default function CreateChallengeModal({ onClose, onSubmit }) {
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('codeforces');
  const [problemTitle, setProblemTitle] = useState('');
  const [url, setUrl] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [duration, setDuration] = useState(30);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !problemTitle.trim() || !url.trim()) {
      setError('Challenge name, problem title, and link are all required');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        problem: {
          platform,
          title: problemTitle.trim(),
          url: url.trim(),
          difficulty: difficulty || null,
        },
        durationMinutes: duration === '' ? null : Number(duration),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create the challenge');
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Start a challenge</h3>
        <p className="modal-sub">
          Everyone races to solve the same problem — timed automatically for Codeforces and
          LeetCode, ranked by time complexity first and speed second.
        </p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="ch-title">Challenge name</label>
            <input
              id="ch-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Friday two-pointer showdown"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="ch-platform">Platform</label>
            <select id="ch-platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORM_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ch-problem-title">Problem title</label>
            <input
              id="ch-problem-title"
              type="text"
              value={problemTitle}
              onChange={(e) => setProblemTitle(e.target.value)}
              placeholder="Two Sum"
            />
          </div>
          <div className="field">
            <label htmlFor="ch-url">Problem link</label>
            <input
              id="ch-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://leetcode.com/problems/two-sum/"
            />
            {platform !== 'gfg' && (
              <p className="field-hint">
                Needs to be the exact problem page link — it's how we detect an accepted solve
                automatically.
              </p>
            )}
          </div>
          <div className="field">
            <label htmlFor="ch-difficulty">Difficulty (optional)</label>
            <input
              id="ch-difficulty"
              type="text"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              placeholder="Medium"
            />
          </div>
          <div className="field">
            <label htmlFor="ch-duration">Time limit</label>
            <select id="ch-duration" value={duration} onChange={(e) => setDuration(e.target.value)}>
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {platform === 'gfg' && (
            <p className="field-hint" style={{ marginTop: -6, marginBottom: 14 }}>
              GeeksforGeeks has no submission API, so completion for this challenge is
              self-reported — participants click "I solved it" themselves rather than being timed
              automatically.
            </p>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting…' : 'Post challenge'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
