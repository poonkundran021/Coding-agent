import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import jarvisLogo from './assets/jarvis-logo.png';
import '../styles.css';

const STORAGE_KEY = 'kindred-conversations-v1';
const starterConversations = [
  { id: 'fresh-start', title: 'A fresh start', updatedAt: Date.now(), messages: [] },
  { id: 'weekend-hills', title: 'Weekend in the hills', updatedAt: Date.now() - 86400000, messages: [] },
  { id: 'new-idea', title: 'Making room for a new idea', updatedAt: Date.now() - 172800000, messages: [] },
  { id: 'future-note', title: 'A note to future me', updatedAt: Date.now() - 864000000, messages: [] },
  { id: 'easy-dinners', title: 'Easy dinners, all week', updatedAt: Date.now() - 1209600000, messages: [] },
];

function readConversations() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored) && stored.length) return stored;
  } catch { /* Start with the sample conversations if saved data is unavailable. */ }
  return starterConversations;
}

function Icon({ name, className = '' }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className };
  if (name === 'brand') return <svg {...common} viewBox="0 0 32 32"><path d="M8 10h14v10a7 7 0 0 1-14 0V10Z"/><path d="M22 12h2.5a3.5 3.5 0 0 1 0 7H22M11 6c0 1.5 2 1.5 2 3M17 6c0 1.5 2 1.5 2 3"/></svg>;
  if (name === 'chevron') return <svg {...common} viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>;
  if (name === 'search') return <svg {...common}><circle cx="10.8" cy="10.8" r="6.3"/><path d="m15.5 15.5 4.2 4.2"/></svg>;
  if (name === 'menu') return <svg {...common}><path d="M4 6h16M4 12h16M4 18h16"/></svg>;
  if (name === 'mic') return <svg {...common}><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 18v3m-4 0h8"/></svg>;
  if (name === 'send') return <svg {...common}><path d="m5 12 14-7-4.5 14-3-6-6.5-1Z"/><path d="m11.5 13 4-4"/></svg>;
  if (name === 'paperclip') return <svg {...common}><path d="m8.5 12.5 6.8-6.8a3 3 0 0 1 4.2 4.2l-8.7 8.7a5 5 0 0 1-7.1-7.1l8.4-8.4"/></svg>;
  if (name === 'close') return <svg {...common}><path d="m6 6 12 12M18 6 6 18"/></svg>;
  if (name === 'more') return <svg {...common}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>;
  return null;
}

function TopBar({ title, onToggleHistory, onAccount, accountOpen }) {
  return <header className="topbar">
    <div className="identity">
      <a className="brand" href="#home" aria-label="JARVIS home"><span className="brand-mark"><img src={jarvisLogo} alt="" /></span><span>JARVIS<span className="brand-period">.</span></span></a>
      <span className="top-divider" aria-hidden="true" />
      <span className="active-chat-name" title={title}>{title}</span>
      <button className="account-button" type="button" aria-expanded={accountOpen} aria-haspopup="menu" onClick={onAccount}><span className="avatar">A</span><span className="account-name">Alex Morgan</span><Icon name="chevron" className="chevron" /></button>
      {accountOpen && <div className="account-menu" role="menu"><strong>Alex Morgan</strong><span>Personal space</span><button type="button" role="menuitem" onClick={onAccount}>Close menu</button></div>}
    </div>
    <div className="top-actions"><span className="status"><i /> Here for you</span><button className="icon-button mobile-history" type="button" aria-label="Toggle chat history" onClick={onToggleHistory}><Icon name="menu" /></button></div>
  </header>;
}

