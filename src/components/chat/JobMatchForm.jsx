import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

const MIN = 50;      // the API's limits
const MAX = 15000;

// Full-panel form for pasting a job description. Long pastes into the message box are
// redirected here (see Chatbox), because a job description is not a chat message.
export default function JobMatchForm({ initialText = '', disabled, onSubmit, onClose }) {
  const [text, setText] = useState(initialText);
  const [role, setRole] = useState('');
  const areaRef = useRef(null);

  useEffect(() => { areaRef.current?.focus(); }, []);

  const length = text.trim().length;
  const valid = length >= MIN && length <= MAX;

  return (
    <div className="absolute inset-0 z-10 bg-[#141414] flex flex-col" role="group" aria-label="Match a job description">
      <div className="px-4 py-3 flex items-center gap-3 border-b border-gray-700">
        <div className="flex-1">
          <p className="text-sm font-medium text-white">Match a job description</p>
          <p className="text-[11px] text-gray-400 mt-0.5">See which required skills appear in the profile.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close job match"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <X size={14} className="text-gray-400" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-[11px] text-gray-400">
          Job title (optional)
          <input
            type="text" value={role} maxLength={200} onChange={(e) => setRole(e.target.value)}
            className="bg-[#2a2a2a] border border-gray-600 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-gray-400"
          />
        </label>

        <label className="flex flex-col gap-1 text-[11px] text-gray-400 flex-1 min-h-[140px]">
          Job description
          <textarea
            ref={areaRef} value={text} onChange={(e) => setText(e.target.value)}
            className="flex-1 min-h-[120px] resize-none bg-[#2a2a2a] border border-gray-600 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-gray-400"
          />
        </label>

        <p className={`text-[11px] ${length > MAX ? 'text-red-400' : 'text-gray-500'}`} aria-live="polite">
          {length < MIN
            ? `Paste at least ${MIN} characters (${length} so far).`
            : length > MAX
              ? `That is ${length - MAX} characters over the ${MAX.toLocaleString()} limit.`
              : `${length.toLocaleString()} characters.`}
        </p>
      </div>

      <div className="px-4 py-3 border-t border-gray-700 flex justify-end gap-2">
        <button type="button" onClick={onClose}
                className="px-4 py-2 rounded-full text-sm text-gray-300 hover:text-white hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Cancel
        </button>
        <button type="button" disabled={!valid || disabled} onClick={() => onSubmit({ jobDescription: text, role })}
                className="px-4 py-2 rounded-full text-sm font-medium bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
          Match skills
        </button>
      </div>
    </div>
  );
}
