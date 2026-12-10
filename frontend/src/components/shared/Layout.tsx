import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { OfflineBanner } from "./OfflineBanner";
import { InstallPrompt } from "./InstallPrompt";

/**
 * App shell (§4.5): sticky header, scrollable main, persistent footer.
 * Phase 8 adds the offline banner (§8.2) between header and main, and the
 * install prompt (§8.3) floating above the footer.
 */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-shield-deepNavy text-shield-foreground">
      <Header />
      <OfflineBanner />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">{children}</main>
      <InstallPrompt />
      <Footer />
    </div>
  );
}

export default Layout;
