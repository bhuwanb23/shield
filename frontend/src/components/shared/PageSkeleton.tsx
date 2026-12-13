/** Full-page shimmer loader shown while lazy page chunks load (§4.4). */
export function PageSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-6 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="h-3 w-40 bg-panel-3" />
        <div className="mt-6 h-14 w-[min(100%,640px)] bg-panel-3" />
        <div className="mt-4 h-14 w-[min(100%,520px)] bg-panel-3" />
        <div className="mt-10 grid gap-px bg-hair sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 bg-panel-2" />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

export default PageSkeleton;
