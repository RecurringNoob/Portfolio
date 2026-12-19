import { useState, useEffect, lazy, Suspense } from 'react';
import { useProfile } from '../contexts/useProfile.js';
import Navbar from '../components/layout/Navbar';
import Billboard from '../components/common/Billboard';
import Row from '../components/common/Row';
import ProjectModal from '../components/ProjectModal';
import ChatLauncher from '../components/ChatLauncher';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

// The terminal overlay is only needed once someone opens it (Ctrl + ` or the navbar icon)
const Terminal = lazy(() => import('../components/Terminal'));

export default function BrowsePage() {
  const { profile } = useProfile();
  useDocumentTitle('Browse');
  const [selectedProject, setSelectedProject] = useState(null);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  useEffect(() => {
    const handleShortcut = (e) => {
      if (e.ctrlKey && e.key === '`') setIsTerminalOpen((prev) => !prev);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  if (!profile) return null;

  return (
    <div className="bg-[#141414] min-h-screen pb-20 selection:bg-[#E50914] relative">
      {isTerminalOpen && (
        <Suspense fallback={null}>
          <Terminal onClose={() => setIsTerminalOpen(false)} />
        </Suspense>
      )}
      <ChatLauncher />
      <Navbar
        profileColor={profile.color}
        onTerminal={() => setIsTerminalOpen(true)}
      />
      {/* No mt-16 needed now */}
      <Billboard hero={profile.hero} />

      <div className="-mt-16 relative z-10">
        {profile.sections.map((section, idx) => (
          <Row
            key={idx}
            title={section.title}
            projects={section.projects}
            onSelect={setSelectedProject}
          />
        ))}
      </div>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}