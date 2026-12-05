import { brand, site, visit } from "@/content/site";
import {
  getSiteMailAddresses,
  isContactEmailConfigured,
  sendSiteMail,
} from "@/lib/contact/sendContactEmail";

export type PaidIntentForEmail = {
  fullName: string;
  email: string;
  kind: string;
  amountGbp: number | null;
  donationAmountGbp: number | null;
  membershipYear: number | null;
};

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function kindLabel(kind: string) {
  if (kind === "donation") return "Donation";
  if (kind === "membership_donation") return "Membership + donation";
  return "Yearly membership";
}

function amountLine(row: PaidIntentForEmail) {
  if (row.amountGbp == null) return "—";
  if (
    row.kind === "membership_donation" &&
    row.donationAmountGbp != null &&
    row.donationAmountGbp > 0
  ) {
    const membership = Math.round((row.amountGbp - row.donationAmountGbp) * 100) / 100;
    return `£${membership.toFixed(2)} membership + £${row.donationAmountGbp.toFixed(2)} donation = £${row.amountGbp.toFixed(2)}`;
  }
  return `£${row.amountGbp.toFixed(2)}`;
}

export async function sendMembershipPaymentConfirmationEmail(
  row: PaidIntentForEmail,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isContactEmailConfigured()) {
    return { ok: false, error: "Email is not configured on the server." };
  }
  const email = row.email.trim();
  if (!email) return { ok: false, error: "No email on this payment." };

  const { fromEmail, replyTo } = getSiteMailAddresses();
  const first = row.fullName.trim().split(/\s+/)[0] || "friend";
  const what = kindLabel(row.kind);
  const amount = amountLine(row);
  const year =
    row.membershipYear != null ? String(row.membershipYear) : "this year";
  const address = visit.addressLines.join(", ");

  const subject = `${brand.appName}: payment received — thank you`;
  const text = [
    `Dear ${first},`,
    "",
    `Thank you. We have received your ${what.toLowerCase()} payment for ${site.nameFull}.`,
    "",
    `Amount: ${amount}`,
    `Membership year: ${year}`,
    "",
    `If you have questions, email ${replyTo} (please do not reply to this automated sender).`,
    "",
    `${brand.appName} · ${address} · ${visit.phoneDisplay}`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en"><body style="margin:0;padding:24px;background:#e8e0d4;font-family:Georgia,serif;color:#5c4a3d;">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #b8860b;border-radius:12px;">
    <tr><td style="background:#3a241b;padding:20px 24px;color:#faf6ef;">
      <p style="margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;">${escapeHtml(brand.appName)}</p>
      <h1 style="margin:8px 0 0;font-size:22px;">Payment received</h1>
    </td></tr>
    <tr><td style="padding:24px;font-size:16px;line-height:1.55;">
      <p style="margin:0 0 16px;">Dear <strong>${escapeHtml(first)}</strong>,</p>
      <p style="margin:0 0 16px;">Thank you. We have received your <strong>${escapeHtml(what.toLowerCase())}</strong> payment for <strong>${escapeHtml(site.nameFull)}</strong>.</p>
      <p style="margin:0 0 8px;"><strong>Amount:</strong> ${escapeHtml(amount)}</p>
      <p style="margin:0 0 16px;"><strong>Membership year:</strong> ${escapeHtml(year)}</p>
      <p style="margin:0;padding:12px 14px;background:#faf6ef;border-radius:8px;font-size:14px;">
        Questions? Email <strong>${escapeHtml(replyTo)}</strong>${/noreply|no-reply/i.test(fromEmail) ? " — please do not reply to this automated sender." : "."}
      </p>
    </td></tr>
  </table>
</body></html>`;

  return sendSiteMail({
    to: email,
    subject,
    text,
    html,
    replyTo,
    mailerHeader: "CHCS Temple Membership",
  });
}
