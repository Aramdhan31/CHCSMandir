"use client";

import { useState } from "react";

/**
 * Iframes (Google Calendar, Facebook, maps) capture the mouse wheel on Windows/Chrome
 * and stop the page scrolling. Keep the embed inert until the visitor clicks/taps it.
 */
export function ScrollSafeIframe({
  title,
  src,
  className,
  unlockLabel = "Click or tap to use this area",
  allow,
  width,
  height,
}: {
  title: string;
  src: string;
  className?: string;
  unlockLabel?: string;
  allow?: string;
  width?: number;
  height?: number;
}) {
  const [unlocked, setUnlocked] = useState(false);

  return (
    <div className="relative">
      <iframe
        title={title}
        src={src}
        className={className}
        width={width}
        height={height}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allow={allow}
        style={{ pointerEvents: unlocked ? "auto" : "none" }}
      />
      {!unlocked ? (
        <button
          type="button"
          className="absolute inset-0 z-[1] cursor-pointer bg-transparent"
          onClick={() => setUnlocked(true)}
          aria-label={unlockLabel}
        />
      ) : null}
    </div>
  );
}
