// The chat widget is shared by the Netflix-style pages (red) and the CV page (violet, to match
// its palette). Class names are written out in full so Tailwind can see them.

export const CHAT_THEMES = {
  netflix: {
    pill: 'Need help exploring the portfolio?',
    launcherLayer: 'z-40',
    panelLayer: 'z-50',
    accent: 'bg-red-600',
    accentInteractive: 'bg-red-600 hover:bg-red-700',
    userBubble: 'bg-red-600',
    starters: null, // follows the profile picked on the landing page
  },
  cv: {
    pill: 'Ask about my work',
    // The CV page draws film-grain overlays at z-index 999-1000; the chat sits above them.
    launcherLayer: 'z-[1100]',
    panelLayer: 'z-[1101]',
    accent: 'bg-violet-600',
    accentInteractive: 'bg-violet-600 hover:bg-violet-500',
    userBubble: 'bg-violet-600',
    starters: 'cv',
  },
};

export const themeFor = (name) => CHAT_THEMES[name] ?? CHAT_THEMES.netflix;
