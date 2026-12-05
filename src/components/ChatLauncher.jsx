import { lazy, Suspense, useState } from 'react';
import ChatLauncherButton from './ChatLauncherButton.jsx';

const loadChatbox = () => import('./Chatbox.jsx');
const Chatbox = lazy(loadChatbox);

// Shows just the floating bubble. The chat UI (and its code) is only downloaded the
// first time the visitor clicks it; hovering/focusing the bubble warms it up first.
export default function ChatLauncher() {
  const [requested, setRequested] = useState(false);

  if (!requested) {
    return (
      <ChatLauncherButton
        onClick={() => setRequested(true)}
        onPointerEnter={loadChatbox}
        onFocus={loadChatbox}
      />
    );
  }

  return (
    <Suspense fallback={<ChatLauncherButton />}>
      <Chatbox defaultOpen />
    </Suspense>
  );
}
