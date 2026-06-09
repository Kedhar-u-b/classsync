import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'What assignments are due this week?',
  'Summarize all my pending tasks',
  'Which assignment has the highest priority?',
  'What exams are coming up?',
];

export default function AIAssistant({ groupId }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I'm your ClassSync AI assistant 🎓 I have context about your group's assignments, exams, and schedules. Ask me anything!" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (question) => {
    const q = question || input.trim();
    if (!q || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: q }]);
    setLoading(true);

    const assistantMsg = { role: 'assistant', content: '' };
    setMessages(prev => [...prev, assistantMsg]);

    try {
      const token = localStorage.getItem('classsync_token');
      const response = await fetch(`${API_URL}/api/ai/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q, groupId }),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.chunk) {
                setMessages(prev => {
                  const updated = [...prev];
                  updated[updated.length - 1] = { role: 'assistant', content: updated[updated.length - 1].content + data.chunk };
                  return updated;
                });
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      let errorMsg = 'Sorry, I encountered an error.';
      try {
        // Try to parse error from non-streamed JSON response (e.g. 503 key missing)
        const text = await response.text().catch(() => '');
        const json = JSON.parse(text);
        if (json?.error) errorMsg = `⚠️ ${json.error}`;
      } catch {}
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: errorMsg };
        return updated;
      });
    } finally { setLoading(false); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 220px)', gap: 0 }}>
      {/* Header */}
      <div className="flex items-center gap-3 card p-4" style={{ marginBottom: 16, borderRadius: 12 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, var(--accent), var(--accent-2))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Sparkles size={20} color="white" />
        </div>
        <div>
          <div style={{ fontWeight: 700 }}>ClassSync AI</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Powered by Gemini 2.0 Flash · Live group context</div>
        </div>
        <div className="badge badge-green" style={{ marginLeft: 'auto' }}>● Online</div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: 12 }}>
        {messages.map((msg, i) => (
          <div key={i} className={`ai-message ${msg.role}`}>
            {msg.role === 'assistant' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Bot size={14} color="var(--accent-light)" />
                <span style={{ fontSize: '0.72rem', color: 'var(--accent-light)', fontWeight: 600 }}>ClassSync AI</span>
              </div>
            )}
            <div style={{ fontSize: '0.9rem', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {msg.content || (loading && i === messages.length - 1 ? <div className="ai-typing"><span/><span/><span/></div> : '')}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => sendMessage(s)} className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem' }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form onSubmit={e => { e.preventDefault(); sendMessage(); }} style={{ display: 'flex', gap: 8 }}>
        <input className="input" placeholder="Ask about assignments, deadlines, or study tips..." value={input}
          onChange={e => setInput(e.target.value)} disabled={loading} style={{ flex: 1 }} />
        <button type="submit" disabled={loading || !input.trim()} className="btn btn-primary btn-icon">
          {loading ? <div className="spinner" /> : <Send size={16} />}
        </button>
      </form>
    </div>
  );
}
