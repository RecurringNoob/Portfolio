import { useState, useRef, useEffect } from 'react';
import { X, Send, MessageCircle, Loader, ExternalLink } from 'lucide-react';
import ChatLauncherButton from './ChatLauncherButton.jsx';
import { sendChatMessage } from '../service/chatService.js';

// Each chip sends a complete question. (A bare "Contact" used to go to the model; the full
// question is recognised by the backend and answered instantly with real links.)
const QUICK_CHIPS = [
  { label: 'Projects', message: 'What projects has Tanmay built?' },
  { label: 'Skills',   message: "What are Tanmay's main skills?" },
  { label: 'Contact',  message: 'How can I contact Tanmay?' },
  { label: 'About me', message: 'Tell me about Tanmay' },
];

const INITIAL_MESSAGE = {
  text: "Hi! I'm your portfolio assistant. Ask me about projects, skills, or contact info.",
  sender: 'bot',
};

// How often to retry while the server is cold-starting (ms), and when to stop trying.
// Render's free tier can take ~50s to wake, so 16 x 5s = 80s covers it.
const RETRY_INTERVAL_MS = 5000;
const MAX_RETRIES = 16;

// ── Links and sources under a bot reply ───────────────────────────────────
// `links` are actions (download the resume, contact section, GitHub); `sources` are the parts of
// the portfolio the answer was based on. Both open in a NEW tab so the conversation is kept
// (this chat lives inside the browse page and would reset if the visitor navigated away).
function hrefOf(item) {
  return item.url || item.path;
}

