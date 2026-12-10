import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ExternalLink, Phone } from "lucide-react";
import { Badge } from "../shared/Badge";
import { Card } from "../shared/Card";
import { resourceLinks } from "../../data/resourceLinks";
import { externalLinkProps } from "../../lib/links";
import type {
  CrisisScenario,
  PlanResponse,
  ResourceLink,
} from "../../types/shield";

/**
 * Resource links (Phase 6 §6.6), adapted to the real backend shape:
 * `PlanResponse.resources` entries carry `name/url/description/ageRestricted`
 * (no ids). Age-gating is deterministic client-side via names + the
 * backend `ageRestricted` field + store `isMinor`:
 * - minor → Take It Down primary, StopNCII hidden
 * - adult → StopNCII primary, Take It Down hidden
 * - null  → both shown when the scenario has image content
 */

export interface ResourceLinksProps {
  scenario: CrisisScenario;
  isMinor: boolean | null;
  planResources: ResourceLink[];
  /** Backend crisis lines (§2.8: sextortion/deepfake only). Rendered last. */
  crisisLines?: PlanResponse["crisisLines"];
  /** Backend flags, used as an additional gate when present. */
  showTakeItDown?: boolean;
  showStopncii?: boolean;
}

function isTakeItDown(r: ResourceLink): boolean {
  return /take\s*it\s*down/i.test(r.name);
}
function isStopNcii(r: ResourceLink): boolean {
  return /stop\s*ncii/i.test(r.name);
}
function isCrisisLine(r: ResourceLink): boolean {
  return /988| crisis text/i.test(r.name);
}

const PLATFORM_ORDER = [
  "Instagram",
  "Snapchat",
  "Discord",
  "TikTok",
  "WhatsApp",
  "Telegram",
  "Twitter",
] as const;

export function ResourceLinks({
  scenario,
  isMinor,
  planResources,
  crisisLines = [],
  showTakeItDown,
  showStopncii,
}: ResourceLinksProps) {
  const [showPlatforms, setShowPlatforms] = useState(false);
  const isImageScenario = scenario === "sextortion" || scenario === "deepfake";

  const visible = planResources.filter((r) => {
    if (isTakeItDown(r)) {
      if (isMinor === false) return false;
      if (showTakeItDown === false && isMinor !== null) return false;
      return true;
    }
    if (isStopNcii(r)) {
      if (isMinor === true) return false;
      if (showStopncii === false && isMinor !== null) return false;
      return true;
    }
    return true;
  });

  // Primary removal tool first (§6.6).
  let primary: ResourceLink | undefined;
  if (isMinor === true) primary = visible.find(isTakeItDown);
  else if (isMinor === false) primary = visible.find(isStopNcii);

  const ordered = primary
    ? [primary, ...visible.filter((r) => r !== primary)]
    : visible;

  const note =
    isMinor === true
      ? "Take It Down is specifically designed for people under 18 — no account required."
      : isMinor === false
        ? "StopNCII works for adults 18+ — no images leave your device."
        : isImageScenario
          ? "Select the option that matches your situation."
          : null;

  const platformLinks = PLATFORM_ORDER.flatMap((platform) =>
    resourceLinks
      .filter(
        (r) =>
          r.category === "platform" &&
          (r.platforms?.includes(platform) ?? false) &&
          (r.applicable_scenarios.includes("all") ||
            r.applicable_scenarios.includes(scenario)),
      )
      .map((r) => ({ platform, name: r.name, url: r.url })),
  );

  return (
    <section aria-label="Support and reporting resources" className="mt-8">
      <h3 className="text-sm font-semibold text-shield-foreground uppercase tracking-wide mb-4">
        Support &amp; Reporting Resources
      </h3>

      {note !== null && (
        <p className="text-xs text-shield-muted mb-4">{note}</p>
      )}

      <div className="flex flex-col gap-3">
        {ordered.map((resource) => {
          const isPrimary = primary !== undefined && resource === primary;
          const crisis = isCrisisLine(resource);
          return (
            <Card key={resource.url} as="article" padding="md" glow="none" className="hover:border-shield-cyberCyan/40">
              <div className="flex items-start justify-between gap-4">
                <span className="text-sm font-semibold text-shield-foreground">
                  {resource.name}
                </span>
                {isPrimary && (
                  <Badge variant="danger" label="Primary — Use This First" size="sm" />
                )}
                {!isPrimary && crisis && (
                  <Badge variant="safe" size="sm" label="24/7" />
                )}
              </div>
              <p className="text-xs text-shield-muted leading-relaxed mt-1 mb-3">
                {resource.description}
              </p>
              {/* Always use externalLinkProps() for external links — see SECURITY.md */}
              <a
                href={resource.url}
                {...externalLinkProps}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-shield-cyberCyan hover:underline"
              >
                <ExternalLink size={14} aria-hidden="true" />
                Visit {resource.name} →
              </a>
              {crisis && /988/.test(resource.name) && (
                <p className="mt-2">
                  <a
                    href="tel:988"
                    className="inline-flex items-center gap-1.5 text-xs text-shield-muted hover:text-shield-foreground"
                  >
                    <Phone size={12} aria-hidden="true" />
                    Or call 988 directly
                  </a>
                </p>
              )}
              {crisis && /crisis text/i.test(resource.name) && (
                <p className="text-xs text-shield-muted mt-2">
                  Or text HOME to 741741
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Backend crisis lines — always last, above platform links */}
      {crisisLines.length > 0 && (
        <div className="flex flex-col gap-3 mt-3">
          {crisisLines.map((line) => {
            const href = line.url.startsWith("http") ? line.url : `https://${line.url}`;
            const is988 = /988/.test(line.name);
            return (
              <Card key={line.name} as="article" padding="md" glow="none" className="hover:border-shield-supportTeal/40">
                <div className="flex items-start justify-between gap-4">
                  <span className="text-sm font-semibold text-shield-foreground">{line.name}</span>
                  <Badge variant="safe" size="sm" label="24/7" />
                </div>
                <p className="text-xs text-shield-muted leading-relaxed mt-1 mb-3">{line.contact}</p>
                <a href={href} {...externalLinkProps} className="inline-flex items-center gap-1.5 text-sm font-medium text-shield-cyberCyan hover:underline">
                  <ExternalLink size={14} aria-hidden="true" />
                  Visit {line.name} →
                </a>
                {is988 && (
                  <p className="mt-2">
                    <a href="tel:988" className="inline-flex items-center gap-1.5 text-xs text-shield-muted hover:text-shield-foreground">
                      <Phone size={12} aria-hidden="true" />
                      Or call 988 directly
                    </a>
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {platformLinks.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => setShowPlatforms((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium text-shield-foreground hover:text-shield-cyberCyan transition-colors no-print"
            aria-expanded={showPlatforms}
          >
            Platform Reporting Links
            <ChevronDown
              size={16}
              aria-hidden="true"
              style={{
                transform: `rotate(${showPlatforms ? 180 : 0}deg)`,
                transition: "transform 200ms",
              }}
            />
          </button>
          <AnimatePresence initial={false}>
            {showPlatforms && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                  {platformLinks.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      {...externalLinkProps}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl border border-shield-border hover:border-shield-shieldPurple/40 text-xs text-shield-muted hover:text-shield-foreground transition-colors"
                    >
                      {link.platform}
                      <ExternalLink size={10} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}


export type { PlanResponse };
export default ResourceLinks;
