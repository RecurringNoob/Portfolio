import { lazy, Suspense, useEffect, useState } from 'react';
import ChatLauncherButton from './ChatLauncherButton.jsx';
import { onOpenChat } from '../chat/openChat.js';

const loadChatbox = () => import('./Chatbox.jsx');
const Chatbox = lazy(loadChatbox);

// Shows just the floating bubble. The chat UI (and its code) is only downloaded the
// first time the visitor clicks it (or a button elsewhere on the page calls openChat());
// hovering/focusing the bubble warms it up first.
export default function ChatLauncher({ theme = 'netflix' }) {
  const [requested, setRequested] = useState(false);
  const [draft, setDraft] = useState('');

  // Before the chat has loaded, this component hears openChat(). Afterwards the chat itself does.
  useEffect(() => {
    if (requested) return undefined;
    return onOpenChat((detail) => {
      setDraft(detail.draft ?? '');
      setRequested(true);
    });
  }, [requested]);

  if (!requested) {
    return (
      <ChatLauncherButton
        theme={theme}
        onClick={() => setRequested(true)}
        onPointerEnter={loadChatbox}
        onFocus={loadChatbox}
      />
    );
  }

  return (
    <Suspense fallback={<ChatLauncherButton theme={theme} />}>
      <Chatbox defaultOpen theme={theme} initialDraft={draft} />
    </Suspense>
  );
}
