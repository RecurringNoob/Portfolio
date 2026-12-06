import { ThumbsUp, ThumbsDown } from 'lucide-react';

const BTN =
  'w-6 h-6 rounded-full flex items-center justify-center transition ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-white';

export default function RatingButtons({ rating, failed, onRate }) {
  const pick = (value, label, Icon) => {
    const active = rating === value;
    return (
      <button
        type="button"
        onClick={() => onRate(value)}
        aria-label={label}
        aria-pressed={active}
        className={`${BTN} ${active ? 'bg-white/15 text-white' : 'text-gray-500 hover:text-gray-200 hover:bg-white/10'}`}
      >
        <Icon size={12} aria-hidden="true" />
      </button>
    );
  };

  return (
    <div className="mt-2 flex items-center gap-1" role="group" aria-label="Was this answer helpful?">
      {pick('thumbs_up', 'Helpful', ThumbsUp)}
      {pick('thumbs_down', 'Not helpful', ThumbsDown)}
      {rating && !failed && <span className="text-[11px] text-gray-500 ml-1" role="status">Thanks for the feedback</span>}
      {failed && <span className="text-[11px] text-yellow-500 ml-1" role="status">Couldn't save that. Try again.</span>}
    </div>
  );
}
