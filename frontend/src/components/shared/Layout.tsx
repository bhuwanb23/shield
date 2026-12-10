import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";

/** App shell (§4.5): sticky header, scrollable main, persistent footer. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-shield-deepNavy text-shield-foreground">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">{children}</main>
      <Footer />
    </div>
  );
}

export default Layout;
