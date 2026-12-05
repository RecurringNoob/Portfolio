// Dependency-free loading skeleton (Tailwind only) shown while a lazy route's chunk loads.
export default function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#141414]" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-16 bg-black/60" />
      <div className="h-[55vh] min-h-[320px] bg-[#1c1c1c] motion-safe:animate-pulse" />
      {[0, 1].map((row) => (
        <div key={row} className="px-4 md:px-12 my-10">
          <div className="h-5 w-40 rounded bg-[#222] mb-4 motion-safe:animate-pulse" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="min-w-50 md:min-w-70 h-40 rounded-md bg-[#222] motion-safe:animate-pulse"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
