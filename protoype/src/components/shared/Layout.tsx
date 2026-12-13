import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileNav, Rail } from "./Rail";
import { TooltipProvider } from "./Tooltip";

function RouteSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6">
      <div className="h-3 w-40 animate-pulse bg-panel-3" />
      <div className="mt-6 h-14 w-[min(100%,640px)] animate-pulse bg-panel-3" />
      <div className="mt-4 h-14 w-[min(100%,520px)] animate-pulse bg-panel-3" />
      <div className="mt-10 grid gap-px bg-hair sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 animate-pulse bg-panel-2" />
        ))}
      </div>
    </div>
  );
}

/** Header + main + footer. Every route renders inside this shell. */
export function Layout() {
  const location = useLocation();

  return (
    <TooltipProvider>
      <div className="relative min-h-screen">
        <Rail />
        <Header />

        <main className="relative z-10 pb-20 pt-[52px] lg:pb-0 lg:pl-[72px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <Suspense fallback={<RouteSkeleton />}>
                <Outlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
        <MobileNav />
      </div>
    </TooltipProvider>
  );
}
