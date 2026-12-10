import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes safely (clsx + tailwind-merge). Single call site. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Format a 0–100 score as a whole-percent string, clamped to range. */
export function formatConfidence(score: number): string {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  return `${clamped}%`;
}
