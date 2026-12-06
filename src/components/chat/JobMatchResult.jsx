// Result of POST /job-match: how many of the required skills in a job description appear in
// the profile. It only compares skills that are written down; the recommendation says so.
export default function JobMatchResult({ result, roleName }) {
  const matched = result.matchedKeywords ?? [];
  const missing = result.missingKeywords ?? [];
  const hasScore = matched.length + missing.length > 0;
  const percent = Math.round((result.atsScore ?? 0) * 100);
  const tone = percent >= 80 ? 'bg-[#46d369]' : percent >= 50 ? 'bg-yellow-400' : 'bg-red-500';

  const chips = (items, className) => (
    <div className="flex flex-wrap gap-1.5">
      {items.map((k) => <span key={k} className={`rounded-full px-2.5 py-1 text-[11px] ${className}`}>{k}</span>)}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {hasScore && (
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-white">{percent}%</span>
            <span className="text-xs text-gray-400">of required skills{roleName ? ` for ${roleName}` : ''} are in the profile</span>
          </div>
          <div
            role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
            aria-label="Share of required skills found in the profile"
            className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden"
          >
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}

      <p>{result.recommendation}</p>

      {matched.length > 0 && (
        <div>
          <p className="text-[11px] text-gray-500 mb-1">Found in the profile</p>
          {chips(matched, 'border border-[#46d369]/50 text-[#7be495]')}
        </div>
      )}
      {missing.length > 0 && (
        <div>
          <p className="text-[11px] text-gray-500 mb-1">Not listed in the profile</p>
          {chips(missing, 'border border-gray-600 text-gray-300')}
        </div>
      )}

      {hasScore && (
        <p className="text-[11px] text-gray-500">
          Based on skills written in the profile. A missing skill may still be covered by project work, so ask the assistant about it.
        </p>
      )}
    </div>
  );
}
