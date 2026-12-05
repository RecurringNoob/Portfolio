import { motion } from 'framer-motion';
import { Plus, Check } from 'lucide-react';
import { useMyList } from '../hooks/useMyList.js';

// Drop this onto any project card. Clicking never bubbles to the card's onClick.
export default function MyListButton({ projectId, size = 20 }) {
  const { has, toggle } = useMyList();
  const saved = has(projectId);
  const label = saved ? 'Remove from My List' : 'Add to My List';

  return (
    <motion.button
      type="button"
      onClick={(e) => { e.stopPropagation(); toggle(projectId); }}
      whileHover={{ scale: 1.15 }}
      whileTap={{ scale: 0.9 }}
      title={label}
      aria-label={label}
      aria-pressed={saved}
      className={`rounded-full border-2 p-1 transition-colors duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black
        ${saved
          ? 'border-white bg-white text-black'
          : 'border-gray-400 text-gray-300 hover:border-white hover:text-white bg-black/50'
        }`}
    >
      {saved
        ? <Check size={size - 4} strokeWidth={3} aria-hidden="true" />
        : <Plus  size={size - 4} aria-hidden="true" />
      }
    </motion.button>
  );
}
