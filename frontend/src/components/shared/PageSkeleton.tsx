/** Full-page shimmer loader shown while lazy page chunks load (§4.4). */
export function PageSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-6 py-4">
      <div className="h-10 w-2/3 rounded-xl bg-gradient-to-r from-shield-surface via-shield-border to-shield-surface bg-[length:200%_100%] animate-shimmer" />
      <div className="glass-card h-40 w-full bg-gradient-to-r from-shield-surface via-shield-border to-shield-surface bg-[length:200%_100%] animate-shimmer" />
      <div className="glass-card h-32 w-full bg-gradient-to-r from-shield-surface via-shield-border to-shield-surface bg-[length:200%_100%] animate-shimmer" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

export default PageSkeleton;
