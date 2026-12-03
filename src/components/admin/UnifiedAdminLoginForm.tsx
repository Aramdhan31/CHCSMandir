"use client";

import { useActionState } from "react";
import { loginUnifiedAdmin } from "@/app/admin/login/actions";

function pinHelperLine(nextPath: string): string {
  if (nextPath.startsWith("/admin/events")) {
    return "Use the events PIN you were given (you will return to Events admin).";
  }
  if (nextPath.startsWith("/admin/memberships")) {
    return "Use the memberships PIN you were given (you will return to Memberships admin).";
  }
  return "Use the committee PIN you were given.";
}

export function UnifiedAdminLoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(loginUnifiedAdmin, null);

  return (
    <form action={formAction} className="mx-auto max-w-md space-y-4 sm:space-y-6">
      <input type="hidden" name="next" value={nextPath} />

      <label className="block">
        <span className="mb-1.5 block text-lg font-bold text-deep sm:text-xl">PIN</span>
        <span className="mb-2 block text-sm leading-relaxed text-earth sm:text-base">
          {pinHelperLine(nextPath)}
        </span>
        <input
          type="password"
          name="pin"
          autoComplete="current-password"
          inputMode="numeric"
          enterKeyHint="go"
          required
          disabled={pending}
          className="w-full min-h-12 rounded-lg border border-earth/25 bg-white px-3 py-2.5 text-xl tracking-widest text-ink outline-none ring-gold/50 focus:border-gold focus:ring-2 disabled:opacity-60 sm:min-h-14 sm:text-2xl"
        />
      </label>

      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-earth/15 bg-parchment-muted/40 px-3 py-3 sm:gap-4 sm:px-4 sm:py-4">
        <input
          type="checkbox"
          name="remember"
          value="on"
          className="mt-0.5 size-5 shrink-0 rounded border-earth/40 text-gold focus:ring-gold sm:size-6"
        />
        <span className="text-sm leading-snug text-earth sm:text-base">
          <span className="font-semibold text-deep">Remember this device</span> — stay signed in longer
          on this phone or laptop.
        </span>
      </label>

      {state?.error ? (
        <p
          className="rounded-lg border border-red-800/25 bg-red-50 px-3 py-2.5 text-sm text-red-950 sm:text-base"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-gold px-6 text-base font-bold text-deep transition hover:bg-saffron disabled:opacity-60 sm:min-h-14 sm:text-lg"
      >
        {pending ? "Please wait…" : "Continue"}
      </button>
    </form>
  );
}
