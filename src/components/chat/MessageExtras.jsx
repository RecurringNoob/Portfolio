import { ExternalLink } from 'lucide-react';

// `links` are actions (download the resume, contact section, GitHub); `sources` are the parts of
// the portfolio the answer was based on. Both open in a NEW tab so the conversation is kept
// (the chat lives inside the browse page and would reset if the visitor navigated away).
const hrefOf = (item) => item.url || item.path;

const CHIP =
  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

export default function MessageExtras({ links = [], sources = [] }) {
  const actions = links.filter(hrefOf);
  const refs = sources.filter(hrefOf);
  if (actions.length === 0 && refs.length === 0) return null;

  return (
    <div className="mt-2.5 flex flex-col gap-2">
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {actions.map((l) => (
            <a key={hrefOf(l)} href={hrefOf(l)} target="_blank" rel="noopener noreferrer"
               className={`${CHIP} bg-red-600 text-white hover:bg-red-700`}>
              {l.label}
              <ExternalLink size={10} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}

      {refs.length > 0 && (
        <div>
          <p className="text-[11px] text-gray-500 mb-1">Sources</p>
          <div className="flex flex-wrap gap-1.5">
            {refs.map((s) => (
              <a key={s.id} href={hrefOf(s)} target="_blank" rel="noopener noreferrer"
                 className={`${CHIP} border border-gray-600 text-gray-300 hover:text-white hover:border-gray-400`}>
                {s.title}
                <ExternalLink size={10} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
