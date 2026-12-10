import { useCallback, useEffect, useRef, useState } from "react";
import { ClipboardPaste, Link2, Shield } from "lucide-react";
import type { ShieldError } from "@shield/types/shield";
import { Button } from "@shield/components/shared/Button";
import { countAnonymizedTokens, tokenLabel } from "../shared/format";
import { stripPii } from "../shared/pii";
import { sendRuntimeMessage } from "../shared/runtime";

export interface PopupScanInputProps {
  onSubmit: (text: string) => void;
  onSwitchToCrisis: () => void;
  isAnalyzing: boolean;
  initialText?: string;
  error?: ShieldError | null;
}

const MAX_CHARS = 2000;
const MIN_CHARS = 20;
const MAX_TEXTAREA_HEIGHT = 160;

export function PopupScanInput({
  onSubmit,
  onSwitchToCrisis,
  isAnalyzing,
  initialText,
  error,
}: PopupScanInputProps) {
  const [text, setText] = useState(initialText ?? "");
  const [urlNotice, setUrlNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // §7.2: auto-resize up to 160px, then scroll.
  useEffect(() => {
    const el = textareaRef.current;
    if (el === null) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [text]);

  useEffect(() => {
    if (urlNotice === null) return;
    const id = setTimeout(() => setUrlNotice(null), 2000);
    return () => clearTimeout(id);
  }, [urlNotice]);

  const stripped = stripPii(text);
  const anonymizedCount = countAnonymizedTokens(stripped);
  const canSubmit = text.trim().length >= MIN_CHARS && !isAnalyzing;

  const submit = useCallback(() => {
    if (!canSubmit) return;
    // Send the stripped text — nothing identifiable leaves the browser.
    onSubmit(stripped.trim());
  }, [canSubmit, onSubmit, stripped]);

  const handlePaste = useCallback(async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip.length > 0) setText(clip.slice(0, MAX_CHARS));
    } catch {
      setUrlNotice("Clipboard access was blocked.");
    }
  }, []);

  const handleGrabUrl = useCallback(async () => {
    const reply = await sendRuntimeMessage<{ url: string }>({ type: "GET_TAB_URL" });
    if (reply === undefined || reply.url.length === 0) {
      setUrlNotice("Could not read the current page URL.");
      return;
    }
    setText(reply.url.slice(0, MAX_CHARS));
  }, []);

  return (
    <div className="flex flex-col">
      {/* Tab switcher */}
      <div className="flex border-b border-shield-border">
        <button
          type="button"
          className="h-9 flex-1 border-b-2 border-shield-shieldPurple text-popup-base font-medium text-shield-foreground"
          aria-current="page"
        >
          Scan
        </button>
        <button
          type="button"
          onClick={onSwitchToCrisis}
          className="h-9 flex-1 text-popup-base text-shield-muted transition-colors hover:text-shield-foreground"
        >
          Crisis Help
        </button>
      </div>

      <div className="flex flex-col gap-2 px-4 py-3">
        {error !== null && error !== undefined ? (
          <div
            role="alert"
            className="rounded-lg border border-shield-dangerRed/40 bg-shield-dangerRed/10 px-2.5 py-2 text-popup-xs text-shield-dangerRed"
          >
            {error.message}
          </div>
        ) : null}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => void handlePaste()}
            className="flex items-center gap-1 text-popup-xs text-shield-muted transition-colors hover:text-shield-foreground"
          >
            <ClipboardPaste size={10} />
            Paste from clipboard
          </button>
          <button
            type="button"
            onClick={() => void handleGrabUrl()}
            className="flex items-center gap-1 text-popup-xs text-shield-muted transition-colors hover:text-shield-foreground"
          >
            <Link2 size={10} />
            Grab page URL
          </button>
        </div>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, MAX_CHARS))}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              submit();
            }
          }}
          maxLength={MAX_CHARS}
          rows={5}
          spellCheck={false}
          placeholder="Paste any suspicious message, link, or QR code text here..."
          aria-label="Message to analyze"
          className="w-full resize-none rounded-xl border border-shield-border bg-shield-surface/60 px-3 py-2 font-mono text-popup-base text-shield-foreground placeholder:text-shield-muted focus:border-shield-shieldPurple focus:outline-none"
        />

        <div className="flex items-center justify-between">
          <span className="text-popup-xs text-shield-muted">
            {text.length} / {MAX_CHARS}
          </span>
          {anonymizedCount > 0 ? (
            <span className="text-popup-xs text-shield-cyberCyan">
              🔒 Privacy: {tokenLabel(anonymizedCount)} anonymized
            </span>
          ) : null}
        </div>

        {urlNotice !== null ? (
          <p className="text-popup-xs text-shield-warningAmber" role="status">
            {urlNotice}
          </p>
        ) : null}

        <Button
          variant="primary"
          size="lg"
          className="w-full py-2.5 text-popup-lg"
          leftIcon={<Shield size={16} />}
          isLoading={isAnalyzing}
          disabled={!canSubmit}
          onClick={submit}
        >
          Analyze
        </Button>

        <p className="text-center text-popup-xs text-shield-muted">
          Your text is analyzed on-device first, then by SHIELD&apos;s API. Nothing is stored.
        </p>
      </div>
    </div>
  );
}
