import { useState } from 'react';

const PLATFORM_OPTIONS = ['leetcode', 'codeforces', 'gfg', 'other'];

export default function ShareSolutionModal({ onClose, onSubmit }) {
  const [platform, setPlatform] = useState('leetcode');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [language, setLanguage] = useState('');
  const [code, setCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !url.trim() || !code.trim()) { setError('Problem title, link, and code are all required'); return; }
    onSubmit({
      type: 'solution',
      problem: { platform, title: title.trim(), url: url.trim(), difficulty: null },
      solution: { language: language.trim() || 'plaintext', code, explanation: explanation.trim() },
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Share a solution</h3>
        <p className="modal-sub">Post your approach alongside the problem it solves.</p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="sp-platform">Platform</label>
            <select id="sp-platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORM_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="sp-title">Problem title</label>
            <input id="sp-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Two Sum" autoFocus />
          </div>
          <div className="field">
            <label htmlFor="sp-url">Link</label>
            <input id="sp-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://leetcode.com/problems/two-sum/" />
          </div>
          <div className="field">
            <label htmlFor="sp-lang">Language</label>
            <input id="sp-lang" type="text" value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="python" />
          </div>
          <div className="field">
            <label htmlFor="sp-code">Code</label>
            <textarea id="sp-code" className="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="def twoSum(nums, target): ..." rows={8} />
          </div>
          <div className="field">
            <label htmlFor="sp-explain">Explanation (optional)</label>
            <textarea id="sp-explain" value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Hashmap of value -> index, one pass…" />
          </div>
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Share to chat</button>
          </div>
        </form>
      </div>
    </div>
  );
}
