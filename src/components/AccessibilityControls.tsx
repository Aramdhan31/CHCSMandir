"use client";

import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { charityLegal } from "@/content/site";

const STORAGE_KEY = "chcs-a11y";

type A11yPrefs = {
  largeText: boolean;
  highContrast: boolean;
  underlineLinks: boolean;
  reduceMotion: boolean;
};

const DEFAULTS: A11yPrefs = {
  largeText: false,
  highContrast: false,
  underlineLinks: false,
  reduceMotion: false,
};

type A11yContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  panelId: string;
  prefs: A11yPrefs;
  update: (partial: Partial<A11yPrefs>) => void;
  reset: () => void;
};

const A11yContext = createContext<A11yContextValue | null>(null);

function readPrefs(): A11yPrefs {
  if (typeof window === "undefined") return DEFAULTS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return DEFAULTS;
  }
}

function applyPrefs(prefs: A11yPrefs) {
  const root = document.documentElement;
  root.classList.toggle("a11y-large-text", prefs.largeText);
  root.classList.toggle("a11y-high-contrast", prefs.highContrast);
  root.classList.toggle("a11y-underline-links", prefs.underlineLinks);
  root.classList.toggle("a11y-reduce-motion", prefs.reduceMotion);
}

function useA11y() {
  const ctx = useContext(A11yContext);
  if (!ctx) {
    throw new Error("Accessibility controls must be used within AccessibilityProvider");
  }
  return ctx;
}

/** Universal access icon — the figure-in-a-circle most sites use for accessibility. */
function AccessibilityIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      focusable="false"
    >
      <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 3.25A1.75 1.75 0 1 1 10.25 7 1.75 1.75 0 0 1 12 5.25zM8.1 9.35a.9.9 0 0 1 .9-.85h6a.9.9 0 0 1 0 1.8h-1.55v2.05l1.55 5.05a.9.9 0 1 1-1.72.54L12 14.7l-1.28 3.24a.9.9 0 1 1-1.72-.54l1.55-5.05V10.3H9a.9.9 0 0 1-.9-.95z" />
    </svg>
  );
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULTS);

  useEffect(() => {
    const initial = readPrefs();
    setPrefs(initial);
    applyPrefs(initial);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const update = useCallback((partial: Partial<A11yPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      applyPrefs(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore quota / private mode */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setPrefs(DEFAULTS);
    applyPrefs(DEFAULTS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleOpen = useCallback(() => {
    setOpen((v) => !v);
  }, []);

  const value = useMemo(
    () => ({ open, setOpen, toggleOpen, panelId, prefs, update, reset }),
    [open, toggleOpen, panelId, prefs, update, reset],
  );

  return <A11yContext.Provider value={value}>{children}</A11yContext.Provider>;
}

/** Compact header control — next to the burger on mobile / tablet. */
export function AccessibilityHeaderButton() {
  const { open, toggleOpen, panelId } = useA11y();

  return (
    <button
      type="button"
      className="ml-auto flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-md border border-parchment/35 bg-parchment/10 text-parchment transition hover:bg-parchment/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 lg:hidden"
      aria-expanded={open}
      aria-controls={panelId}
      aria-label={open ? "Close accessibility options" : "Accessibility options"}
      onClick={toggleOpen}
    >
      <AccessibilityIcon className="h-6 w-6" />
    </button>
  );
}

/** Panel + desktop floating button. */
export function AccessibilityControls() {
  const { open, setOpen, toggleOpen, panelId, prefs, update, reset } = useA11y();

  const toggleClass =
    "flex w-full items-center justify-between gap-3 rounded-lg border border-gold/25 bg-white/90 px-3 py-2.5 text-left text-sm text-deep transition hover:border-gold/45";

  return (
    <>
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-label="Accessibility options"
          className="fixed z-[70] w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-gold/30 bg-parchment p-4 shadow-xl ring-1 ring-gold/15 max-lg:right-[max(0.75rem,env(safe-area-inset-right))] max-lg:top-[calc(var(--site-header-height,3.5rem)+0.5rem)] lg:bottom-[max(4.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] lg:left-[max(0.75rem,env(safe-area-inset-left))] lg:right-auto lg:top-auto"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-base font-semibold text-deep">Accessibility</p>
              <p className="mt-1 text-xs leading-relaxed text-earth">
                Adjust how this site looks on your device. Choices are saved on this browser.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md px-2 py-1 text-sm font-semibold text-gold-dim hover:text-deep"
              aria-label="Close accessibility options"
            >
              Close
            </button>
          </div>

          <ul className="mt-4 space-y-2">
            <li>
              <button
                type="button"
                className={toggleClass}
                aria-pressed={prefs.largeText}
                onClick={() => update({ largeText: !prefs.largeText })}
              >
                <span>Larger text</span>
                <span className="text-xs font-semibold text-gold-dim">
                  {prefs.largeText ? "On" : "Off"}
                </span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={toggleClass}
                aria-pressed={prefs.highContrast}
                onClick={() => update({ highContrast: !prefs.highContrast })}
              >
                <span>Higher contrast</span>
                <span className="text-xs font-semibold text-gold-dim">
                  {prefs.highContrast ? "On" : "Off"}
                </span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={toggleClass}
                aria-pressed={prefs.underlineLinks}
                onClick={() => update({ underlineLinks: !prefs.underlineLinks })}
              >
                <span>Underline links</span>
                <span className="text-xs font-semibold text-gold-dim">
                  {prefs.underlineLinks ? "On" : "Off"}
                </span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className={toggleClass}
                aria-pressed={prefs.reduceMotion}
                onClick={() => update({ reduceMotion: !prefs.reduceMotion })}
              >
                <span>Reduce motion</span>
                <span className="text-xs font-semibold text-gold-dim">
                  {prefs.reduceMotion ? "On" : "Off"}
                </span>
              </button>
            </li>
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <button
              type="button"
              onClick={reset}
              className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
            >
              Reset
            </button>
            <Link
              href={charityLegal.accessibilityPath}
              className="font-semibold text-gold-dim underline-offset-4 hover:text-deep hover:underline"
              onClick={() => setOpen(false)}
            >
              Accessibility statement
            </Link>
          </div>
        </div>
      ) : null}

      <div className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-[60] hidden lg:block">
        <button
          type="button"
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-gold/40 bg-deep px-4 py-2.5 text-sm font-semibold text-parchment shadow-lg ring-1 ring-parchment/15 transition hover:bg-deep/90 hover:ring-gold/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggleOpen}
        >
          <AccessibilityIcon className="h-5 w-5" />
          Accessibility
        </button>
      </div>
    </>
  );
}
