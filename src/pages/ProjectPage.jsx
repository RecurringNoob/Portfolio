import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useProfile } from '../contexts/useProfile';
import { getProject, profiles } from '../data/profiles';
import MyListButton from '../components/MyListButton.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import {
  Play, ArrowLeft, Share2, Check, Github,
  ChevronLeft, ChevronRight, X, ChevronDown
} from 'lucide-react';

// Projects without a demo or public repo use "#" as a placeholder; no button for those.
const hasUrl = (url) => /^https?:\/\//.test(url ?? '');

// ─── Image Gallery Strip ──────────────────────────────────────────────────────
function GalleryStrip({ images, title }) {
  const [lightbox, setLightbox] = useState(null);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const openerRef = useRef(null); // the thumbnail that opened the lightbox, so focus can return to it
  const count = images?.length ?? 0;
  const isOpen = lightbox !== null;

  // While the lightbox is open: Esc closes, arrow keys browse, Tab stays inside, the page behind
  // does not scroll. Focus moves in on open and goes back to the thumbnail on close.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      else if (e.key === 'ArrowLeft') setLightbox((i) => (i > 0 ? i - 1 : i));
      else if (e.key === 'ArrowRight') setLightbox((i) => (i < count - 1 ? i + 1 : i));
      else if (e.key === 'Tab') {
        const items = dialogRef.current?.querySelectorAll('button');
        if (!items?.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const opener = openerRef.current;
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [isOpen, count]);

  if (!count) return null;

  const navBtn =
    'absolute text-white/80 hover:text-white p-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

  return (
    <div id="screenshots" className="space-y-4 scroll-mt-6">
      <h2 className="text-2xl font-bold border-b border-gray-700 pb-4">Screenshots</h2>

      <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-hide">
        {images.map((src, i) => (
          <button
            key={i}
            type="button"
            onClick={(e) => { openerRef.current = e.currentTarget; setLightbox(i); }}
            aria-label={`View screenshot ${i + 1} of ${count} full size`}
            className="shrink-0 w-64 h-40 rounded-lg overflow-hidden relative group bg-[#222] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <img
              src={src}
              alt=""
              width={256}
              height={160}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition flex items-center justify-center">
              <span className="text-white text-xs font-bold bg-black/60 px-2 py-1 rounded">
                View
              </span>
            </div>
          </button>
        ))}
      </div>

      {isOpen && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} screenshots`}
          className="fixed inset-0 bg-black/90 z-[300] flex items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            ref={closeRef}
            type="button"
            aria-label="Close screenshots"
            className={`${navBtn} top-4 right-4`}
            onClick={() => setLightbox(null)}
          >
            <X size={28} aria-hidden="true" />
          </button>
          {lightbox > 0 && (
            <button
              type="button"
              aria-label="Previous screenshot"
              className={`${navBtn} left-4`}
              onClick={(e) => { e.stopPropagation(); setLightbox(lightbox - 1); }}
            >
              <ChevronLeft size={36} aria-hidden="true" />
            </button>
          )}
          <img
            src={images[lightbox]}
            alt={`${title} screenshot ${lightbox + 1} of ${count}`}
            className="max-w-[90vw] max-h-[85vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {lightbox < count - 1 && (
            <button
              type="button"
              aria-label="Next screenshot"
              className={`${navBtn} right-4`}
              onClick={(e) => { e.stopPropagation(); setLightbox(lightbox + 1); }}
            >
              <ChevronRight size={36} aria-hidden="true" />
            </button>
          )}
          <div className="absolute bottom-4 text-white/70 text-sm" aria-live="polite">
            {lightbox + 1} / {count}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Metrics Bar ─────────────────────────────────────────────────────────────
function MetricsBar({ metrics }) {
  if (!metrics?.length) return null;

  return (
    <div
      id="metrics"
      className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))] gap-3 scroll-mt-6"
    >
      {metrics.map((m, i) => {
        // "Not yet measured" is honest, not a win: keep the success colour for real numbers.
        const pending = /^\s*(not yet|n\/a|tbd)/i.test(String(m.value));
        return (
          <div
            key={i}
            className="bg-[#1e1e1e] border border-[#404040] rounded-xl px-3 py-4 min-h-24 text-center
                       flex flex-col items-center justify-center gap-1.5
                       [&:last-child:nth-child(odd)]:col-span-2 sm:[&:last-child:nth-child(odd)]:col-span-1"
          >
            <div className={`${pending ? 'text-gray-400' : 'text-[#46d369]'} font-black text-lg md:text-xl leading-tight text-balance`}>
              {m.value}
            </div>
            <div className="text-gray-400 text-[11px] uppercase tracking-widest">
              {m.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Case Study ───────────────────────────────────────────────────────────────
function CaseStudy({ caseStudy }) {
  if (!caseStudy) return null;

  const cols = [
    { label: 'Problem', color: 'text-red-400', border: 'border-red-500/30', bg: 'bg-red-500/5', content: caseStudy.problem },
    { label: 'Solution', color: 'text-blue-400', border: 'border-blue-500/30', bg: 'bg-blue-500/5', content: caseStudy.solution },
    { label: 'Outcome', color: 'text-[#46d369]', border: 'border-emerald-500/30', bg: 'bg-emerald-500/5', content: caseStudy.outcome },
  ];

  return (
    <div id="case-study" className="space-y-4 scroll-mt-6">
      <h2 className="text-2xl font-bold border-b border-gray-700 pb-4">Case Study</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cols.map(({ label, color, border, bg, content }) => (
          <div
            key={label}
            className={`rounded-xl border ${border} ${bg} p-5 space-y-3`}
          >
            <span className={`text-xs font-black uppercase tracking-widest ${color}`}>
              {label}
            </span>
            <p className="text-gray-300 text-sm leading-relaxed">{content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Video Embed ──────────────────────────────────────────────────────────────
function VideoEmbed({ videoUrl, title }) {
  if (!videoUrl) return null;

  const isYoutube = videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be');
  const isVimeo = videoUrl.includes('vimeo.com');

  const getEmbedUrl = () => {
    if (isYoutube) {
      const id = videoUrl.split('v=')[1]?.split('&')[0] || videoUrl.split('/').pop();
      return `https://www.youtube.com/embed/${id}`;
    }
    if (isVimeo) {
      const id = videoUrl.split('/').pop();
      return `https://player.vimeo.com/video/${id}`;
    }
    return null;
  };

  const embedUrl = getEmbedUrl();

  return (
    <div id="demo" className="space-y-4 scroll-mt-6">
      <h2 className="text-2xl font-bold border-b border-gray-700 pb-4">Demo</h2>
      {embedUrl ? (
        <div className="relative w-full rounded-xl overflow-hidden" style={{ paddingTop: '56.25%' }}>
          <iframe
            className="absolute inset-0 w-full h-full"
            src={embedUrl}
            title={`${title} demo`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <video
          src={videoUrl}
          controls
          className="w-full rounded-xl max-h-[480px] bg-black"
        >
          Your browser does not support the video tag.
        </video>
      )}
    </div>
  );
}

// ─── Architecture Section ─────────────────────────────────────────────────────
function ArchitectureSection({ architecture }) {
  if (!architecture) return null;

  const hasImage = typeof architecture === 'object' && architecture.image;
  const description = typeof architecture === 'string' ? architecture : architecture.description;
  const image = typeof architecture === 'object' ? architecture.image : null;

  return (
    <div id="architecture" className="space-y-4 scroll-mt-6">
      <h2 className="text-2xl font-bold border-b border-gray-700 pb-4">System Architecture</h2>
      <div className="space-y-4">
        {description && (
          <p className="text-gray-300 leading-relaxed">{description}</p>
        )}
        {hasImage && (
          <div className="rounded-xl overflow-hidden border border-[#404040]">
            <img
              src={image}
              alt="System architecture diagram"
              loading="lazy"
              decoding="async"
              className="w-full object-contain bg-[#1a1a1a]"
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Feature Accordion ────────────────────────────────────────────────────────
function FeatureAccordion({ features, projectImage }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className="space-y-3">
      {features.map((feature, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={index}
            className={`rounded-lg border transition-all duration-200
              ${isOpen
                ? 'border-white/20 bg-[#2a2a2a]'
                : 'border-transparent bg-[#1e1e1e] hover:bg-[#252525]'
              }`}
          >
            {/* The whole row is one button: Tab to reach it, Enter / Space to expand */}
            <h3>
              <button
                type="button"
                id={`feature-btn-${index}`}
                aria-expanded={isOpen}
                aria-controls={`feature-panel-${index}`}
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="flex flex-col md:flex-row gap-4 p-4 w-full text-left cursor-pointer select-none rounded-lg
                           focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {/* Thumbnail */}
                <span className="block w-full md:w-48 h-28 bg-gray-800 rounded relative overflow-hidden shrink-0">
                  <img
                    src={projectImage}
                    width={192}
                    height={112}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full object-cover transition duration-300
                      ${isOpen ? 'opacity-100 scale-105' : 'opacity-60'}`}
                    alt=""
                  />
                  <span className="absolute bottom-2 left-2 font-bold text-4xl text-white drop-shadow-md">
                    {index + 1}
                  </span>
                </span>

                {/* Title row */}
                <span className="flex flex-col justify-center flex-1 min-w-0">
                  <span className="flex justify-between items-start gap-2 mb-2">
                    <span className="font-bold text-base md:text-lg leading-snug">{feature.title}</span>
                    <span className="flex items-center gap-3 shrink-0">
                      {feature.duration && (
                        <span className="text-sm text-gray-400 whitespace-nowrap">{feature.duration}</span>
                      )}
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={`text-gray-400 transition-transform duration-300
                          ${isOpen ? 'rotate-180 text-white' : ''}`}
                      />
                    </span>
                  </span>

                  {/* Preview when collapsed */}
                  {!isOpen && (
                    <span className="block text-gray-400 text-sm line-clamp-2 font-normal">{feature.desc}</span>
                  )}
                </span>
              </button>
            </h3>

            {/* Expanded full description */}
            {isOpen && (
              <div
                id={`feature-panel-${index}`}
                role="region"
                aria-labelledby={`feature-btn-${index}`}
                className="px-4 pb-5 md:pl-[calc(12rem+2rem)]"
              >
                <p className="text-gray-300 text-sm leading-relaxed">{feature.desc}</p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();

  // Look the project up across ALL profiles so shared links work for visitors
  // who have no profile selected (or a different one).
  const project = getProject(id);
  useDocumentTitle(project?.title ?? 'Project not found');

  // "More like this": prefer the active profile's section, then fall back to
  // the other profiles (CV last, since its rows are not project lists).
  const findSection = (p) =>
    p?.sections?.find((s) => s.projects.some((x) => x.id === id));
  const section =
    findSection(profile) ??
    ['fullstack', 'aiml', 'personal', 'portfolio']
      .map((key) => findSection(profiles[key]))
      .find(Boolean);
  const relatedProjects = section
    ? section.projects.filter((p) => p.id !== id)
    : [];

  // Go back to wherever the visitor came from (CV, browse, another project...);
  // for a direct visit, fall back to the right home for them.
  const goBack = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(profile ? '/browse' : '/');
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  // Share: copy this project's link (falls back to the native share sheet if the clipboard is blocked)
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const handleShare = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      try { await navigator.share?.({ title: project?.title, url }); } catch { /* dismissed */ }
    }
  };

  if (!project) {
    return (
      <div className="min-h-screen bg-[#141414] text-white flex items-center justify-center">
        <p>Project not found.</p>
        <button onClick={() => navigate('/')} className="ml-4 underline">
          Go home
        </button>
      </div>
    );
  }

  const links = project.links || { demo: '#', code: '#' };
  // In-page anchors for whichever sections this project actually has
  const jumpLinks = [
    project.metrics?.length   && { id: 'metrics',      label: 'Key metrics' },
    project.caseStudy         && { id: 'case-study',   label: 'Case study' },
    project.gallery?.length   && { id: 'screenshots',  label: 'Screenshots' },
    project.videoUrl          && { id: 'demo',         label: 'Demo video' },
    project.architecture      && { id: 'architecture', label: 'Architecture' },
    project.features?.length  && { id: 'milestones',   label: 'Milestones' },
  ].filter(Boolean);

  return (
    <div className="bg-[#141414] min-h-screen font-sans text-white">

      {/* ── Hero ── */}
      <div className="relative w-full min-h-[60vh] md:min-h-[80vh] flex flex-col justify-between bg-linear-to-br from-[#2b1d4f] to-[#0f2f4a]">
        <div className="absolute inset-0">
          <img
            src={project.image}
            alt=""
            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
            width={1200}
            height={675}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#141414] via-[#141414]/30 to-black/60" />
          <div className="absolute inset-0 bg-linear-to-r from-[#141414] via-[#141414]/40 to-transparent" />
        </div>

        <div className="relative z-10 px-4 md:px-10 pt-6">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-2 text-white/80 hover:text-white transition
                       bg-black/50 px-4 py-2 rounded-full backdrop-blur-md"
          >
            <ArrowLeft size={20} />
            <span className="font-bold">Back</span>
          </button>
        </div>

        <div className="relative z-10 px-6 md:px-16 pb-10 md:pb-16 pt-8 w-full md:w-[65%] space-y-5">
          <h1
            className="font-black tracking-tighter uppercase drop-shadow-2xl leading-none text-balance"
            style={{ fontSize: 'clamp(1.75rem, 5vw, 4.5rem)' }}
          >
            {project.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3 text-sm md:text-base font-medium text-gray-300">
            <span className="text-[#46d369] font-bold">{project.match || '98% Match'}</span>
            <span className="text-gray-400">{project.year || '2024'}</span>
            <span className="border border-gray-500 px-1 rounded text-xs">{project.rating || 'HD'}</span>
            <span className="text-white">{project.duration || 'Project'}</span>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            {hasUrl(links.demo) && (
              <a
                href={links.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-white text-black px-6 md:px-8 py-2 md:py-3 rounded font-bold hover:bg-white/90 transition"
              >
                <Play fill="black" size={22} /> Live Demo
              </a>
            )}
            {hasUrl(links.code) && (
              <a
                href={links.code}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center gap-2 px-6 md:px-8 py-2 md:py-3 rounded font-bold transition ${
                  hasUrl(links.demo)
                    ? 'bg-gray-500/40 text-white hover:bg-gray-500/30 backdrop-blur-sm'
                    : 'bg-white text-black hover:bg-white/90' /* the only action here, so it leads */
                }`}
              >
                <Github size={22} /> Source Code
              </a>
            )}
            <MyListButton projectId={project.id} size={34} />
            <div className="relative">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Copy link to this project"
                title="Copy link"
                className="p-3 border-2 border-gray-500/50 rounded-full hover:border-white transition
                           focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                {copied
                  ? <Check size={20} className="text-emerald-400" aria-hidden="true" />
                  : <Share2 size={20} aria-hidden="true" />}
              </button>
              <span role="status" className="sr-only">{copied ? 'Link copied to the clipboard' : ''}</span>
              {copied && (
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-2 text-xs font-semibold bg-white text-black rounded px-2 py-1 whitespace-nowrap"
                >
                  Link copied
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Content Grid ── */}
      <div className="px-6 md:px-16 grid grid-cols-1 lg:grid-cols-3 gap-10 mt-8 relative z-10 pb-8">

        {/* Left: main content */}
        <div className="lg:col-span-2 space-y-10">
          <p className="text-lg md:text-xl text-white leading-relaxed">{project.description}</p>

          <MetricsBar metrics={project.metrics} />
          <CaseStudy caseStudy={project.caseStudy} />
          <GalleryStrip images={project.gallery} title={project.title} />
          <VideoEmbed videoUrl={project.videoUrl} title={project.title} />
          <ArchitectureSection architecture={project.architecture} />

          {/* ── Key Milestones — expandable accordion ── */}
          {project.features?.length > 0 && (
            <div id="milestones" className="scroll-mt-6">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-gray-700 pb-4 mb-6">
                <h2 className="text-2xl font-bold">Key Milestones</h2>
                <span className="text-base sm:text-lg text-gray-400">{project.title}</span>
              </div>
              <FeatureAccordion features={project.features} projectImage={project.image} />
            </div>
          )}
        </div>

        {/* Right: metadata sidebar */}
        <aside aria-label="Project details" className="space-y-6 text-sm lg:sticky lg:top-8 lg:self-start">
          <dl className="space-y-6">
            <div className="flex flex-col gap-2">
              <dt className="text-xs uppercase tracking-widest text-gray-400">Tech stack</dt>
              <dd>
                <ul className="flex flex-wrap gap-2">
                  {project.technologies.map((t) => (
                    <li key={t} className="text-xs text-gray-100 bg-white/8 border border-white/10 rounded-full px-3 py-1">{t}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div className="flex flex-col gap-2">
              <dt className="text-xs uppercase tracking-widest text-gray-400">Role</dt>
              <dd className="text-white">{project.role || 'Developer'}</dd>
            </div>
            <div className="flex flex-col gap-2">
              <dt className="text-xs uppercase tracking-widest text-gray-400">Difficulty</dt>
              <dd className="text-white">{project.difficulty || 'Standard'}</dd>
            </div>
            {project.tags?.length > 0 && (
              <div className="flex flex-col gap-2">
                <dt className="text-xs uppercase tracking-widest text-gray-400">Tags</dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {project.tags.map((tag) => (
                      <li key={tag} className="text-xs text-gray-300 border border-white/15 rounded-full px-3 py-1">{tag}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>

          {jumpLinks.length > 1 && (
            <nav aria-label="On this page" className="pt-4 border-t border-[#404040]">
              <p className="text-xs uppercase tracking-widest text-gray-400 mb-2">On this page</p>
              <ul className="flex flex-col gap-1">
                {jumpLinks.map(({ id: anchor, label }) => (
                  <li key={anchor}>
                    <a
                      href={`#${anchor}`}
                      className="inline-block py-0.5 text-gray-300 hover:text-white hover:underline underline-offset-4
                                 focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </aside>
      </div>

      {/* ── More Like This ── */}
      {relatedProjects.length > 0 && (
        <div className="px-6 md:px-16 pb-20 border-t-2 border-[#404040] pt-10 mx-6 md:mx-16">
          <h2 className="text-2xl font-bold mb-6">More Like This</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {relatedProjects.slice(0, 4).map((p) => (
              <Link
                key={p.id}
                to={`/project/${p.id}`}
                className="block bg-[#2f2f2f] rounded-md overflow-hidden hover:scale-105 focus-visible:scale-105 transition duration-300 group focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <div className="h-32 md:h-40 relative">
                  <img src={p.image} width={320} height={160} loading="lazy" decoding="async" className="w-full h-full object-cover" alt="" />
                  <span className="absolute top-2 right-2 text-[10px] font-bold bg-black/60 px-1 py-0.5 rounded text-white">
                    {p.category}
                  </span>
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition">
                    <div className="bg-white rounded-full p-2">
                      <Play fill="black" size={16} className="text-black" />
                    </div>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[#46d369] font-bold text-xs">{p.match || '90% Match'}</span>
                    <span className="border border-gray-500 px-1 text-[10px] text-gray-400">{p.rating || 'HD'}</span>
                  </div>
                  <p className="text-sm font-semibold text-white line-clamp-2">{p.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}