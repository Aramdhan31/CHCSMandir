export type RecaptchaSiteverify = {
  success?: boolean;
  hostname?: string;
  score?: number;
  action?: string;
};

const BUILTIN_HOSTS = ["www.chcstemple.org.uk", "chcstemple.org.uk", "localhost", "127.0.0.1"];

/** Google’s suggested bar for a score-based check. */
export const RECAPTCHA_MIN_SCORE = 0.5;

/** True when Google accepted the token for this site, action, and score. */
export function recaptchaVerdict(
  result: RecaptchaSiteverify,
  allowedHosts: readonly string[],
  expectedAction?: string,
): boolean {
  if (result.success !== true) return false;
  const host = (result.hostname ?? "").trim().toLowerCase();
  if (!allowedHosts.some((allowed) => allowed.toLowerCase() === host)) return false;
  if (typeof result.score !== "number" || result.score < RECAPTCHA_MIN_SCORE) return false;
  if (expectedAction && result.action !== expectedAction) return false;
  return true;
}

export function recaptchaAllowedHosts(): string[] {
  const hosts = [...BUILTIN_HOSTS];
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (site) {
    try {
      hosts.push(new URL(site).hostname.toLowerCase());
    } catch {
      /* Ignore a site URL that is not a URL. */
    }
  }
  for (const part of (process.env.RECAPTCHA_ALLOWED_HOSTS ?? "").split(",")) {
    const host = part.trim().toLowerCase();
    if (host) hosts.push(host);
  }
  return [...new Set(hosts)];
}

export function recaptchaRemoteIp(req: { headers: { get(name: string): string | null } }): string | undefined {
  const first = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  if (!first || first.length > 80) return undefined;
  return first;
}

export function readRecaptchaToken(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const token = (body as { recaptchaToken?: unknown }).recaptchaToken;
  return typeof token === "string" ? token.trim() : "";
}

export async function verifyRecaptchaToken(
  token: string,
  expectedAction: string,
  remoteIp?: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const secret = process.env.RECAPTCHA_SECRET_KEY?.trim();
  if (!secret) return { ok: true };
  if (!token || token.length > 4000) {
    return { ok: false, message: "The security check could not be completed. Please try again." };
  }

  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  let result: RecaptchaSiteverify;
  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    result = (await res.json()) as RecaptchaSiteverify;
  } catch {
    return { ok: false, message: "The security check could not be completed. Please try again." };
  }

  if (!recaptchaVerdict(result, recaptchaAllowedHosts(), expectedAction)) {
    return { ok: false, message: "The security check failed. Please send the form again." };
  }
  return { ok: true };
}
