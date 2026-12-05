"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";

export function EventImageLightbox({
  src,
  alt,
  sizes,
  className,
  enable,
  allowImageContext,
  ariaLabelOpen,
  priority,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  /** If false, renders a normal non-clickable image. */
  enable?: boolean;
  /** When true, thumbnail and enlarged image allow normal right-click / save (see `ImagePrivacyGuard`). */
  allowImageContext?: boolean;
  /** `aria-label` for the zoom button; defaults to “Open event image”. */
  ariaLabelOpen?: string;
  /** Forward `priority` to the thumbnail `next/image` (e.g. LCP hero portrait). */
  priority?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const clickable = enable !== false;
  const contextProps = allowImageContext ? { "data-allow-image-context": true as const } : {};

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={clickable ? () => setOpen(true) : undefined}
        disabled={!clickable}
        className={`relative h-full w-full ${clickable ? "cursor-zoom-in" : ""}`}
        aria-label={clickable ? ariaLabelOpen ?? "Open event image" : undefined}
        {...contextProps}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={className}
          priority={priority}
          {...contextProps}
        />
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="relative w-full max-w-5xl">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute -top-1 right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/70 text-white shadow-lg backdrop-blur-sm transition hover:bg-black/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:-right-2 sm:-top-2"
              aria-label="Close enlarged image"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden>
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>

            <div className="flex items-center justify-between gap-4 pb-3 pr-12">
              <p id={titleId} className="truncate font-display text-sm font-semibold text-white/90">
                {alt}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black/30 shadow-2xl">
              <div className="relative h-[min(80vh,48rem)] w-full">
                <Image
                  src={src}
                  alt={alt}
                  fill
                  sizes="100vw"
                  className="object-contain object-center"
                  priority
                  {...contextProps}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

