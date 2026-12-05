// Dynamic imports for the Netflix-side of the site. Kept in one module so the CV
// home page can warm them up (on hover/focus/touch of the "Netflix" buttons) without
// importing any of the heavy code itself.
export const loadNetflixLayout = () => import('./layouts/NetflixLayout.jsx');
export const loadGate = () => import('./pages/ProfileSelectionPage.jsx');

export const prefetchNetflix = () => {
  loadNetflixLayout();
  loadGate();
};
