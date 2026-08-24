import { useEffect, useRef, useState, useCallback } from 'react';
import { Pin, CheckCircle2, Send, Swords } from 'lucide-react';
import api from '../api/axios';
import { getSocket } from '../api/socket';
import MessageItem from './MessageItem';
import PinProblemModal from './PinProblemModal';
import ShareSolutionModal from './ShareSolutionModal';
import CreateChallengeModal from './CreateChallengeModal';

export default function ChatWindow({ groupId, isGroupAdmin = false }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [modal, setModal] = useState(null); // 'pin' | 'solution' | 'challenge' | null
  const [sendError, setSendError] = useState('');
  const scrollRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setMessages([]);

    api.get(`/groups/${groupId}/messages`).then(({ data }) => {
      if (!cancelled) {
        setMessages(data.messages);
        scrollToBottom();
      }
    });

    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const handleNew = (message) => {
      setMessages((prev) => {
        if (message.group !== groupId) return prev;
        // Defends against the same event ever being delivered to more than
        // one active listener (e.g. React 18 StrictMode's dev-mode
        // mount→cleanup→mount cycle briefly overlapping two listener
        // registrations) — without this, a single pin/challenge/message
        // could render twice even though the server only sent it once.
        const messageId = message.id || message._id;
        const alreadyHave = prev.some((m) => (m.id || m._id) === messageId);
        if (alreadyHave) return prev;
        return [...prev, message];
      });
      scrollToBottom();
    };

    socket.on('message:new', handleNew);
    socket.emit('group:join', { groupId }, (res) => {
      if (!res?.ok) setSendError(res?.error || 'Could not join this group\u2019s chat room');
    });

    return () => {
      cancelled = true;
      socket.emit('group:leave', { groupId });
      socket.off('message:new', handleNew);
    };
  }, [groupId, scrollToBottom]);

  const send = (payload) => {
    setSendError('');
    const socket = getSocket();
    socket.emit('message:send', { groupId, ...payload }, (res) => {
      if (!res?.ok) setSendError(res?.error || 'Message failed to send');
    });
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    send({ type: 'text', text: draft.trim() });
    setDraft('');
  };

  // Challenges are created via a dedicated REST endpoint (not the generic
  // socket 'message:send'), since creating one atomically creates both the
  // Challenge document and its announcement chat message server-side.
  const handleCreateChallenge = async (payload) => {
    await api.post(`/groups/${groupId}/challenges`, payload);
  };

  return (
    <div className="chat-column">
      <div className="chat-messages" ref={scrollRef}>
        {messages.map((m) => (
          <MessageItem key={m.id || m._id} message={m} isGroupAdmin={isGroupAdmin} />
        ))}
      </div>

      {sendError && <div className="form-error" style={{ padding: '0 20px' }}>{sendError}</div>}

      <form className="chat-composer" onSubmit={handleTextSubmit}>
        <button type="button" className="icon-btn" onClick={() => setModal('pin')} title="Pin a problem">
          <Pin size={14} strokeWidth={2.4} /> Pin
        </button>
        <button type="button" className="icon-btn" onClick={() => setModal('solution')} title="Share a solution">
          <CheckCircle2 size={14} strokeWidth={2.4} /> Solution
        </button>
        <button type="button" className="icon-btn" onClick={() => setModal('challenge')} title="Start a challenge">
          <Swords size={14} strokeWidth={2.4} /> Challenge
        </button>
        <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message the group…" />
        <button type="submit" className="btn btn-primary">
          <Send size={14} strokeWidth={2.4} /> Send
        </button>
      </form>

      {modal === 'pin' && <PinProblemModal onClose={() => setModal(null)} onSubmit={send} />}
      {modal === 'solution' && <ShareSolutionModal onClose={() => setModal(null)} onSubmit={send} />}
      {modal === 'challenge' && (
        <CreateChallengeModal onClose={() => setModal(null)} onSubmit={handleCreateChallenge} />
      )}
    </div>
  );
}
