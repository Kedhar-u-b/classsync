import { useState, useEffect, useRef } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { emitTyping } from '../../api/socket.js';
import { socket } from '../../api/socket.js';
import { Send, Video, ChevronUp } from 'lucide-react';

let typingTimeout;

export default function ChatTab({ groupId }) {
  const { messages, user, prependMessages } = useStore();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [typingUser, setTypingUser] = useState('');
  const [showJitsi, setShowJitsi] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    socket.on('user-typing', ({ userName, isTyping }) => {
      setTypingUser(isTyping ? userName : '');
    });
    return () => socket.off('user-typing');
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await api.post(`/api/groups/${groupId}/messages`, { text });
      setText('');
    } catch (err) { console.error(err); }
    finally { setSending(false); }
  };

  const handleTyping = (val) => {
    setText(val);
    emitTyping(groupId, user?.name, true);
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => emitTyping(groupId, user?.name, false), 1500);
  };

  const loadMore = async () => {
    if (!messages.length || loadingMore) return;
    setLoadingMore(true);
    try {
      const oldest = messages[0].createdAt;
      const res = await api.get(`/api/groups/${groupId}/messages?before=${oldest}&limit=50`);
      if (res.data.length < 50) setHasMore(false);
      prependMessages(res.data);
    } catch (err) { console.error(err); }
    finally { setLoadingMore(false); }
  };

  const formatTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

  const getInitial = (name) => name?.[0]?.toUpperCase() || '?';

  if (showJitsi) {
    const roomName = `classsync-${groupId}`;
    return (
      <div style={{ height: 'calc(100vh - 220px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="flex justify-between items-center">
          <h3 style={{ fontWeight: 700 }}>Video Call</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowJitsi(false)}>← Back to Chat</button>
        </div>
        <iframe
          src={`https://meet.jit.si/${roomName}`}
          title="Video Call"
          allow="camera; microphone; fullscreen; display-capture"
          style={{ flex: 1, border: 'none', borderRadius: 12 }}
        />
      </div>
    );
  }

  return (
    <div className="chat-container card" style={{ padding: 0, overflow: 'hidden' }}>
      {/* Chat Header */}
      <div className="flex justify-between items-center" style={{ padding: '12px 16px', borderBottom: '1px solid var(--glass-border)' }}>
        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Group Chat</span>
        <button className="btn btn-secondary btn-sm" onClick={() => setShowJitsi(true)}>
          <Video size={14} /> Start Video Call
        </button>
      </div>

      {/* Load More */}
      {hasMore && messages.length >= 50 && (
        <div style={{ textAlign: 'center', padding: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? <><div className="spinner" /> Loading...</> : <><ChevronUp size={14} /> Load older messages</>}
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <div className="empty-state-icon">💬</div>
            <h3>No messages yet</h3>
            <p>Say hello to your group!</p>
          </div>
        )}
        {messages.map((msg) => {
          const isMine = msg.senderId === user?.uid;
          return (
            <div key={msg._id} className={`message-bubble ${isMine ? 'mine' : ''}`}>
              <div className="avatar avatar-sm">{getInitial(msg.senderName)}</div>
              <div className="message-content">
                {!isMine && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 3 }}>{msg.senderName}</div>}
                <div className="message-text">{msg.text}</div>
                <div className="message-meta">{formatTime(msg.createdAt)}</div>
              </div>
            </div>
          );
        })}
        {typingUser && (
          <div className="message-bubble">
            <div className="avatar avatar-sm">{typingUser[0]}</div>
            <div style={{ padding: '10px 14px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px 12px 12px 12px' }}>
              <div className="ai-typing"><span/><span/><span/></div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form className="chat-input-area" onSubmit={handleSend}>
        <textarea
          className="input"
          placeholder="Type a message..."
          value={text}
          onChange={e => handleTyping(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); } }}
          style={{ resize: 'none', minHeight: 40, maxHeight: 120, flex: 1 }}
          rows={1}
        />
        <button type="submit" disabled={sending || !text.trim()} className="btn btn-primary btn-icon">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
