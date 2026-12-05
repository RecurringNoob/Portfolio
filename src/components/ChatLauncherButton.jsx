import { MessageCircle } from 'lucide-react';

// The floating chat bubble. Shared by the on-demand ChatLauncher (before the chat code
// has loaded) and by Chatbox itself (after the visitor closes the panel).
export default function ChatLauncherButton({ onClick, onPointerEnter, onFocus, dotClass = 'bg-[#46d369]' }) {
  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      <div className="bg-white dark:bg-[#1f1f1f] border border-gray-200 dark:border-gray-700 rounded-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300 shadow-sm whitespace-nowrap">
        Need help exploring the portfolio?
      </div>
      <button
        type="button"
        onClick={onClick}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
        aria-label="Open chat assistant"
        className="relative w-14 h-14 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#141414]"
      >
        <MessageCircle size={24} aria-hidden="true" />
        <span aria-hidden="true" className={`absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${dotClass}`} />
      </button>
    </div>
  );
}
