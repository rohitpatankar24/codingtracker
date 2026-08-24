import { useState } from 'react';

const PLATFORM_OPTIONS = ['leetcode', 'codeforces', 'gfg', 'other'];

export default function PinProblemModal({ onClose, onSubmit }) {
  const [platform, setPlatform] = useState('leetcode');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) { setError('Title and link are both required'); return; }
    onSubmit({ type: 'problem', problem: { platform, title: title.trim(), url: url.trim(), difficulty: difficulty || null } });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Pin a problem</h3>
        <p className="modal-sub">Share it with the group so you can discuss it together.</p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="pp-platform">Platform</label>
            <select id="pp-platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORM_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pp-title">Problem title</label>
            <input id="pp-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Two Sum" autoFocus />
          </div>
          <div className="field">
            <label htmlFor="pp-url">Link</label>
            <input id="pp-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://leetcode.com/problems/two-sum/" />
          </div>
          <div className="field">
            <label htmlFor="pp-diff">Difficulty (optional)</label>
            <input id="pp-diff" type="text" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} placeholder="Medium" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Pin to chat</button>
          </div>
        </form>
      </div>
    </div>
  );
}