function MessageExtras({ links = [], sources = [] }) {
  const usable = (arr) => arr.filter((i) => hrefOf(i));
  const actions = usable(links);
  const refs = usable(sources);
  if (actions.length === 0 && refs.length === 0) return null;

  const chip =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <div className="mt-2.5 flex flex-col gap-2">
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((l) => (
            <a
              key={hrefOf(l)}
              href={hrefOf(l)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${chip} bg-red-600 text-white hover:bg-red-700`}
            >
              {l.label}
              <ExternalLink size={10} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}

      {refs.length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-wide text-gray-500 mb-1">Sources</p>
          <div className="flex flex-wrap gap-1.5">
            {refs.map((s) => (
              <a
                key={s.id}
                href={hrefOf(s)}
                target="_blank"
                rel="noopener noreferrer"
                className={`${chip} border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400`}
              >
                {s.title}
                <ExternalLink size={10} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Core send logic (module-level, no hooks) ──────────────────────────────
// Defined outside the component so it has no closure over React state and
// can be safely called from setInterval without ref or hoisting issues.
// All mutable values are passed in explicitly as arguments.
async function attemptSend(msg, isRetry, deps) {
  const { setMessages, setIsTyping, setServerState, retryTimerRef, pendingMsgRef, inFlightRef } = deps;

  // A slow request must not be overtaken by the next retry tick: when the server finally wakes,
  // parallel retries would all succeed and post duplicate replies.
  if (inFlightRef.current) return;
  inFlightRef.current = true;

  if (!isRetry) {
    setMessages((prev) => [...prev, { text: msg, sender: 'user' }]);
    setIsTyping(true);
  }

  let result;
  try {
    result = await sendChatMessage(msg);
  } finally {
    inFlightRef.current = false;
  }

  if (result.ok) {
    // ── Success ────────────────────────────────────────────────────────
    if (retryTimerRef.current) {
      clearInterval(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    pendingMsgRef.current = null;
    setServerState('idle');
    setIsTyping(false);
    setMessages((prev) => [
      ...prev,
      { text: result.reply, sender: 'bot', sources: result.sources, links: result.links },
    ]);

  } else if (result.coldStart) {
    // ── 503 Cold-start ─────────────────────────────────────────────────
    if (!isRetry) {
      setServerState('warming');
      setIsTyping(false);
      pendingMsgRef.current = msg;

      setMessages((prev) => [
        ...prev,
        {
          text: "⏳ Waking up the AI… this usually takes about 20 seconds. I'll send your message automatically once it's ready!",
          sender: 'bot',
          isStatus: true,
        },
      ]);

      // deps object is stable across retries — refs are always current
      let tries = 0;
      retryTimerRef.current = setInterval(() => {
        if (!pendingMsgRef.current) return;

        if (++tries > MAX_RETRIES) {
          // Give up instead of retrying forever
          clearInterval(retryTimerRef.current);
          retryTimerRef.current = null;
          pendingMsgRef.current = null;
          setServerState('idle');
          setMessages((prev) => [
            ...prev,
            {
              text: "I couldn't reach the assistant. It may be down for a moment. Please try again shortly, or use the contact section of the portfolio.",
              sender: 'bot',
            },
          ]);
          return;
        }
        attemptSend(pendingMsgRef.current, true, deps);
      }, RETRY_INTERVAL_MS);
    }

  } else {
    // ── Other error ────────────────────────────────────────────────────
    if (retryTimerRef.current) {
      clearInterval(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    pendingMsgRef.current = null;
    setServerState('idle');
    setIsTyping(false);
    setMessages((prev) => [
      ...prev,
      {
        text: result.error || "Sorry, I couldn't reach the server. Please try again.",
        sender: 'bot',
      },
    ]);
  }
}

export default function Chatbot({ defaultOpen = false }) {
  const [isOpen, setIsOpen]           = useState(defaultOpen);
  const [messages, setMessages]       = useState([INITIAL_MESSAGE]);
  const [input, setInput]             = useState('');
  const [isTyping, setIsTyping]       = useState(false);
  const [serverState, setServerState] = useState('idle');

  const messagesEndRef = useRef(null);
  const inputRef       = useRef(null);
  const retryTimerRef  = useRef(null);
  const pendingMsgRef  = useRef(null);
  const inFlightRef    = useRef(false);

  // Stable deps object — refs are always current, setters never change
  const deps = { setMessages, setIsTyping, setServerState, retryTimerRef, pendingMsgRef, inFlightRef };

  // ── Auto-scroll ───────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // ── Focus input when chat opens ───────────────────────────────────────
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  // ── Escape closes the open chat panel ─────────────────────────────────
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setIsOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // ── Cleanup retry timer on unmount ────────────────────────────────────
  useEffect(() => {
    return () => {
      // Intentionally read at unmount: this ref holds a timer id (not a DOM node), and
      // we need whichever interval is running *now*, not the one from first render.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      if (retryTimerRef.current) clearInterval(retryTimerRef.current);
    };
  }, []);

  // ── Public handler called by UI ───────────────────────────────────────
  const handleSend = (text) => {
    const msg = (text ?? input).trim();
    if (!msg || isTyping || serverState === 'warming') return;
    setInput('');
    attemptSend(msg, false, deps);
  };

  // ── Status indicator label ────────────────────────────────────────────
  const statusLabel = serverState === 'warming'
    ? { text: 'Waking up…', color: 'text-yellow-400', dot: 'bg-yellow-400' }
    : { text: 'Online',     color: 'text-[#46d369]',  dot: 'bg-[#46d369]'  };

  return (
    <>
      {/* ── Launcher ──────────────────────────────────────────────────── */}
      {!isOpen && (
        <ChatLauncherButton onClick={() => setIsOpen(true)} dotClass={statusLabel.dot} />
      )}

      {/* ── Chat panel ────────────────────────────────────────────────── */}
      {isOpen && (
        <div role="dialog" aria-label="Portfolio assistant" className="fixed bottom-6 right-6 z-50 w-[calc(100vw-2rem)] sm:w-[360px] h-[500px] max-h-[calc(100vh-3rem)] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-gray-700">

          {/* Header */}
          <div className="bg-[#141414] px-4 py-3 flex items-center gap-3 flex-shrink-0">
            <div className="w-9 h-9 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0">
              <MessageCircle size={16} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white">Portfolio Assistant</p>
              <p className={`text-[11px] flex items-center gap-1.5 mt-0.5 ${statusLabel.color}`}>
                {serverState === 'warming'
                  ? <Loader size={10} className="animate-spin" />
                  : <span className={`w-1.5 h-1.5 rounded-full inline-block ${statusLabel.dot}`} />
                }
                {statusLabel.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={14} className="text-gray-400" />
            </button>
          </div>

          {/* Quick chips */}
          <div className="flex gap-2 flex-wrap px-3 py-2.5 border-b border-gray-700 bg-[#1a1a1a] flex-shrink-0">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleSend(chip.message)}
                disabled={serverState === 'warming'}
                className="text-[11px] px-3 py-1 rounded-full border border-gray-600 text-gray-400 hover:text-white hover:border-gray-400 bg-transparent transition whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div role="log" aria-live="polite" className="flex-1 overflow-y-auto bg-[#141414] px-3.5 py-3 flex flex-col gap-2.5 scrollbar-hide">
            <p className="text-[10px] text-gray-600 text-center">Today</p>

            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex items-end gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-medium flex-shrink-0
                    ${msg.sender === 'bot' ? 'bg-red-600 text-white' : 'bg-blue-600 text-white'}`}
                >
                  {msg.sender === 'bot' ? 'P' : 'U'}
                </div>

                {/* Bubble */}
                <div
                  className={`max-w-[76%] px-3.5 py-2.5 text-[13px] leading-relaxed
                    ${msg.sender === 'user'
                      ? 'bg-red-600 text-white rounded-2xl rounded-br-[4px]'
                      : msg.isStatus
                        ? 'bg-yellow-900/30 text-yellow-200 border border-yellow-700/40 rounded-2xl rounded-bl-[4px]'
                        : 'bg-[#2a2a2a] text-gray-200 rounded-2xl rounded-bl-[4px] border border-gray-700'
                    }`}
                >
                  {msg.text}

                  <MessageExtras links={msg.links} sources={msg.sources} />
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex items-end gap-2">
                <div className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center text-[10px] font-medium text-white flex-shrink-0">
                  P
                </div>
                <div className="bg-[#2a2a2a] border border-gray-700 rounded-2xl rounded-bl-[4px] px-4 py-3 flex gap-1.5 items-center">
                  {[0, 0.2, 0.4].map((delay, i) => (
                    <span
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-gray-500"
                      style={{ animation: `chatbotBlink 1.2s ${delay}s infinite` }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="bg-[#1a1a1a] border-t border-gray-700 px-3 py-3 flex-shrink-0">
            <div className={`flex items-center gap-2 bg-[#2a2a2a] rounded-full border px-4 py-1.5 transition-colors ${
              serverState === 'warming' ? 'border-yellow-700/50' : 'border-gray-600'
            }`}>
              <input
                ref={inputRef}
                type="text"
                aria-label="Message the assistant"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={
                  serverState === 'warming'
                    ? 'Waiting for server…'
                    : 'Ask me something…'
                }
                className="flex-1 bg-transparent text-sm text-white placeholder-gray-600 outline-none"
                disabled={isTyping || serverState === 'warming'}
              />
              <button
                type="button"
                onClick={() => handleSend()}
                aria-label="Send message"
                disabled={isTyping || !input.trim() || serverState === 'warming'}
                className="w-8 h-8 bg-red-600 hover:bg-red-700 rounded-full flex items-center justify-center flex-shrink-0 transition disabled:opacity-40"
              >
                <Send size={13} className="text-white" />
              </button>
            </div>
            <p className="text-[10px] text-gray-700 text-center mt-2">Powered by Portfolio AI</p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes chatbotBlink {
          0%, 80%, 100% { opacity: 0.2; }
          40% { opacity: 1; }
        }
      `}</style>
    </>
  );
}