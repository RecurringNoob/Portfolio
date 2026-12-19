import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '../contexts/useProfile.js';
import { User, Code, Brain, ArrowLeft, FileText } from 'lucide-react';
import { pingServer } from '../service/chatService.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

// The CV view is the home page now, so it is not a profile here.
const profiles = {
  personal:  { name: 'Personal',   color: 'bg-blue-600',    icon: User },
  fullstack: { name: 'Fullstack',  color: 'bg-red-600',     icon: Code },
  aiml:      { name: 'AI/ML',      color: 'bg-purple-600',  icon: Brain },
};

const subtitles = {
  personal:  'Journey & story',
  fullstack: 'Web & apps',
  aiml:      'ML & research',
};

export default function ProfileSelectionPage() {
  const { selectProfile } = useProfile();
  const navigate = useNavigate();
  useDocumentTitle("Who's watching?");

  // Wake the chatbot backend while the visitor is choosing a profile
  useEffect(() => {
    pingServer();
  }, []);

  const handleSelect = (key) => {
    selectProfile(key);
    navigate('/browse');
  };

  return (
    <div className="fixed inset-0 bg-[#141414] flex flex-col items-center justify-center z-50 px-4 overflow-y-auto">
      <Link
        to="/"
        className="absolute top-6 left-6 flex items-center gap-2 text-gray-400 hover:text-white transition text-sm"
      >
        <ArrowLeft size={18} /> Back to CV
      </Link>

      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-white text-4xl md:text-6xl font-medium mb-4 tracking-wide text-center"
      >
        Who's watching?
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="text-gray-500 text-sm md:text-base mb-12 text-center max-w-md"
      >
        Pick a profile to browse my work through that lens.
      </motion.p>

      <div className="flex flex-wrap justify-center gap-6 md:gap-10">
        {Object.entries(profiles).map(([key, p], i) => (
          <motion.button
            key={key}
            type="button"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 + i * 0.08 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleSelect(key)}
            className="group flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <div
              className={`w-32 h-32 md:w-40 md:h-40 rounded-xl ${p.color} flex items-center justify-center border-4 border-transparent group-hover:border-white group-focus-visible:border-white transition-all duration-300 shadow-2xl`}
            >
              <p.icon size={64} className="text-white opacity-90" />
            </div>
            <span className="text-gray-400 mt-4 text-lg md:text-xl group-hover:text-white group-focus-visible:text-white transition-colors font-medium">
              {p.name}
            </span>
            <span className="text-gray-500 text-xs mt-0.5 group-hover:text-gray-400 transition-colors">
              {subtitles[key]}
            </span>
          </motion.button>
        ))}
      </div>

      <a
        href="/resume.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-16 flex items-center gap-2 px-8 py-3 border-2 border-gray-600 text-gray-400 hover:text-white hover:border-white transition uppercase tracking-widest text-sm font-semibold"
      >
        <FileText size={16} /> Resume
      </a>
    </div>
  );
}
