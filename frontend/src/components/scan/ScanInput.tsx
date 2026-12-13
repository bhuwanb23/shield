import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Shield, X } from "lucide-react";
import { useWasmEngine } from "../../hooks/useWasmEngine";
import { cn } from "../../lib/utils";
import { Button } from "../shared/Button";
import { Card } from "../shared/Card";
import { Tooltip } from "../shared/Tooltip";

/**
 * Scan text input (Phase 5 §5.2). Local state only — the raw text never
 * enters the Zustand store. PII stripping runs on-device via the WASM
 * engine; only the anonymized text is submitted to the API.
 */

const MAX_CHARS = 2000;
const MIN_CHARS = 20;

const PLACEHOLDERS = [
  "Paste any suspicious message here — e.g. \"You've won a $500 Amazon gift card! Click to claim...\"",
  "e.g. \"Hiring remote workers! $45/hr, no experience needed. Send $50 deposit to start...\"",
  "e.g. \"This is IRS Agent Miller. You owe $2,400. Pay via iTunes card to avoid arrest.\"",
  "e.g. \"Scan this QR code to verify your campus parking permit or face a $150 fine.\"",
  "e.g. \"I know I just met you but I feel like we were meant to be. Can you invest with me?\"",
  "e.g. \"Paste the text of any email, DM, SMS, or QR decode result.\"",
];

export interface ScanInputProps {
  onSubmit: (text: string) => void;
  isAnalyzing: boolean;
  onClear: () => void;
  /** Optional external fill (sample chips). New nonce = new text. */
  externalText?: { text: string; nonce: number } | null;
}

