import { useEffect } from 'react';

const SITE = 'Tanmay Khandelwal';
export const DEFAULT_TITLE = `${SITE} | Full Stack Developer & AI/ML Engineer`;

// Gives each route its own browser-tab / history / bookmark title.
// Call with no argument (the CV home) to restore the site-wide default.
export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : DEFAULT_TITLE;
  }, [title]);
}
