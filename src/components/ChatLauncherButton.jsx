import { MessageCircle } from 'lucide-react';
import { themeFor } from '../chat/theme.js';

// The floating chat bubble. Shared by the on-demand ChatLauncher (before the chat code
// has loaded) and by Chatbox itself (after the visitor closes the panel).
export default function ChatLauncherButton({ onClick, onPointerEnter, onFocus, dotClass = 'bg-[#46d369]', theme = 'netflix' }) {
  const t = themeFor(theme);
  return (
    <div className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 ${t.launcherLayer} flex flex-col items-end gap-3`}>
      <div className="hidden sm:block bg-white dark:bg-[#1f1f1f] border border-gray-200 dark:border-gray-700 rounded-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 shadow-sm whitespace-nowrap">
        {t.pill}
      </div>
      <button
        type="button"
        onClick={onClick}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
        aria-label="Open chat assistant"
        className={`relative w-14 h-14 ${t.accentInteractive} text-white rounded-full flex items-center justify-center shadow-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]`}
      >
        <MessageCircle size={24} aria-hidden="true" />
        <span aria-hidden="true" className={`absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${dotClass}`} />
      </button>
    </div>
  );
}
