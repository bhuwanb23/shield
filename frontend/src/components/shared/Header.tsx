import { Link, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { cn } from "../../lib/utils";
import { Badge } from "./Badge";

/** Sticky app header: logo, nav with active state, BETA honesty pill (§4.5). */
export function Header() {
  const { pathname } = useLocation();
  const links = [
    { to: "/scan", label: "Scan", active: pathname.startsWith("/scan") },
    { to: "/crisis", label: "Crisis Help", active: pathname.startsWith("/crisis") },
  ] as const;

  return (
    <header className="sticky top-0 z-50 glass-card border-b border-shield-border">
      <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shield-cyberCyan rounded-lg"
          aria-label="SHIELD home"
        >
          <ShieldCheck className="h-5 w-5 text-shield-shieldPurple" aria-hidden="true" />
          <span className="text-gradient font-bold text-xl tracking-tight">SHIELD</span>
        </Link>

        <nav aria-label="Primary" className="hidden xs:flex items-center gap-2 sm:gap-4">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "px-2 py-1 text-sm font-medium transition-colors duration-200 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shield-cyberCyan rounded-sm",
                link.active
                  ? "text-shield-shieldPurple border-shield-shieldPurple"
                  : "text-shield-muted hover:text-shield-foreground border-transparent",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <Badge variant="uncertain" label="BETA" size="sm" showDot={false} />
      </div>
    </header>
  );
}

export default Header;
