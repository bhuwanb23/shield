/**
 * §9.1 — external link hardening.
 *
 * `noopener` stops a third-party page from touching `window.opener` (and so
 * from navigating this tab); `noreferrer` also withholds the `Referer`, so a
 * crisis-resource site never learns the user came from SHIELD.
 *
 * Always use `externalLinkProps` for external links — see SECURITY.md.
 * `react/jsx-no-target-blank` (allowReferrer: false) fails the lint on any
 * `<a target="_blank">` that does not carry both tokens.
 */
export const externalLinkProps = {
  target: "_blank",
  rel: "noopener noreferrer",
} as const;
