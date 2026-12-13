import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { Rail, MobileNav } from "./Rail";
import { OfflineBanner } from "./OfflineBanner";
import { InstallPrompt } from "./InstallPrompt";
import { TooltipProvider } from "./Tooltip";

/**
 * App shell: fixed header + left rail, scrollable main, persistent footer.
 * Keeps the children-prop pattern current App uses (routes are passed in,
 * not rendered via <Outlet/>). Phase 8 banners stay: the offline banner sits
 * just under the header; the install prompt floats above the footer.
 * UpdateBanner stays outside Layout (see App.tsx) so route changes never
 * unmount it.
 */
export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <TooltipProvider>
      <div className="relative min-h-screen">
        <Rail />
        <Header />

        <main className="relative z-10 pb-20 pl-0 pt-[52px] lg:pb-0 lg:pl-[72px]">
          <OfflineBanner />
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>

        <InstallPrompt />
        <Footer />
        <MobileNav />
      </div>
    </TooltipProvider>
  );
}

export default Layout;
