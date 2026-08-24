import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Puzzle, Copy, Check, RefreshCw, ArrowLeft } from 'lucide-react';
import api from '../api/axios';

export default function ExtensionConnect() {
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const apiBase = window.location.origin;

  const generateToken = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/auth/extension-token');
      setToken(data.token);
      setCopied(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not generate a token');
    } finally {
      setLoading(false);
    }
  };

  const copyToken = () => {
    if (!token) return;
    navigator.clipboard.writeText(token).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="dashboard-grid" style={{ maxWidth: 720 }}>
      <div className="page-back-row">
        <Link to="/" className="icon-btn home-btn"><ArrowLeft size={15} strokeWidth={2.4} /> Home</Link>
      </div>
      <div className="ext-header">
        <span className="ext-icon"><Puzzle size={20} strokeWidth={2.2} /></span>
        <div>
          <h1>Browser extension</h1>
          <p className="sub">
            Pin whatever LeetCode, Codeforces, or GeeksforGeeks problem you're looking at straight
            into a group chat — no copy-pasting the link.
          </p>
        </div>
      </div>

      <div className="ext-card">
        <h3 className="ext-card-title">1. Load the extension</h3>
        <p className="ext-card-body">
          In Chrome, go to <code>chrome://extensions</code>, turn on <strong>Developer mode</strong>{' '}
          (top right), click <strong>Load unpacked</strong>, and select the <code>extension</code>{' '}
          folder from the project.
        </p>
      </div>

      <div className="ext-card">
        <h3 className="ext-card-title">2. Connect it to your account</h3>
        <p className="ext-card-body">
          Generate a token below, then paste it into the extension's popup along with this site's
          address. You only need to do this once — it stays connected for 90 days.
        </p>
        <div className="ext-token-row">
          <div className="field" style={{ flex: 1, marginBottom: 0 }}>
            <label>Site address (API base URL)</label>
            <input type="text" readOnly value={apiBase} onFocus={(e) => e.target.select()} />
          </div>
        </div>
        {error && <div className="form-error" style={{ marginTop: 14 }}>{error}</div>}
        {token ? (
          <div className="ext-token-row" style={{ marginTop: 14 }}>
            <div className="field" style={{ flex: 1, marginBottom: 0 }}>
              <label>Extension token — paste this into the popup</label>
              <input type="text" readOnly value={token} onFocus={(e) => e.target.select()}
                style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }} />
            </div>
            <button className="btn btn-ghost" onClick={copyToken} style={{ marginTop: 20 }}>
              {copied ? <Check size={14} strokeWidth={2.6} /> : <Copy size={14} strokeWidth={2.4} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={generateToken} disabled={loading} style={{ marginTop: 14 }}>
            <RefreshCw size={14} strokeWidth={2.4} /> {loading ? 'Generating…' : 'Generate token'}
          </button>
        )}
        <p className="ext-warning">
          Treat this token like a password — anyone with it can post messages to your groups as
          you. Only paste it into the extension's own popup.
        </p>
      </div>

      <div className="ext-card">
        <h3 className="ext-card-title">3. Pin from any problem page</h3>
        <p className="ext-card-body">
          Open a problem on LeetCode, Codeforces, or GeeksforGeeks, click the extension icon in
          your toolbar, pick a group, and hit <strong>Pin to chat</strong>.
        </p>
      </div>
    </div>
  );
}
