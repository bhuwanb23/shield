import { motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle,
  Clock,
  CreditCard,
  DollarSign,
  EyeOff,
  Flame,
  Gift,
  Globe,
  KeyRound,
  Link,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Scale,
  ShieldAlert,
  Smartphone,
  Timer,
  User,
  type LucideIcon,
} from "lucide-react";
import { findRedFlagPhrase } from "../../data/redFlagPhrases";
import type { RedFlag } from "../../types/shield";
import { Badge } from "../shared/Badge";

/**
 * Red flags list (Phase 5 §5.6), adapted to the real API shape: flags are
 * `{ name, severity, explanation }` objects (backend `models.rs`), not the
 * spec's draft string array. Icon/explanation come from the phrase library
 * when the flag name matches; otherwise sensible defaults apply.
 */

export interface RedFlagsListProps {
  redFlags: RedFlag[];
  isPartial: boolean;
}

// Explicit map (not a namespace import) so tree-shaking keeps only these icons.
const ICONS: Record<string, LucideIcon> = {
  AlertTriangle,
  Camera,
  Clock,
  CreditCard,
  DollarSign,
  EyeOff,
  Flame,
  Gift,
  Globe,
  KeyRound,
  Link,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Scale,
  ShieldAlert,
  Smartphone,
  Timer,
  User,
};

function resolveIcon(iconName: string | undefined): LucideIcon {
  return (iconName !== undefined && ICONS[iconName]) || AlertTriangle;
}

export function RedFlagsList({ redFlags, isPartial }: RedFlagsListProps) {
  return (
    <section aria-label="Red flags">
      <h3 className="text-sm font-semibold text-shield-foreground uppercase tracking-wide mb-3">
        Red Flags{" "}
        <span className="text-shield-muted font-normal normal-case tracking-normal">
          ({redFlags.length})
        </span>
      </h3>

      {isPartial && redFlags.length === 0 ? (
        <div className="h-10 rounded-xl bg-white/5 animate-shimmer" aria-hidden />
      ) : redFlags.length === 0 && !isPartial ? (
        <div className="flex items-center gap-2 text-shield-safeGreen border border-shield-safeGreen/30 bg-shield-safeGreen/5 rounded-xl p-3">
          <CheckCircle size={18} aria-hidden />
          <span className="text-sm font-medium">No specific red flags detected</span>
        </div>
      ) : (
        <motion.ul className="flex flex-col gap-2">
          {redFlags.map((flag, index) => {
            const isHigh = flag.severity === "high";
            const phrase = findRedFlagPhrase(flag.name);
            const Icon = resolveIcon(phrase?.icon_name);
            const explanation =
              flag.explanation.trim().length > 0
                ? flag.explanation
                : (phrase?.user_explanation ??
                  "This element is unusual and warrants caution.");
            return (
              <motion.li
                key={`${flag.name}-${index}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.2, ease: "easeOut" }}
                className={`flex items-start gap-3 p-3 rounded-xl border ${
                  isHigh
                    ? "border-shield-dangerRed/30 bg-shield-dangerRed/5"
                    : "border-shield-warningAmber/30 bg-shield-warningAmber/5"
                }`}
              >
                <Icon
                  size={16}
                  aria-hidden
                  className={`flex-shrink-0 mt-0.5 ${
                    isHigh ? "text-shield-dangerRed" : "text-shield-warningAmber"
                  }`}
                />
                <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                  <span className="text-sm font-medium text-shield-foreground">
                    {flag.name}
                  </span>
                  <span className="text-xs text-shield-muted">{explanation}</span>
                </div>
                <Badge
                  variant={isHigh ? "danger" : "suspicious"}
                  size="sm"
                  label={isHigh ? "HIGH" : "MED"}
                  showDot={false}
                />
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </section>
  );
}

export default RedFlagsList;