export function ScanInput({ onSubmit, isAnalyzing, onClear, externalText }: ScanInputProps) {
  const { stripPii, isReady } = useWasmEngine();
  const [rawText, setRawText] = useState("");
  const [strippedPreview, setStrippedPreview] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderOpacity, setPlaceholderOpacity] = useState(1);
  const [pasteNotice, setPasteNotice] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const pasteTimerRef = useRef<number | null>(null);

  const charCount = rawText.length;
  const tooShort = rawText.trim().length < MIN_CHARS;

  // Placeholder cycling (4s): fade opacity to 0 over 300ms, swap text, fade back to 1.
  useEffect(() => {
    let fadeTimer: number | null = null;
    const id = window.setInterval(() => {
      setPlaceholderOpacity(0);
      fadeTimer = window.setTimeout(() => {
        setPlaceholderIndex((i) => (i + 1) % PLACEHOLDERS.length);
        setPlaceholderOpacity(1);
      }, 300);
    }, 4000);
    return () => {
      window.clearInterval(id);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, []);

  // Auto-resize the textarea to fit content (max height via CSS).
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [rawText]);

  useEffect(
    () => () => {
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
      if (pasteTimerRef.current !== null) window.clearTimeout(pasteTimerRef.current);
    },
    [],
  );

  const previewStrip = (text: string) => {
    if (!isReady) return;
    void stripPii(text).then((stripped) => {
      if (stripped !== null) setStrippedPreview(stripped);
    });
  };

  const applyText = (text: string) => {
    const clamped = text.slice(0, MAX_CHARS);
    setRawText(clamped);
    setStrippedPreview(null);
    previewStrip(clamped);
  };

  // Sample-chip fill from the scan page (once per nonce).
  useEffect(() => {
    if (externalText !== null && externalText !== undefined) {
      applyText(externalText.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalText?.nonce]);

  const handleChange = (value: string) => {
    if (value.length > MAX_CHARS) return; // last char past limit silently dropped
    setRawText(value);
    setStrippedPreview(null);
    previewStrip(value);
  };

  const submit = () => {
    if (tooShort || isAnalyzing) return;
    onSubmit(strippedPreview ?? rawText.trim());
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  };

  const handlePasteButton = async () => {
    try {
      const clip = navigator.clipboard;
      if (clip === undefined || typeof clip.readText !== "function") {
        throw new Error("clipboard unavailable");
      }
      const text = await clip.readText();
      applyText(text);
    } catch {
      setPasteNotice(true);
      if (pasteTimerRef.current !== null) window.clearTimeout(pasteTimerRef.current);
      pasteTimerRef.current = window.setTimeout(() => setPasteNotice(false), 3000);
    }
  };

  const handleClearClick = () => {
    setShowClearConfirm(true);
    if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => setShowClearConfirm(false), 5000);
  };

  const confirmClear = () => {
    if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    setRawText("");
    setStrippedPreview(null);
    setShowClearConfirm(false);
    onClear();
  };

  // PII preview: words present in raw but gone in stripped + placeholders found.
  const removedAll =
    strippedPreview !== null && strippedPreview !== rawText
      ? rawText
          .split(/\s+/)
          .filter((w) => w.length > 1 && !strippedPreview.includes(w))
      : [];
  const removedWords = removedAll.slice(0, 4);
  const extraRemoved = removedAll.length - removedWords.length;
  const placeholders =
    strippedPreview !== null
      ? [...new Set(strippedPreview.match(/\[[A-Z_]+]/g) ?? [])].slice(0, 4)
      : [];
  const showPreview =
    strippedPreview !== null &&
    strippedPreview !== rawText &&
    (removedWords.length > 0 || placeholders.length > 0);

  return (
    <div className="flex flex-col gap-3">
      <textarea
        ref={textareaRef}
        rows={1}
        value={rawText}
        disabled={isAnalyzing}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={PLACEHOLDERS[placeholderIndex] ?? PLACEHOLDERS[0]}
        style={{ opacity: rawText === "" ? placeholderOpacity : 1 }}
        aria-label="Suspicious message text"
        className="w-full max-h-64 overflow-y-auto bg-panel-3/50 border border-hair rounded-2xl px-4 py-3 text-ink placeholder-shield-muted resize-none transition-all duration-300 focus:outline-none focus:border-shield focus:ring-2 focus:ring-signal/30 font-mono text-sm leading-relaxed disabled:opacity-60"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<ClipboardPaste size={14} />}
            onClick={() => void handlePasteButton()}
            disabled={isAnalyzing}
          >
            Paste
          </Button>
          {pasteNotice && (
            <span className="text-xs text-legend">
              Paste manually with Ctrl+V / ⌘+V
            </span>
          )}
        </div>
        <span
          className={cn(
            "text-xs transition-colors",
            charCount === MAX_CHARS
              ? "text-danger"
              : charCount > 1800
                ? "text-amber"
                : "text-legend",
          )}
        >
          {charCount} / {MAX_CHARS}
        </span>
      </div>

      {showPreview && (
        <Card padding="sm" glow="none">
          <p className="text-xs text-legend uppercase tracking-wide">
            Privacy Preview
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {removedWords.map((word, i) => (
              <span key={`${word}-${i}`} className="inline-flex items-center gap-1">
                <span className="line-through text-legend font-mono text-xs">
                  {word}
                </span>
                <span className="text-signal font-mono text-xs">
                  {placeholders[i] ?? "[REDACTED]"}
                </span>
              </span>
            ))}
          </div>
          {extraRemoved > 0 && (
            <span className="text-xs text-legend">
              and {extraRemoved} more tokens anonymized
            </span>
          )}
          <p className="mt-2 text-xs text-legend">
            This anonymized version is what SHIELD analyzes — your original is
            never sent.
          </p>
        </Card>
      )}

      {showClearConfirm ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-ink">Clear everything?</span>
          <Button variant="danger" size="sm" onClick={confirmClear}>
            Yes, clear
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowClearConfirm(false)}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <div>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<X size={14} />}
            onClick={handleClearClick}
            disabled={isAnalyzing || rawText.length === 0}
          >
            Clear
          </Button>
        </div>
      )}

      {tooShort && !isAnalyzing ? (
        <Tooltip content="Enter at least 20 characters to analyze" side="top">
          <span className="block w-full">
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              leftIcon={<Shield size={18} />}
              disabled
            >
              Analyze
            </Button>
          </span>
        </Tooltip>
      ) : (
        <Button
          variant="primary"
          size="lg"
          className={cn("w-full", isAnalyzing && "animate-pulse-glow")}
          leftIcon={<Shield size={18} />}
          isLoading={isAnalyzing}
          disabled={tooShort}
          onClick={submit}
        >
          Analyze
        </Button>
      )}

      <p className="hidden sm:block text-xs text-center text-legend mt-1">
        Ctrl+Enter to analyze
      </p>

      {isReady && <span className="sr-only">On-device ML ready</span>}
    </div>
  );
}

export default ScanInput;
