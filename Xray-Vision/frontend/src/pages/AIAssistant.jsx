import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';

const initialMessages = [
  {
    role: 'assistant',
    content: 'Hello. I can help interpret scan terminology, explain fracture findings, and prepare questions for clinical review. I do not replace a radiologist or orthopedic specialist.',
    createdAt: new Date().toISOString(),
  },
];

const quickQueries = [
  'Explain the confidence score in plain language.',
  'What follow-up questions should I ask an orthopedic specialist?',
  'Explain the difference between simple and displaced fractures.',
  'Summarize safe next steps after a suspected fracture.',
];

const buildAssistantContext = (data) => {
  if (!data) return null;
  const { processed_image, ...safe } = data;
  const detection = { ...(safe.detection || {}) };
  delete detection.processed_image;
  return { ...safe, detection };
};

const AIAssistant = () => {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEnd = useRef(null);
  const [reportContext, setReportContext] = useState(null);

  useEffect(() => {
    try {
      const active = localStorage.getItem('activeReport');
      if (active) {
        const safeContext = buildAssistantContext(JSON.parse(active));
        setReportContext(safeContext);
        localStorage.setItem('activeReport', JSON.stringify(safeContext));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (preset) => {
    const content = (preset || input).trim();
    if (!content || loading) return;

    const nextMessages = [...messages, { role: 'user', content, createdAt: new Date().toISOString() }];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        '/api/chat',
        { 
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
          report_context: reportContext
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: res.data.reply || 'I could not generate a response. Please try again.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.msg || 'The diagnostic assistant is unavailable. Please try again shortly.';
      setError(msg);
      setMessages([
        ...nextMessages,
        {
          role: 'assistant',
          content: msg,
          createdAt: new Date().toISOString(),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <div>
      <div className="page-header">
        <h2>Diagnostic Assistant</h2>
        <p>Context-aware clinical support for fracture reports, imaging terminology, and next-step planning.</p>
      </div>

      <div className="chat-wrapper">
        <aside className="chat-sidebar">
          <div>
            <div className="chat-sidebar-title">Clinical Prompts</div>
            {quickQueries.map((q) => (
              <button key={q} type="button" className="quick-query-btn" onClick={() => sendMessage(q)} disabled={loading}>
                {q}
              </button>
            ))}
          </div>

          <div className="ai-disclosure">
            <strong>Clinical use notice</strong>
            <p>This assistant uses a medical advisor language model and gives educational support only. Confirm all diagnostic decisions with qualified clinicians.</p>
          </div>
        </aside>

        <section className="chat-container">
          <div className="chat-header">
            <div className="chat-avatar">XR</div>
            <div>
              <div className="chat-header-title">Medical Support Assistant</div>
              <div className={`chat-header-status ${error ? 'is-error' : ''}`}>
                <span className="status-dot" />
                {error ? 'Connection attention needed' : 'Local Inference Advisor'}
              </div>

            </div>
          </div>

          <div className="chat-messages">
            {messages.map((m, idx) => (
              <div key={`${m.createdAt}-${idx}`} className={`chat-bubble-wrap ${m.role}`}>
                <div className="chat-bubble-avatar">{m.role === 'user' ? 'You' : 'XR'}</div>
                <div className="chat-bubble-content">
                  <div className={`chat-bubble ${m.role} ${m.isError ? 'error' : ''}`}>
                    {m.content.split('\n').map((line, lineIdx) => (
                      <p key={lineIdx}>{line}</p>
                    ))}
                  </div>
                  <div className="chat-bubble-ts">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-bubble-wrap assistant">
                <div className="chat-bubble-avatar">XR</div>
                <div className="typing-indicator" aria-label="Assistant is typing">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={messagesEnd} />
          </div>

          <form className="chat-input-area" onSubmit={handleSubmit}>
            <textarea
              className="chat-input"
              rows="1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about fracture findings, report terms, follow-up steps..."
              disabled={loading}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
              {loading ? <><span className="spinner" /> Sending</> : 'Send'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};

export default AIAssistant;
