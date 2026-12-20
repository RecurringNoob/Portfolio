import { useMemo, useRef, useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookmarkX, Plus, ListVideo, Share2, Check } from 'lucide-react';
import { useMyList } from '../hooks/useMyList.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import { getProject } from '../data/profiles';

const MAX_SHARED = 40;

// ?ids=a,b,c → validated, de-duplicated, capped list of ids
const parseIds = (raw) => [
  ...new Set(
    (raw || '')
      .split(',')
      .map((s) => s.trim())
      .filter((id) => /^[\w-]+$/.test(id))
  ),
].slice(0, MAX_SHARED);

// Resolve against ALL profiles, so a saved/shared id never silently disappears
const resolveProjects = (ids) => ids.map(getProject).filter(Boolean);

// One page, two modes:
//   /my-list  → your own list (needs a profile, editable, can be shared)
//   /list?ids → a read-only list someone shared with you (no profile needed)
export default function MyListPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const { list, add, remove } = useMyList();

  const isShared = pathname === '/list';
  useDocumentTitle(isShared ? 'Shared list' : 'My List');
  const ids = isShared ? parseIds(params.get('ids')) : list;
  const idsKey = ids.join(',');

  const saved = useMemo(
    () => resolveProjects(idsKey ? idsKey.split(',') : []),
    [idsKey]
  );

  // ── Remove, with a few seconds to undo (it used to be instant and permanent) ──
  const [undo, setUndo] = useState(null); // { id, title, at }
  const undoTimer = useRef(null);
  useEffect(() => () => clearTimeout(undoTimer.current), []);

  const handleRemove = (project) => {
    setUndo({ id: project.id, title: project.title, at: list.indexOf(project.id) });
    remove(project.id);
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 6000);
  };
  const handleUndo = () => {
    if (!undo) return;
    add(undo.id, undo.at);
    clearTimeout(undoTimer.current);
    setUndo(null);
  };

  // ── Share my list ────────────────────────────────────────────────────
  const [copied, setCopied] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const shareUrl = `${window.location.origin}/list?ids=${list.join(',')}`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setManualUrl('');
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked (insecure context / permissions): show the link to copy by hand
      setManualUrl(shareUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#141414] text-white pb-20">

      {/* Header */}
      <div className="px-4 md:px-12 pt-8 pb-6 border-b border-white/5">
        <button
          type="button"
          onClick={() => navigate(isShared ? '/' : '/browse')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition text-sm mb-6"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {isShared ? 'Back to CV' : 'Back to Browse'}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ListVideo size={28} className="text-emerald-400" aria-hidden="true" />
            <div>
              <h1 className="text-2xl font-black tracking-tight">
                {isShared ? 'Shared List' : 'My List'}
              </h1>
              <p className="text-gray-400 text-sm mt-0.5">
                {saved.length === 0
                  ? (isShared ? 'Nothing to show' : 'No saved projects yet')
                  : `${saved.length} ${isShared ? '' : 'saved '}project${saved.length !== 1 ? 's' : ''}${isShared ? ' picked from this portfolio' : ''}`}
              </p>
            </div>
          </div>

          {!isShared && saved.length > 0 && (
            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/25 text-sm font-semibold text-gray-200 hover:text-white hover:border-white/60 transition"
              >
                {copied
                  ? <Check size={16} aria-hidden="true" className="text-emerald-400" />
                  : <Share2 size={16} aria-hidden="true" />}
                {copied ? 'Link copied' : 'Share my list'}
              </button>
              <span role="status" aria-live="polite" className="sr-only">
                {copied ? 'Link to your list copied to the clipboard' : ''}
              </span>
            </div>
          )}
        </div>

        {manualUrl && (
          <div className="mt-4 max-w-xl">
            <label htmlFor="share-url" className="block text-xs text-gray-400 mb-1">
              Copy this link to share your list:
            </label>
            <input
              id="share-url"
              readOnly
              value={manualUrl}
              onFocus={(e) => e.target.select()}
              className="w-full bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
        )}
      </div>

      <div className="px-4 md:px-12 mt-8">
        <AnimatePresence mode="popLayout">
          {saved.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-32 text-center"
            >
              <ListVideo size={56} className="text-gray-700 mb-4" aria-hidden="true" />
              {isShared ? (
                <>
                  <p className="text-gray-400 text-lg font-semibold">This list is empty or the link is invalid</p>
                  <Link
                    to="/"
                    className="mt-6 px-5 py-2 bg-white text-black rounded-lg text-sm font-semibold hover:bg-gray-200 transition"
                  >
                    Open the portfolio
                  </Link>
                </>
              ) : (
                <>
                  <p className="text-gray-400 text-lg font-semibold">Your list is empty</p>
                  <p className="text-gray-500 text-sm mt-2 max-w-xs">
                    Open a project and tap the <Plus size={12} className="inline" aria-hidden="true" /> button to save it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/browse')}
                    className="mt-6 px-5 py-2 bg-white text-black rounded-lg text-sm font-semibold hover:bg-gray-200 transition"
                  >
                    Browse Projects
                  </button>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="grid"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4"
            >
              {saved.map((project, i) => (
                <motion.div
                  key={project.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.2 } }}
                  transition={{ delay: i * 0.05, duration: 0.3 }}
                  className="relative group rounded-lg overflow-hidden bg-[#181818] border border-white/5 hover:border-white/20 focus-within:border-white/40 transition-all hover:shadow-2xl"
                >
                  <Link
                    to={`/project/${project.id}`}
                    className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                  >
                    <div className="aspect-video overflow-hidden">
                      {project.image ? (
                        <img
                          src={project.image}
                          alt=""
                          width={320}
                          height={180}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-linear-to-br from-gray-800 to-gray-900" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-white line-clamp-2" title={project.title}>{project.title}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-[11px] text-gray-500">{project.year}</span>
                        {project.category && (
                          <span className="text-[10px] bg-white/5 text-gray-400 rounded px-1.5 py-0.5">
                            {project.category}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  {/* Remove (own list only): shown on hover/focus, always visible without hover */}
                  {!isShared && (
                    <motion.button
                      type="button"
                      onClick={() => handleRemove(project)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      aria-label={`Remove ${project.title} from My List`}
                      title="Remove from My List"
                      className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 no-hover:opacity-100 transition-opacity duration-200 bg-black/70 rounded-full p-1 text-gray-300 hover:text-[#E50914] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <BookmarkX size={15} aria-hidden="true" />
                    </motion.button>
                  )}
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Undo bar */}
      <div role="status" aria-live="polite" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-4 w-full max-w-md pointer-events-none">
        {undo && (
          <div className="pointer-events-auto flex items-center justify-between gap-4 bg-[#2a2a2a] border border-white/15 rounded-lg shadow-2xl px-4 py-3 text-sm">
            <span className="text-gray-200 truncate">Removed “{undo.title}”</span>
            <button
              type="button"
              onClick={handleUndo}
              className="shrink-0 font-bold text-white underline underline-offset-4 hover:text-emerald-400 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Undo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
