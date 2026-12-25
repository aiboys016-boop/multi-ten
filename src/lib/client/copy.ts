"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/** Copies a text and says so for a moment; `copy` is false when the browser doesn't allow it */
export function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return false;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
    return true;
  }
  return { copied, copy };
}

const never = () => () => {};
/** The address this app is open at ("" while the server renders) */
export const useOrigin = () => useSyncExternalStore(never, () => window.location.origin, () => "");
