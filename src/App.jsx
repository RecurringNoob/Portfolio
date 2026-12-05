import { lazy, Suspense, useEffect } from 'react';
import {
  Routes, Route, Navigate, useLocation, useNavigationType,
} from 'react-router-dom';
import { useProfile } from './contexts/useProfile.js';
import PortfolioPage from './pages/PortfolioPage.jsx';
import PageSkeleton from './components/PageSkeleton.jsx';
import { loadNetflixLayout, loadGate } from './lazyPages.js';

// The CV home page is bundled with the entry (it is the landing page, so no extra
// round-trip). Everything on the Netflix side is code-split and loaded on demand.
const NetflixLayout        = lazy(loadNetflixLayout);
const ProfileSelectionPage = lazy(loadGate);
const BrowsePage     = lazy(() => import('./pages/BrowsePage.jsx'));
const ProjectPage    = lazy(() => import('./pages/ProjectPage.jsx'));
const ProjectsPage   = lazy(() => import('./pages/ProjectsPage.jsx'));
const NewPopularPage = lazy(() => import('./pages/NewPopularPage.jsx'));
const MyListPage     = lazy(() => import('./pages/MyListPage.jsx'));
const Terminal       = lazy(() => import('./pages/Terminal.jsx'));

// Netflix-side pages need a chosen profile; without one, send visitors to the
// "Who's watching?" screen instead of rendering an empty page.
function RequireProfile({ children }) {
  const { profile } = useProfile();
  return profile ? children : <Navigate to="/select-profile" replace />;
}

// New pages start at the top. Back/forward (POP) and in-page anchors are left alone.
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP' && !hash) window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);

  return null;
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Home is the CV view: the fastest path to the information a recruiter wants */}
        <Route path="/" element={<PortfolioPage />} />
        <Route path="/portfolio" element={<Navigate to="/" replace />} />

        {/* Netflix experience (opt-in), code-split behind one layout */}
        <Route
          element={
            <Suspense fallback={<PageSkeleton />}>
              <NetflixLayout />
            </Suspense>
          }
        >
          <Route path="/select-profile" element={<ProfileSelectionPage />} />

          {/* Always accessible — no profile required (shareable links) */}
          <Route path="/terminal" element={<Terminal />} />
          <Route path="/project/:id" element={<ProjectPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/list" element={<MyListPage />} />

          {/* Profile-gated routes */}
          <Route path="/browse" element={<RequireProfile><BrowsePage /></RequireProfile>} />
          <Route path="/new-popular" element={<RequireProfile><NewPopularPage /></RequireProfile>} />
          <Route path="/my-list" element={<RequireProfile><MyListPage /></RequireProfile>} />
        </Route>

        {/* Anything unknown goes home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