function Welcome({ onPrompt }) {
  return <section className="welcome" id="home"><div className="welcome-content">
    <div className="sunrise" aria-hidden="true"><span /><span /><span /></div>
    <p className="eyebrow">A little space, just for you</p>
    <h1>Good things begin<br />with <em>a conversation.</em></h1>
    <p className="intro">Bring the big ideas, the small questions, or whatever’s on your mind. We’ll figure it out together.</p>
    <div className="prompt-grid" aria-label="Ideas to get started">
      <button className="prompt-card" type="button" onClick={() => onPrompt('Help me find a fresh perspective on something I’m thinking about.')}><span className="prompt-icon">✳</span><span><b>Find a fresh perspective</b><small>Talk through what’s on your mind</small></span><span className="prompt-arrow">↗</span></button>
      <button className="prompt-card" type="button" onClick={() => onPrompt('Help me make a plan that feels right.')}><span className="prompt-icon">⌁</span><span><b>Make a plan that feels right</b><small>Turn a good thought into a next step</small></span><span className="prompt-arrow">↗</span></button>
    </div>
  </div></section>;
}

function ChatMessages({ messages, pending, listRef }) {
  return <section className="message-list" aria-label="Messages" ref={listRef}>
    {messages.map((message) => <article className={`message-row ${message.role}`} key={message.id}>
      {message.role === 'assistant' && <span className="message-mark"><Icon name="brand" /></span>}
      <div className="message-bubble">{message.text}{message.sources?.length > 0 && <div className="message-sources"><strong>Sources</strong>{message.sources.map((source) => <a href={source.url} key={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}</div>}{message.provider && <small className="provider-label">Answered by {message.provider}</small>}</div>
    </article>)}
    {pending && <article className="message-row assistant"><span className="message-mark"><Icon name="brand" /></span><div className="message-bubble typing" aria-label="JARVIS is thinking"><i /><i /><i /></div></article>}
  </section>;
}

const AGENTS = [
  { id: 'tavily', name: 'Tavily', role: 'Web search', model: 'Tavily Search API' },
  { id: 'nvidia', name: 'NVIDIA', role: 'Document reading', model: 'qwen/qwen4-35b-a3b' },
  { id: 'gemini', name: 'Gemini', role: 'General assistant', model: 'gemini-4-hydrogen' },
  { id: 'groq', name: 'Groq', role: 'General assistant', model: 'openai/gpt-oss-120b' },
];

function Composer({ onSend, onVoice, voiceListening, onAttach, document, onRemoveDocument, uploading, inputRef, notice, text, setText, sending, agent, setAgent }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.document.addEventListener('pointerdown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.document.removeEventListener('pointerdown', closeOnOutsideClick);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);
  const handleSubmit = (event) => { event.preventDefault(); if (sending || uploading || !text.trim()) return; onSend(text.trim()); setText(''); };
  return <footer className="composer-wrap">
    {notice && <p className="composer-notice" role="status">{notice}</p>}
    {document && <div className="document-chip"><span className="document-icon">{document.name.split('.').pop().toUpperCase()}</span><div className="document-name"><b>{document.name}</b><small>{document.pages ? `${document.pages} pages · ` : ''}{document.characters.toLocaleString()} characters extracted locally{document.truncated ? ' · document shortened to fit' : ''}{document.failed_pages ? ` · ${document.failed_pages} page(s) skipped` : ''}</small><details className="document-preview"><summary>Preview extracted text</summary><pre>{document.text}</pre></details></div><button type="button" aria-label="Remove document" onClick={onRemoveDocument}><Icon name="close" /></button></div>}
    <form className="composer" onSubmit={handleSubmit} aria-label="Send a message">
      <input className="file-input" type="file" accept=".pdf,.docx,.txt,.md,.csv,.json,.html" onChange={onAttach} aria-label="Choose a document" />
      <button className="attachment-button" type="button" aria-label="Attach document" disabled={uploading} onClick={() => window.document.querySelector('.file-input')?.click()}><Icon name="paperclip" /></button>
      <div className="composer-plus-wrap" ref={menuRef}>
        <button className="add-button" type="button" aria-label="Open actions and agent selection" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>＋</button>
        {menuOpen && <div className="agent-menu">
          <div className="agent-menu-label">SELECT AGENT / MODEL</div>
          {AGENTS.map((item) => <button type="button" className={`agent-option${agent === item.id ? ' active' : ''}`} key={item.id} onClick={() => { setAgent(item.id); setMenuOpen(false); }}>
            <span><b>{item.name}</b><small>{item.role}</small></span><code>{item.model}</code>
          </button>)}
        </div>}
      </div>
      <label className="visually-hidden" htmlFor="message">Message JARVIS</label>
      <input ref={inputRef} id="message" type="text" maxLength={20000} value={text} onChange={(event) => setText(event.target.value)} placeholder="Write a message or just say hello…" autoComplete="off" />
      <div className="composer-actions"><button className={`voice-button${voiceListening ? ' listening' : ''}`} type="button" aria-pressed={voiceListening} onClick={onVoice}><Icon name="mic" /><span>{voiceListening ? 'Listening' : 'Voice'}</span></button><button className="send-button" type="submit" aria-label="Send message" disabled={sending || uploading}><Icon name="send" /></button></div>
    </form><p className="composer-note">Using {AGENTS.find((item) => item.id === agent)?.name} · {AGENTS.find((item) => item.id === agent)?.model}</p>
  </footer>;
}

function SearchConsent({ consent, onChoose, busy, hasDocument }) {
  return <section className="search-consent" aria-label="Web search permission">
    <div><b>{hasDocument ? "I couldn't find that in the document." : "Would you like me to search beyond this chat?"}</b><p>Search for “{consent.question}”? Tavily performs web search; NVIDIA answers document questions from extracted text. Only your question is sent to the provider used.</p></div>
    <div className="consent-actions"><button type="button" className="consent-no" onClick={() => onChoose(false)} disabled={busy}>{hasDocument ? 'Stay with the document' : 'No, do not search'}</button><button type="button" className="consent-yes" onClick={() => onChoose(true)} disabled={busy}>{busy ? 'Searching…' : 'Search the web'}</button></div>
  </section>;
}

function HistorySidebar({ conversations, activeId, search, setSearch, onSelect, onDelete, onNewChat, onToggleAll, onAccount, showAll, mobileOpen }) {
  const [openMenuId, setOpenMenuId] = useState(null);
  const historyRef = useRef(null);
  const filtered = conversations.filter((conversation) => conversation.title.toLowerCase().includes(search.toLowerCase()));
  const shown = showAll ? filtered : filtered.slice(0, 5);
  useEffect(() => {
    const closeOnOutsideClick = (event) => { if (!historyRef.current?.contains(event.target)) setOpenMenuId(null); };
    const closeOnEscape = (event) => { if (event.key === 'Escape') setOpenMenuId(null); };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);
    return () => { document.removeEventListener('pointerdown', closeOnOutsideClick); window.removeEventListener('keydown', closeOnEscape); };
  }, []);
  return <aside ref={historyRef} className={`history${mobileOpen ? ' mobile-open' : ''}`} aria-label="Chat history">
    <div className="history-top"><div className="history-heading"><span>YOUR SPACE</span><button className="collapse-button" type="button" aria-label={showAll ? 'Show recent conversations' : 'Show all conversations'} onClick={onToggleAll}>{showAll ? '−' : '+'}</button></div>
      <button className="new-chat" type="button" onClick={onNewChat}><span>＋</span> New conversation <kbd>⌘ K</kbd></button>
      <label className="search-box"><Icon name="search" /><input type="search" placeholder="Search conversations" aria-label="Search conversations" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    </div>
    <nav className="history-list" aria-label="Recent conversations"><p className="section-label">RECENT</p>
      {shown.map((conversation) => <div className={`history-entry${openMenuId === conversation.id ? ' menu-open' : ''}`} key={conversation.id}>
        <button className={`history-item${conversation.id === activeId ? ' active' : ''}`} type="button" onClick={() => onSelect(conversation.id)}>
          <span className="history-symbol">{conversation.id === activeId ? '✳' : '◌'}</span><span className="history-copy"><b>{conversation.title}</b><small>{conversation.messages.length ? `${conversation.messages.length} messages` : new Date(conversation.updatedAt).toLocaleDateString()}</small></span>{conversation.id === activeId && <span className="active-dot" />}
        </button>
        <button className="chat-options" type="button" aria-label={`More options for ${conversation.title}`} aria-haspopup="menu" aria-expanded={openMenuId === conversation.id} title="More options" onClick={() => setOpenMenuId((current) => current === conversation.id ? null : conversation.id)}><Icon name="more" /></button>
        {openMenuId === conversation.id && <div className="chat-menu" role="menu"><button type="button" role="menuitem" onClick={() => { setOpenMenuId(null); onDelete(conversation.id); }}>Delete</button></div>}
      </div>)}
      {!shown.length && <p className="empty-search">No matching conversations.</p>}
      {filtered.length > 5 && <button className="see-all" type="button" onClick={onToggleAll}>{showAll ? 'Show recent' : 'See all conversations'} <span>→</span></button>}
    </nav>
    <div className="history-bottom"><div className="daily-note"><span className="note-spark">✳</span><p>“You don’t have to see the whole staircase, just take the first step.”</p><small>— MARTIN LUTHER KING JR.</small></div>
      <button className="profile-row" type="button" onClick={onAccount}><span className="profile-avatar">A</span><span className="profile-copy"><b>Alex Morgan</b><small>Personal space</small></span><Icon name="chevron" className="chevron" /></button>
    </div>
  </aside>;
}

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error?.message || 'Could not sign in.');
      onLogin(data.username);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return <main className="login-page">
    <section className="login-card" aria-labelledby="login-title">
      <div className="login-brand"><span className="brand-mark"><img src={jarvisLogo} alt="" /></span><b>JARVIS<span>.</span></b></div>
      <p className="login-eyebrow">WELCOME</p>
      <h1 id="login-title">Sign in to continue.</h1>
      <p className="login-description">Enter your name and the app password.</p>
      <form className="login-form" onSubmit={handleSubmit}>
        <label htmlFor="login-username">Name</label>
        <input id="login-username" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required maxLength={80} />
        <label htmlFor="login-password">Password</label>
        <input id="login-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
        {error && <p className="login-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section>
  </main>;
}

function AuthenticatedApp() {
  const [conversations, setConversations] = useState(readConversations);
  const [activeId, setActiveId] = useState(() => readConversations()[0]?.id);
  const [search, setSearch] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [documents, setDocuments] = useState({});
  const [uploadingId, setUploadingId] = useState(null);
  const [webConsent, setWebConsent] = useState(null);
  const [pending, setPending] = useState(null);
  const [voiceListening, setVoiceListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState('nvidia');
  const [sidebarWidth, setSidebarWidth] = useState(310);
  const [notice, setNotice] = useState('');
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const activeConversation = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];
  const activeMessages = activeConversation?.messages ?? [];
  const activeDocument = documents[activeId] ?? null;

  useEffect(() => { localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations)); }, [conversations]);
  useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [activeMessages.length, pending]);
  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); newConversation(); }
      if (event.key === 'Escape') { setMobileOpen(false); setAccountOpen(false); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });
  useEffect(() => () => recognitionRef.current?.stop(), []);

  function newConversation() {
    const conversation = { id: crypto.randomUUID(), title: 'A fresh start', updatedAt: Date.now(), messages: [] };
    setConversations((items) => [conversation, ...items]); setActiveId(conversation.id); setMobileOpen(false); setPending(null); setNotice(''); setDraft(''); setWebConsent(null);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function startSidebarResize(event) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = sidebarWidth;
    const move = (moveEvent) => {
      setSidebarWidth(Math.min(460, Math.max(260, startWidth + (moveEvent.clientX - startX))));
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  }

  function deleteConversation(conversationId) {
    const conversation = conversations.find((item) => item.id === conversationId);
    if (!conversation) return;
    const remaining = conversations.filter((item) => item.id !== conversationId);
    setConversations(remaining);
    setDocuments((items) => { const next = { ...items }; delete next[conversationId]; return next; });
    setWebConsent((current) => current?.conversationId === conversationId ? null : current);
    if (activeId === conversationId) {
      setNotice(''); setDraft(''); setPending(null); setMobileOpen(false);
      if (remaining.length) setActiveId(remaining[0].id);
      else newConversation();
    }
  }

  function sendMessage(text) {
    if (!activeConversation) return;
    const conversationId = activeId;
    const message = { id: crypto.randomUUID(), role: 'user', text };
    const shouldTitle = activeMessages.length === 0;
    setConversations((items) => items.map((conversation) => conversation.id === conversationId ? { ...conversation, title: shouldTitle ? (text.slice(0, 32) || 'New conversation') : conversation.title, updatedAt: Date.now(), messages: [...conversation.messages, message] } : conversation));
    setNotice(''); setPending(conversationId); setWebConsent(null);
    const history = [];
    let contextCharacters = 0;
    for (const { role, text: content } of [...activeMessages, message].reverse()) {
      if (history.length >= 40 || contextCharacters + content.length > 80_000) break;
      history.push({ role, content }); contextCharacters += content.length;
    }
    history.reverse();
    const payload = { messages: history, agent: selectedAgent, ...(activeDocument ? { documentText: activeDocument.text } : {}) };
    fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      .then(async (result) => {
        const data = await result.json().catch(() => ({}));
        if (!result.ok) throw new Error(data.error?.message || 'The AI service could not answer this message.');
        return data;
      })
      .then((data) => {
        if (data.needsWebConsent) { setWebConsent({ conversationId, question: text }); return; }
        setConversations((items) => items.map((conversation) => conversation.id === conversationId ? { ...conversation, updatedAt: Date.now(), messages: [...conversation.messages, { id: crypto.randomUUID(), role: 'assistant', text: data.answer, provider: data.provider, model: data.model }] } : conversation));
        speakAnswer(data.answer);
      })
      .catch((error) => { if (activeIdRef.current === conversationId) setNotice(error.message); })
      .finally(() => setPending((current) => current === conversationId ? null : current));
  }

  async function chooseWebSearch(granted) {
    const request = webConsent;
    if (!request) return;
    setWebConsent(null);
    if (!granted) {
      setConversations((items) => items.map((conversation) => conversation.id === request.conversationId ? { ...conversation, messages: [...conversation.messages, { id: crypto.randomUUID(), role: 'assistant', text: 'I haven’t searched the web. You can ask me another question about the document.' }] } : conversation));
      return;
    }
    setNotice(''); setPending(request.conversationId);
    try {
      const result = await fetch('/api/search', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ consent: true, question: request.question, agent: selectedAgent }) });
      const data = await result.json().catch(() => ({}));
      if (!result.ok) throw new Error(data.error?.message || 'Web search failed.');
      setConversations((items) => items.map((conversation) => conversation.id === request.conversationId ? { ...conversation, updatedAt: Date.now(), messages: [...conversation.messages, { id: crypto.randomUUID(), role: 'assistant', text: data.answer, provider: data.provider, sources: data.sources }] } : conversation));
      speakAnswer(data.answer);
    } catch (error) {
      if (activeIdRef.current === request.conversationId) setNotice(error.message);
    } finally {
      setPending((current) => current === request.conversationId ? null : current);
    }
  }

  function toggleVoice() {
    if (voiceListening) { recognitionRef.current?.stop(); setVoiceListening(false); return; }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setNotice('Voice input isn’t supported in this browser. You can still type your message.'); return; }
    const recognition = new SpeechRecognition(); recognitionRef.current = recognition; recognition.lang = navigator.language || 'en-US'; recognition.interimResults = true; recognition.continuous = false;
    recognition.onstart = () => { setVoiceListening(true); setNotice('Listening… speak now.'); };
    recognition.onresult = (event) => { const transcript = Array.from(event.results).map((result) => result[0].transcript).join(''); setDraft(transcript); };
    recognition.onerror = (event) => { setNotice(event.error === 'not-allowed' ? 'Microphone access is blocked. Allow it in your browser settings to use voice input.' : 'Voice input stopped. You can try again or type your message.'); setVoiceListening(false); };
    recognition.onend = () => { setVoiceListening(false); setNotice((current) => current === 'Listening… speak now.' ? 'Voice captured. Review it and press send.' : current); };
    try { recognition.start(); } catch { setNotice('Could not start voice input. Please try again.'); }
  }

  function speakAnswer(text) {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setNotice('Browser speech is not supported in this browser.');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = navigator.language || 'en-US';
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }

  function silenceAnswer() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
  }

  async function handleAttach(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const conversationId = activeId;
    setNotice(`Extracting ${file.name} locally…`); setUploadingId(conversationId);
    try {
      const form = new FormData(); form.append('document', file);
      const result = await fetch('/api/documents', { method: 'POST', body: form });
      const isJson = result.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await result.json().catch(() => ({})) : {};
      if (!isJson) throw new Error(`The local document API returned an unexpected response (HTTP ${result.status}). Stop older dev servers, run npm run dev, and open the URL it prints.`);
      if (!result.ok) throw new Error(data.error?.message || 'Document extraction failed.');
      if (typeof data.text !== 'string' || !data.name) throw new Error('The local document API did not return extracted text. Stop older dev servers, run npm run dev, and open the URL it prints.');
      setDocuments((items) => ({ ...items, [conversationId]: data }));
      if (activeIdRef.current === conversationId) setNotice('Document text extracted locally and ready for questions.');
    } catch (error) {
      const message = error instanceof TypeError ? 'Could not reach the local document API. Make sure npm run dev is running, then open the URL printed in its terminal.' : error.message;
      if (activeIdRef.current === conversationId) setNotice(message);
    } finally {
      setUploadingId((current) => current === conversationId ? null : current);
    }
  }

  return <div className="app-shell" style={window.innerWidth > 680 ? { gridTemplateColumns: `${sidebarWidth}px 8px minmax(0, 1fr)` } : undefined}><HistorySidebar conversations={conversations} activeId={activeId} search={search} setSearch={setSearch} onSelect={(id) => { setActiveId(id); setMobileOpen(false); setNotice(''); setDraft(''); setWebConsent(null); }} onDelete={deleteConversation} onNewChat={newConversation} onToggleAll={() => setShowAll((value) => !value)} onAccount={() => setAccountOpen((value) => !value)} showAll={showAll} mobileOpen={mobileOpen} /><div className="sidebar-resizer" role="separator" aria-orientation="vertical" onPointerDown={startSidebarResize}><span /></div><main className="conversation" aria-label="Conversation with JARVIS">
    <TopBar title={activeConversation?.title ?? 'A fresh start'} onToggleHistory={() => setMobileOpen((value) => !value)} onAccount={() => setAccountOpen((value) => !value)} accountOpen={accountOpen} />
    {activeMessages.length ? <ChatMessages messages={activeMessages} pending={pending === activeId} listRef={listRef} /> : <Welcome onPrompt={(prompt) => { setDraft(prompt); inputRef.current?.focus(); }} />}
    {activeMessages.length > 0 && <div className="speech-controls"><button type="button" onClick={silenceAnswer} disabled={!isSpeaking} aria-label="Stop browser speech">Silence</button></div>}
    {webConsent?.conversationId === activeId && <SearchConsent consent={webConsent} onChoose={chooseWebSearch} busy={pending === activeId} hasDocument={Boolean(activeDocument)} />}
    <Composer onSend={sendMessage} onVoice={toggleVoice} voiceListening={voiceListening} onAttach={handleAttach} document={activeDocument} onRemoveDocument={() => setDocuments((items) => { const next = { ...items }; delete next[activeId]; return next; })} uploading={uploadingId === activeId} inputRef={inputRef} notice={notice} text={draft} setText={setDraft} sending={pending === activeId} agent={selectedAgent} setAgent={setSelectedAgent} />
  </main></div>;
}

function App() {
  const [auth, setAuth] = useState({ loading: true, authenticated: false, username: '' });

  useEffect(() => {
    fetch('/api/auth/session')
      .then((response) => response.json())
      .then((session) => setAuth({ loading: false, authenticated: Boolean(session.authenticated), username: session.username || '' }))
      .catch(() => setAuth({ loading: false, authenticated: false, username: '' }));
  }, []);

  if (auth.loading) return <main className="login-page"><p className="login-loading">Loading…</p></main>;
  if (!auth.authenticated) return <LoginPage onLogin={(username) => setAuth({ loading: false, authenticated: true, username })} />;
  return <AuthenticatedApp />;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
