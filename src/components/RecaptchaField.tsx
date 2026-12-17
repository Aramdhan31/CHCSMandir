"use client";

type Grecaptcha = {
  ready: (callback: () => void) => void;
  execute: (siteKey: string, options: { action: string }) => Promise<string>;
};

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadRecaptcha(siteKey: string): Promise<void> {
  if (window.grecaptcha?.execute) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("recaptcha"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function recaptchaSiteKey(): string {
  return process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() ?? "";
}

/** Ask Google for a one-time token for this form. The key is score-based, so there is no checkbox. */
export async function getRecaptchaToken(action: "contact" | "membership"): Promise<string> {
  const siteKey = recaptchaSiteKey();
  if (!siteKey) throw new Error("recaptcha-missing");
  await loadRecaptcha(siteKey);
  const api = window.grecaptcha;
  if (!api) throw new Error("recaptcha");
  await new Promise<void>((resolve) => api.ready(resolve));
  const token = await api.execute(siteKey, { action });
  if (!token) throw new Error("recaptcha");
  return token;
}

export function RecaptchaNotice() {
  if (!recaptchaSiteKey()) return null;
  return (
    <p className="text-[0.7rem] leading-snug text-earth/70">
      Protected by reCAPTCHA.{" "}
      <a
        href="https://policies.google.com/privacy"
        className="font-semibold text-gold-dim underline underline-offset-2 hover:text-deep"
        target="_blank"
        rel="noopener noreferrer"
      >
        Privacy
      </a>
      {" and "}
      <a
        href="https://policies.google.com/terms"
        className="font-semibold text-gold-dim underline underline-offset-2 hover:text-deep"
        target="_blank"
        rel="noopener noreferrer"
      >
        Terms
      </a>
      .
    </p>
  );
}
