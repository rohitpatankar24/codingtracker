import { useMemo } from 'react';
import { Pin, CheckCircle2, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { highlightCode } from '../utils/highlightCode';
import ChallengeCard from './ChallengeCard';

function timeLabel(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const DIFFICULTY_CLASS = { easy: 'diff-easy', medium: 'diff-medium', hard: 'diff-hard' };

export default function MessageItem({ message, isGroupAdmin = false }) {
  const { user } = useAuth();
  const isOwn = message.sender?._id === user?.id || message.sender === user?.id;
  const senderName = typeof message.sender === 'object' ? message.sender.name : 'Someone';
  const initials = senderName.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  const highlighted = useMemo(() => {
    if (message.type !== 'solution') return null;
    return highlightCode(message.solution.code, message.solution.language);
  }, [message.type, message.solution?.code, message.solution?.language]);

  // A challenge message is a live, self-updating card rather than static
  // content — it renders full-width, outside the usual chat-bubble shape,
  // so its timer/roster/actions have room to breathe.
  if (message.type === 'challenge') {
    return (
      <div className="message challenge-message">
        <div className="sender">
          {senderName} <span className="dot-sep">·</span> {timeLabel(message.createdAt)} started a challenge
        </div>
        <ChallengeCard challengeId={message.challenge?._id || message.challenge} isGroupAdmin={isGroupAdmin} />
      </div>
    );
  }

  return (
    <div className={`message${isOwn ? ' own' : ''}`}>
      <div className="message-row">
        {!isOwn && <div className="message-avatar">{initials}</div>}
        <div className="message-col">
          <div className="sender">
            {senderName} <span className="dot-sep">·</span> {timeLabel(message.createdAt)}
          </div>

          {message.type === 'text' && <div className="message-bubble">{message.text}</div>}

          {message.type === 'problem' && (
            <div className="message-bubble problem">
              <div className="problem-card">
                <div className="kicker"><Pin size={12} strokeWidth={2.6} /> Pinned problem</div>
                <div className="title">{message.problem.title}</div>
                <div className="meta-row">
                  <span className="platform-tag">{message.problem.platform}</span>
                  {message.problem.difficulty && (
                    <span className={`diff-tag ${DIFFICULTY_CLASS[message.problem.difficulty.toLowerCase()] || ''}`}>
                      {message.problem.difficulty}
                    </span>
                  )}
                  <a href={message.problem.url} target="_blank" rel="noreferrer">Open <ExternalLink size={11} strokeWidth={2.4} /></a>
                </div>
              </div>
            </div>
          )}

          {message.type === 'solution' && (
            <div className="message-bubble solution">
              <div className="problem-card">
                <div className="kicker"><CheckCircle2 size={12} strokeWidth={2.6} /> Solution</div>
                <div className="title">{message.problem.title}</div>
                <div className="meta-row">
                  <span className="platform-tag">{message.problem.platform}</span>
                  <a href={message.problem.url} target="_blank" rel="noreferrer">Open <ExternalLink size={11} strokeWidth={2.4} /></a>
                </div>
                <div className="code-header"><span>{highlighted?.language || message.solution.language}</span></div>
                <pre className="solution-code hljs">
                  <code dangerouslySetInnerHTML={{ __html: highlighted?.html || '' }} />
                </pre>
                {message.solution.explanation && <div className="solution-explanation">{message.solution.explanation}</div>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
