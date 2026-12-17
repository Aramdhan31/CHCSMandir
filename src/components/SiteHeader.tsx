"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  queueScrollToElement,
  scrollBehaviorPreference,
} from "@/lib/scrollToHashTarget";
import { AccessibilityHeaderButton } from "@/components/AccessibilityControls";
import { brand, leadershipPageMeta, site } from "@/content/site";

const nav = [
  { label: "Home", href: "/#home", emphasis: false },
  { label: "Contact us", href: "/#contact", emphasis: true },
  { label: "About us", href: "/about", emphasis: false },
  { label: "Events", href: "/#events", emphasis: false },
  { label: "Community", href: "/#community", emphasis: false },
  { label: "Membership", href: "/#membership", emphasis: false },
  { label: "Our people", href: "/#people", emphasis: false },
  { label: "EC & Pandits", href: leadershipPageMeta.path, emphasis: false },
  { label: "Facebook", href: "/#connect", emphasis: false },
  { label: "Visit", href: "/#visit", emphasis: false },
] as const;

function splitNameForNav(full: string): { line1: string; line2: string } | null {
  const i = full.lastIndexOf(" ");
  if (i <= 0) return null;
  return { line1: full.slice(0, i), line2: full.slice(i + 1) };
}

const linkClass =
  "inline-block rounded-md px-1.5 py-1 text-[0.8125rem] font-medium leading-none text-parchment transition-colors hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-2 focus-visible:ring-offset-deep lg:whitespace-nowrap lg:px-2 lg:text-sm";

const contactLinkClass =
  "inline-flex items-center justify-center rounded-full bg-gold px-3 py-1.5 text-[0.8125rem] font-semibold leading-none text-deep shadow-sm transition hover:bg-saffron focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 focus-visible:ring-offset-2 focus-visible:ring-offset-deep lg:whitespace-nowrap lg:px-3.5 lg:text-sm";

export function SiteHeader() {
  const pathname = usePathname();
  const navName = splitNameForNav(site.nameFull);
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const closeMenu = () => setOpen(false);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const syncHeight = () => {
      // Closed-menu bar only — mobile drawer should not inflate the hero viewport.
      const row = el.querySelector<HTMLElement>("[data-site-header-bar]");
      const padTop = Number.parseFloat(getComputedStyle(el).paddingTop) || 0;
      const barH = (row ?? el).getBoundingClientRect().height;
      const h = Math.ceil(barH + padTop);
      document.documentElement.style.setProperty("--site-header-height", `${h}px`);
    };

    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    window.addEventListener("resize", syncHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, [open]);

  const onHashNav = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    after?: () => void,
  ) => {
    if (!href.startsWith("/#") || pathname !== "/") return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const id = href.slice(2);
    if (!id) return;
    e.preventDefault();
    window.history.pushState(null, "", href);
    const target = document.getElementById(id);
    if (target) queueScrollToElement(target, scrollBehaviorPreference());
    after?.();
  };

  return (
    <header
      ref={headerRef}
      id="site-header"
      className="sticky top-0 z-50 border-b border-gold/25 bg-deep text-parchment shadow-[0_8px_30px_-12px_rgba(0,0,0,0.45)] pt-[env(safe-area-inset-top,0px)]"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-6">
        <div
          data-site-header-bar
          className="flex min-w-0 items-center gap-2 py-2.5 sm:gap-3 sm:py-3"
        >
          <Link
            href="/#home"
            className="flex min-w-0 shrink items-center gap-2 rounded-md outline-none ring-gold/50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-deep sm:gap-3"
            onClick={(e) => {
              if (pathname !== "/") return;
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              window.history.pushState(null, "", "/#home");
              const home = document.getElementById("home");
              if (home) queueScrollToElement(home, scrollBehaviorPreference());
            }}
          >
            <span className="flex shrink-0 items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brand.logoSrc}
                alt={brand.logoAlt}
                width={320}
                height={320}
                decoding="async"
                fetchPriority="high"
                className="navbar-logo block h-10 w-auto max-h-10 object-contain sm:h-12 sm:max-h-12 lg:h-14 lg:max-h-14"
              />
            </span>
            {/* Full society name on all sizes (two lines when possible). */}
            <span className="min-w-0 font-display leading-tight text-gold">
              {navName ? (
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[0.7rem] font-semibold sm:text-sm lg:text-base">
                    {navName.line1}
                  </span>
                  <span className="truncate text-center text-[0.7rem] font-semibold sm:text-sm lg:text-base">
                    {navName.line2}
                  </span>
                </span>
              ) : (
                <span className="block truncate text-sm font-semibold lg:text-base">
                  {site.nameFull}
                </span>
              )}
            </span>
          </Link>

          {/* Desktop only from lg — tablets use the hamburger (9 links wrap poorly at md). */}
          <nav
            id="primary-nav"
            className="hidden min-w-0 flex-1 lg:block"
            aria-label="Primary"
          >
            <ul className="flex flex-wrap items-center justify-end gap-x-1.5 gap-y-1 xl:gap-x-3">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={item.emphasis ? contactLinkClass : linkClass}
                    onClick={(e) => onHashNav(e, item.href)}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <AccessibilityHeaderButton />

          <button
            type="button"
            className="flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-1.5 rounded-md border border-parchment/35 bg-parchment/10 text-parchment lg:hidden"
            aria-expanded={open}
            aria-controls="primary-nav-mobile"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span
              className={`block h-0.5 w-5 rounded-full bg-current transition-transform ${
                open ? "translate-y-2 rotate-45" : ""
              }`}
            />
            <span
              className={`block h-0.5 w-5 rounded-full bg-current transition-opacity ${
                open ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`block h-0.5 w-5 rounded-full bg-current transition-transform ${
                open ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </button>
        </div>

        {open ? (
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 bg-deep/90 lg:hidden"
            onClick={closeMenu}
          />
        ) : null}
        <nav
          id="primary-nav-mobile"
          className={`relative z-50 max-h-[min(70dvh,28rem)] overflow-y-auto border-t border-gold/20 pb-3 pt-2 lg:hidden ${open ? "block" : "hidden"}`}
          aria-label="Primary mobile"
        >
          <ul className="flex flex-col gap-0.5">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={
                    item.emphasis
                      ? `${contactLinkClass} my-1 w-full px-3 py-3 text-base`
                      : `${linkClass} w-full px-2 py-3 text-base`
                  }
                  onClick={(e) => onHashNav(e, item.href, closeMenu)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
