import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// One poster in a row. A real <button>, so it is reachable by keyboard (Tab, Enter,
// Space) and announced properly by screen readers.
function Poster({ project, onSelect }) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'loaded' | 'error'

  return (
    <button
      type="button"
      onClick={() => onSelect(project)}
      aria-label={`Open ${project.title}`}
      className="group/card min-w-50 md:min-w-70 h-40 relative rounded-md overflow-hidden shrink-0 snap-start
                 bg-[#222] cursor-pointer transition-transform duration-300
                 hover:scale-110 hover:z-50 focus-visible:scale-105 focus-visible:z-50
                 origin-center will-change-transform
                 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      {status !== 'error' && (
        <img
          src={project.image}
          alt=""
          width={280}
          height={160}
          loading="lazy"
          decoding="async"
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('error')}
          className={`w-full h-full object-cover transition-opacity duration-500
                      ${status === 'loaded' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      {/* Skeleton shimmer until the image arrives */}
      {status === 'loading' && (
        <span aria-hidden="true" className="absolute inset-0 bg-[#2a2a2a] motion-safe:animate-pulse" />
      )}

      {/* Title: on hover/focus with a mouse; always visible where there is no hover
          (touch) and when the image failed to load */}
      <span
        className={`absolute inset-0 flex items-end p-3 text-left
                    bg-linear-to-t from-black/85 via-black/20 to-transparent transition
                    group-hover/card:opacity-100 group-focus-visible/card:opacity-100 no-hover:opacity-100
                    ${status === 'error' ? 'opacity-100' : 'opacity-0'}`}
      >
        <span className="text-white font-bold text-sm">{project.title}</span>
      </span>
    </button>
  );
}

export default function Row({ title, projects, onSelect }) {
  const rowRef = useRef(null);
  const navigate = useNavigate();

  const scroll = (dir) => {
    if (!rowRef.current) return;
    const { scrollLeft, clientWidth } = rowRef.current;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    rowRef.current.scrollTo({
      left: dir === 'left' ? scrollLeft - clientWidth : scrollLeft + clientWidth,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const handleSelect = (project) => {
    if (onSelect) onSelect(project);
    else navigate(`/project/${project.id}`);
  };

  // Arrows are for mouse/keyboard; on touch devices (no hover) rows are swiped instead.
  // Arrows overlay the track edges (inside the row's side padding) instead of sitting in their own
  // columns, so the first poster lines up with the title above it.
  const arrowClass =
    `absolute top-0 bottom-0 z-20 w-12 flex items-center justify-center text-white max-md:hidden
     opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 transition
     no-hover:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white`;

  return (
    <section aria-label={title} className="px-4 md:px-12 my-10 group/row">
      <h2 className="text-white text-xl font-bold mb-4">{title}</h2>

      {/* Full-bleed wrapper: the track scrolls edge to edge, its own padding re-aligns the posters */}
      <div className="relative -mx-4 md:-mx-12">
        <button
          type="button"
          onClick={() => scroll('left')}
          aria-label={`Scroll ${title} left`}
          className={`${arrowClass} left-0 bg-linear-to-r from-[#141414]/90 to-transparent`}
        >
          <ChevronLeft size={28} aria-hidden="true" className="drop-shadow" />
        </button>

        {/* Scrollable row (snaps to posters when swiped) */}
        <div
          ref={rowRef}
          className="flex gap-2 overflow-x-auto scrollbar-hide py-4 px-4 md:px-12 snap-x snap-proximity scroll-px-4 md:scroll-px-12"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {projects.map((p) => (
            <Poster key={p.id} project={p} onSelect={handleSelect} />
          ))}
        </div>

        <button
          type="button"
          onClick={() => scroll('right')}
          aria-label={`Scroll ${title} right`}
          className={`${arrowClass} right-0 bg-linear-to-l from-[#141414]/90 to-transparent`}
        >
          <ChevronRight size={28} aria-hidden="true" className="drop-shadow" />
        </button>
      </div>
    </section>
  );
}
