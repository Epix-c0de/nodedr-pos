"use client";

import { useEffect } from "react";

// POS keyboard shortcuts (Phase 5).
// All shortcuts are disabled when focus is inside a text field or textarea,
// EXCEPT Escape (which always closes modals / clears search).
// Touch-only devices (pointer:coarse, no fine pointer) skip the listener
// entirely — no keyboard to press shortcuts on.

export interface PosShortcutHandlers {
  /** F1 / Ctrl+1 — focus the product search input */
  focusSearch: () => void;
  /** F2 / Ctrl+2 — focus the customer phone field */
  focusPhone: () => void;
  /** F3 — focus the cash amount field */
  focusCash: () => void;
  /** F8 — trigger Pay (if enabled) */
  pay: () => void;
  /** F5 — open held bills */
  openHeld: () => void;
  /** Escape — close modal / clear search */
  escape: () => void;
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

function hasFinePointer(): boolean {
  if (typeof window === "undefined") return true; // SSR: assume yes
  return window.matchMedia("(pointer: fine)").matches;
}

export function usePosShortcuts(handlers: PosShortcutHandlers) {
  useEffect(() => {
    if (!hasFinePointer()) return; // touch-only device — skip

    function onKeyDown(e: KeyboardEvent) {
      const inField = isEditable(e.target);

      // Escape always fires even inside a field.
      if (e.key === "Escape") {
        handlers.escape();
        return;
      }

      // All other shortcuts are blocked when typing.
      if (inField) return;

      switch (true) {
        case e.key === "F1" || (e.ctrlKey && e.key === "1"):
          e.preventDefault();
          handlers.focusSearch();
          break;
        case e.key === "F2" || (e.ctrlKey && e.key === "2"):
          e.preventDefault();
          handlers.focusPhone();
          break;
        case e.key === "F3":
          e.preventDefault();
          handlers.focusCash();
          break;
        case e.key === "F5":
          e.preventDefault();
          handlers.openHeld();
          break;
        case e.key === "F8":
          e.preventDefault();
          handlers.pay();
          break;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  // Re-register only when the handlers object identity changes — handlers
  // themselves use refs in the caller (useCallback) so this is stable.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handlers]);
}
