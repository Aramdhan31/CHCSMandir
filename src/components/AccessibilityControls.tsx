"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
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

/** Floating accessibility button + panel (WCAG-oriented display preferences). */
export function AccessibilityControls() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULTS);

  useEffect(() => {
    const initial = readPrefs();
    setPrefs(initial);
    applyPrefs(initial);
  }, []);

  function update(partial: Partial<A11yPrefs>) {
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
  }

  function reset() {
    setPrefs(DEFAULTS);
    applyPrefs(DEFAULTS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  const toggleClass =
    "flex w-full items-center justify-between gap-3 rounded-lg border border-gold/25 bg-white/90 px-3 py-2.5 text-left text-sm text-deep transition hover:border-gold/45";

  return (
    <div className="pointer-events-none fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] z-[60] flex flex-col items-start gap-2">
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-label="Accessibility options"
          className="pointer-events-auto w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl border border-gold/30 bg-parchment p-4 shadow-xl ring-1 ring-gold/15"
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

      <button
        type="button"
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-gold/40 bg-deep px-4 py-2.5 text-sm font-semibold text-parchment shadow-lg ring-1 ring-parchment/15 transition hover:bg-deep/90 hover:ring-gold/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden className="text-base leading-none">
          A
        </span>
        Accessibility
      </button>
    </div>
  );
}
