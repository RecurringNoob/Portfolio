import { useState, useRef, useEffect } from 'react';
import { X, Send, MessageCircle, Loader, RotateCcw, Briefcase } from 'lucide-react';
import ChatLauncherButton from './ChatLauncherButton.jsx';
import MessageBody from './chat/MessageBody.jsx';
import MessageExtras from './chat/MessageExtras.jsx';
import RatingButtons from './chat/RatingButtons.jsx';
import JobMatchForm from './chat/JobMatchForm.jsx';
import JobMatchResult from './chat/JobMatchResult.jsx';
import { useChat } from '../chat/useChat.js';
import { startersFor } from '../chat/starters.js';
import { themeFor } from '../chat/theme.js';
import { onOpenChat } from '../chat/openChat.js';
import { firstNameOf, formatWait } from '../chat/format.js';
import { fetchConfig } from '../service/chatService.js';
import { useProfile } from '../contexts/useProfile.js';

// What the server is doing, as reported while it writes and fact-checks an answer.
const STAGE_LABELS = {
  reading:  'Reading the profile…',
  writing:  'Writing an answer…',
  checking: 'Checking it against the profile…',
  revising: 'Double-checking one detail…',
};

// A paste this long is a job description, not a question.
const JOB_PASTE_MIN = 500;

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Avatar({ sender, accent }) {
  return (
    <div
      aria-hidden="true"
      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium flex-shrink-0
        ${sender === 'bot' ? `${accent} text-white` : 'bg-blue-600 text-white'}`}
    >
      {sender === 'bot' ? 'P' : 'U'}
    </div>
  );
}

export default function Chatbot({ defaultOpen = false, theme = 'netflix', initialDraft = '' }) {
  const t = themeFor(theme);
  const { profileKey } = useProfile() ?? {};
  const chat = useChat();
  const { messages, phase, stage, slow, secondsLeft, send, retry, matchJob, rate, newChat } = chat;

  const [isOpen, setIsOpen]   = useState(defaultOpen);
  const [input, setInput]     = useState(initialDraft);
  const [name, setName]       = useState('Tanmay');
  const [job, setJob]         = useState(null); // null = closed, otherwise { seed, text }

  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);

  const busy     = phase !== 'idle';
  const cooling  = secondsLeft > 0;
  const canType  = !busy && !cooling;
  const hasAsked = messages.some((m) => m.role === 'user');

  // The owner's name comes from the backend, so this widget isn't tied to one person.
  useEffect(() => {
    let alive = true;
    fetchConfig().then((config) => { if (alive && config?.name) setName(firstNameOf(config.name)); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [messages, phase, stage]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // The input is disabled while the assistant answers, which drops focus. Hand it back when the
  // reply lands, unless the visitor has already moved on to something else.
  useEffect(() => {
    if (isOpen && canType && !job && document.activeElement === document.body) inputRef.current?.focus();
  }, [isOpen, canType, job]);

  // A button elsewhere on the page can reopen the chat, optionally with a question typed in.
  useEffect(() => onOpenChat(({ draft }) => {
    setIsOpen(true);
    if (draft) setInput(draft);
  }), []);

  // Escape closes the job form first, then the chat panel.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (job) setJob(null);
      else setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, job]);

  const handleSend = (text) => {
    const msg = (text ?? input).trim();
    if (!msg || !canType) return;
    setInput('');
    send(msg);
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (pasted.length < JOB_PASTE_MIN) return;
    e.preventDefault();
    setJob({ seed: Date.now(), text: pasted });
  };

  const status =
    phase === 'warming' ? { text: 'Waking up…', color: 'text-yellow-400', dot: 'bg-yellow-400', spin: true }
    : phase === 'sending' ? { text: STAGE_LABELS[stage] ?? (slow ? 'Still working on it…' : 'Thinking…'), color: 'text-gray-300', dot: 'bg-[#46d369]', spin: true }
    : { text: 'Online', color: 'text-[#46d369]', dot: 'bg-[#46d369]', spin: false };

  const placeholder =
    phase === 'warming' ? 'Waiting for server…'
    : cooling ? `You can ask again in ${formatWait(secondsLeft)}`
    : 'Ask me something…';

  const starters = startersFor(t.starters ?? profileKey, name);

  const bubbleClass = (msg) => {
    if (msg.role === 'user') return `${t.userBubble} text-white rounded-2xl rounded-br-[4px]`;
    const shape = 'rounded-2xl rounded-bl-[4px]';
    if (msg.isError)  return `bg-red-900/25 text-red-100 border border-red-700/40 ${shape}`;
    if (msg.isStatus) return `bg-yellow-900/30 text-yellow-200 border border-yellow-700/40 ${shape}`;
    return `bg-[#2a2a2a] text-gray-200 border border-gray-700 ${shape}`;
  };

  const iconButton =
    'w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <>
      {!isOpen && <ChatLauncherButton theme={theme} onClick={() => setIsOpen(true)} dotClass={status.dot} />}

      {isOpen && (
        <div
          role="dialog"
          aria-label="Portfolio assistant"
          className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 ${t.panelLayer} w-[calc(100vw-2rem)] sm:w-[380px] h-[540px] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-gray-700`}
        >
          {/* Header */}
          <div className="bg-[#141414] px-4 py-3 flex items-center gap-3 flex-shrink-0">
            <div className={`w-9 h-9 rounded-full ${t.accent} flex items-center justify-center flex-shrink-0`}>
              <MessageCircle size={16} className="text-white" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">Portfolio Assistant</p>
              <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${status.color}`}>
                {status.spin
                  ? <Loader size={10} className="animate-spin motion-reduce:animate-none flex-shrink-0" aria-hidden="true" />
                  : <span className={`w-1.5 h-1.5 rounded-full inline-block ${status.dot}`} aria-hidden="true" />}
                <span className="truncate">{status.text}</span>
              </p>
            </div>
            <button type="button" onClick={() => setJob({ seed: Date.now(), text: '' })} disabled={!canType}
                    aria-label="Match a job description" title="Match a job description" className={iconButton}>
              <Briefcase size={13} className="text-gray-300" aria-hidden="true" />
            </button>
            <button type="button" onClick={newChat} disabled={!hasAsked && messages.length <= 1}
                    aria-label="Start a new chat" title="Start a new chat" className={iconButton}>
              <RotateCcw size={13} className="text-gray-300" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close chat" className={iconButton}>
              <X size={14} className="text-gray-400" aria-hidden="true" />
            </button>
          </div>

          {/* Starter questions: only until the first question is asked */}
          {!hasAsked && (
            <div className="flex gap-2 flex-wrap px-3 py-2.5 border-b border-gray-700 bg-[#1a1a1a] flex-shrink-0">
              {starters.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleSend(chip.message)}
                  disabled={!canType}
                  className="text-[11px] px-3 py-1 rounded-full border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 bg-transparent transition whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div
            role="log"
            aria-live="polite"
            aria-busy={busy}
            className="flex-1 overflow-y-auto bg-[#141414] px-3.5 py-3 flex flex-col gap-2.5 scrollbar-hide"
          >
            {messages.map((msg, index) => (
              <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <Avatar sender={msg.role} accent={t.accent} />

                <div className={`${msg.kind === 'jobmatch' ? 'max-w-[88%]' : 'max-w-[80%]'} px-3.5 py-2.5 text-[13px] leading-relaxed ${bubbleClass(msg)}`}>
                  {msg.kind === 'jobmatch'
                    ? <JobMatchResult result={msg.result} roleName={msg.roleName} />
                    : msg.role === 'user' ? msg.text : <MessageBody text={msg.text} />}

                  <MessageExtras links={msg.links} sources={msg.sources} />

                  {msg.retryText && (
                    <button
                      type="button"
                      onClick={() => retry(msg.id, msg.retryText)}
                      disabled={busy}
                      className="mt-2 text-[11px] px-3 py-1 rounded-full border border-red-400/50 text-red-100 hover:bg-white/10 transition disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      Try again
                    </button>
                  )}

                  {msg.canRate && (
                    <RatingButtons rating={msg.rating} failed={msg.ratingFailed} onRate={(value) => rate(msg.id, value)} />
                  )}

                  {/* The answer couldn't be verified, so point to questions the profile does cover. */}
                  {msg.offerFollowUps && index === messages.length - 1 && canType && (
                    <div className="mt-2.5">
                      <p className="text-[11px] text-gray-500 mb-1">Questions the profile can answer</p>
                      <div className="flex flex-wrap gap-1.5">
                        {starters.slice(0, 3).map((chip) => (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() => handleSend(chip.message)}
                            className="text-[11px] px-3 py-1 rounded-full border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Progress */}
            {phase === 'sending' && (
              <div className="flex items-end gap-2">
                <Avatar sender="bot" accent={t.accent} />
                <div className="bg-[#2a2a2a] border border-gray-700 rounded-2xl rounded-bl-[4px] px-4 py-3 flex gap-2 items-center">
                  <span className="flex gap-1.5" aria-hidden="true">
                    {[0, 0.2, 0.4].map((delay) => (
                      <span key={delay} className="chatbot-dot w-1.5 h-1.5 rounded-full bg-gray-500" style={{ animationDelay: `${delay}s` }} />
                    ))}
                  </span>
                  <span className="text-[11px] text-gray-400">{STAGE_LABELS[stage] ?? (slow ? 'Still working on it…' : 'Thinking…')}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="bg-[#1a1a1a] border-t border-gray-700 px-3 py-3 flex-shrink-0">
            <div className={`flex items-center gap-2 bg-[#2a2a2a] rounded-full border px-4 py-1.5 transition-colors ${
              phase === 'warming' ? 'border-yellow-700/50' : cooling ? 'border-red-700/50' : 'border-gray-600'
            }`}>
              <input
                ref={inputRef}
                type="text"
                aria-label="Message the assistant"
                value={input}
                maxLength={1000}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={placeholder}
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-white placeholder-gray-500 outline-none"
                disabled={!canType}
              />
              <button
                type="button"
                onClick={() => handleSend()}
                aria-label="Send message"
                disabled={!canType || !input.trim()}
                className={`w-8 h-8 ${t.accentInteractive} rounded-full flex items-center justify-center flex-shrink-0 transition disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white`}
              >
                <Send size={13} className="text-white" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[10px] text-gray-500 text-center mt-2">
              Answers come only from the portfolio profile and are checked against it.
            </p>
          </div>

          {job && (
            <JobMatchForm
              key={job.seed}
              initialText={job.text}
              disabled={!canType}
              onClose={() => setJob(null)}
              onSubmit={(values) => { setJob(null); matchJob(values); }}
            />
          )}
        </div>
      )}

      <style>{`
        .chatbot-dot { animation: chatbotBlink 1.2s infinite; }
        @keyframes chatbotBlink {
          0%, 80%, 100% { opacity: 0.2; }
          40% { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .chatbot-dot { animation: none; opacity: 0.6; }
        }
      `}</style>
    </>
  );
}
