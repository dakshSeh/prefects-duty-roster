'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { askRosterIntelligence } from '@/app/actions';
import PasscodeModal from './PasscodeModal';
import MarkdownRenderer from './MarkdownRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  modelUsed?: string;
}

const SUGGESTED_QUERIES = [
  { label: '📊 Duty Distribution', query: 'Who has been assigned the most duties, and is the distribution balanced?' },
  { label: '📍 Today\'s Active Posts', query: 'Show me all current duty assignments grouped by section.' },
  { label: '⚠️ Urgent Attention Items', query: 'What administrative tasks or issues need attention right now?' },
  { label: '🥁 Ceremonial Roles', query: 'Who has been assigned the ceremonial roles (Drumbeat, Command, Pledge)?' },
  { label: '❓ Unassigned Posts', query: 'Which duty locations are currently unassigned or missing a prefect?' },
  { label: '💬 Recent Requests', query: 'Summarise all recent change requests, queries, and feedback from students and prefects.' },
  { label: '🔄 Repetitive Assignments', query: 'Who has repeatedly received the same duty location across past rosters?' },
  { label: '🔍 Conflict Check', query: 'Are there any duplicate or overlapping assignments in the active roster?' },
];

export default function RosterIntelligence() {
  const router = useRouter();
  const [passcodeHash, setPasscodeHash] = useState<string | null>(null);
  const [showPasscodeModal, setShowPasscodeModal] = useState(true);
  const [showQuickQueriesModal, setShowQuickQueriesModal] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `### Welcome to Roster Intelligence

I can help you review and analyze the prefect duty roster and student feedback.

**What you can ask:**
- **Duty Distribution**: Who has the most duties, or is the roster balanced?
- **Current Schedule**: Section assignments, unassigned posts, and ceremonial roles (🥁 Drumbeat, 📢 Command, ✋ Pledge).
- **Audit & Conflicts**: Check for unassigned locations or duplicate duties.
- **Feedback & Requests**: Review student suggestions, complaints, and change requests.

Tap any quick query or type your question below.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeModel, setActiveModel] = useState<string>('openai/gpt-oss-120b');
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedHash = sessionStorage.getItem('admin_session');
    if (savedHash) {
      setPasscodeHash(savedHash);
      setShowPasscodeModal(false);
    }
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleUnlock = (hash: string) => {
    setPasscodeHash(hash);
    sessionStorage.setItem('admin_session', hash);
    setShowPasscodeModal(false);
  };

  const handleLock = () => {
    setPasscodeHash(null);
    sessionStorage.removeItem('admin_session');
    setShowPasscodeModal(true);
  };

  const handleSend = async (queryText?: string) => {
    const promptToSend = (queryText || input).trim();
    if (!promptToSend || loading || !passcodeHash) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: promptToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const conversationHistory = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await askRosterIntelligence(promptToSend, passcodeHash, conversationHistory);

      if (res.success && res.answer) {
        if (res.modelUsed) setActiveModel(res.modelUsed);
        const aiMessage: Message = {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          modelUsed: res.modelUsed,
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        const errorMsg: Message = {
          id: `ai-err-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ **Unable to process query**: ${res.error || 'Unknown error occurred.'}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch (err: unknown) {
      const errorMsg: Message = {
        id: `ai-err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Error communicating with server**: ${err instanceof Error ? err.message : String(err)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: 'welcome-reset',
        role: 'assistant',
        content: `### New Conversation Started

Ask any question about current assignments, prefect workloads, change requests, or ceremonial roles.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  if (!passcodeHash) {
    return (
      <>
        {showPasscodeModal && (
          <PasscodeModal
            onSuccess={handleUnlock}
            onCancel={() => router.push('/')}
          />
        )}
      </>
    );
  }

  return (
    <div className="intelligence-container">
      {/* Top Toolbar */}
      <div className="toolbar no-print intelligence-toolbar">
        <div className="intelligence-badge">
          <span className="intelligence-sparkle">✨</span>
          <span className="intelligence-title-text">Roster Intelligence</span>
          <span className="intelligence-model-pill" title={activeModel}>{activeModel}</span>
        </div>

        <div className="toolbar-divider" />

        <div className="intelligence-actions-group">
          {/* Mobile-only Quick Queries Button */}
          <button
            type="button"
            className="btn btn-small mobile-quick-queries-trigger"
            onClick={() => setShowQuickQueriesModal(true)}
            title="Display all quick queries"
          >
            <span>⚡ Queries</span>
            <span className="queries-count-badge">{SUGGESTED_QUERIES.length}</span>
          </button>

          <button className="btn btn-small" onClick={handleClearChat} title="Clear conversation">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            <span className="action-btn-text">New Chat</span>
          </button>

          <button className="btn btn-small" onClick={handleLock}>
            <span className="action-btn-text">Lock</span>
          </button>
        </div>
      </div>

      {/* Suggested Query Chips (Desktop & Tablet) */}
      <div className="intelligence-chips-container no-print">
        <div className="intelligence-chips-header">
          <span className="intelligence-chips-title">Suggested Inquiries</span>
          <span className="intelligence-chips-hint">Click any prompt to ask instantly</span>
        </div>
        <div className="intelligence-chips-grid">
          {SUGGESTED_QUERIES.map((chip, idx) => (
            <button
              key={idx}
              className="intelligence-chip-btn"
              onClick={() => handleSend(chip.query)}
              disabled={loading}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Thread */}
      <div className="card intelligence-card">
        <div className="intelligence-messages-panel">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`intelligence-message-row ${m.role === 'user' ? 'message-user' : 'message-assistant'}`}
            >
              <div className="intelligence-avatar">
                {m.role === 'user' ? (
                  <span className="avatar-user">Admin</span>
                ) : (
                  <span className="avatar-ai">AI</span>
                )}
              </div>

              <div className="intelligence-message-bubble">
                <div className="intelligence-message-meta">
                  <span className="intelligence-sender-name">
                    {m.role === 'user' ? 'Administrator' : 'Roster Intelligence'}
                  </span>
                  <span className="intelligence-timestamp">{m.timestamp}</span>
                </div>

                <div className="intelligence-content">
                  <MarkdownRenderer content={m.content} />
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="intelligence-message-row message-assistant">
              <div className="intelligence-avatar">
                <span className="avatar-ai">AI</span>
              </div>
              <div className="intelligence-message-bubble loading-bubble">
                <div className="intelligence-loading-state">
                  <div className="intelligence-typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                  <span className="intelligence-loading-text">
                    Analyzing roster data...
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input Bar */}
        <div className="intelligence-input-bar no-print">
          <button
            type="button"
            className="mobile-input-query-btn"
            onClick={() => setShowQuickQueriesModal(true)}
            title="Suggested queries"
            disabled={loading}
            aria-label="View suggested queries"
          >
            ⚡
          </button>

          <textarea
            ref={inputRef}
            className="intelligence-textarea"
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question..."
            disabled={loading}
          />

          <button
            className="btn btn-primary intelligence-send-btn"
            onClick={() => handleSend()}
            disabled={loading || !input.trim()}
            title="Send query"
          >
            {loading ? (
              <div className="save-spinner" style={{ width: 16, height: 16 }} />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
            <span className="intelligence-send-label">Send</span>
          </button>
        </div>
        <div className="intelligence-input-hint no-print">
          Press <strong>Enter</strong> to send • <strong>Shift + Enter</strong> for new line
        </div>
      </div>

      {/* Mobile Modal for Quick Queries */}
      {showQuickQueriesModal && (
        <div
          className="modal-overlay no-print"
          onClick={() => setShowQuickQueriesModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-queries-modal-title"
        >
          <div className="mobile-queries-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-queries-modal-header">
              <div className="mobile-queries-title-group">
                <h3 id="mobile-queries-modal-title" className="mobile-queries-modal-title">
                  ⚡ Quick Queries
                </h3>
                <p className="mobile-queries-modal-sub">
                  Tap any question to ask immediately
                </p>
              </div>
              <button
                type="button"
                className="mobile-queries-close-btn"
                onClick={() => setShowQuickQueriesModal(false)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mobile-queries-modal-list">
              {SUGGESTED_QUERIES.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="mobile-query-card-item"
                  onClick={() => {
                    setShowQuickQueriesModal(false);
                    handleSend(item.query);
                  }}
                  disabled={loading}
                >
                  <div className="mobile-query-card-label">{item.label}</div>
                  <div className="mobile-query-card-text">{item.query}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
