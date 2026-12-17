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

/**
 * Sends one payer email from the no-reply mailbox.
 * Reply-To is that same mailbox, so a reply is not delivered to the Temple inbox.
 * The caller must already have claimed `email_delivery_status`
 * and must only do that after SumUp has verified the payment.
 */
export async function sendMembershipPaymentConfirmationEmail(
  row: PaidIntentForEmail,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isContactEmailConfigured()) {
    return { ok: false, error: "Email is not configured on the server." };
  }
  const email = row.email.trim();
  if (!email) return { ok: false, error: "No email on this payment." };

  const { fromEmail } = getSiteMailAddresses();
  const first = row.fullName.trim().split(/\s+/)[0] || "friend";
  const what = kindLabel(row.kind);
  const amount = amountLine(row);
  const year =
    row.membershipYear != null ? String(row.membershipYear) : "this year";
  const yearLabel = row.kind === "donation" ? "Year" : "Membership year";
  const address = visit.addressLines.join(", ");

  const subject = `${brand.appName}: payment received — thank you`;
  const text = [
    `Dear ${first},`,
    "",
    `Thank you. We have received your ${what.toLowerCase()} payment for ${site.nameFull}.`,
    "",
    `Amount: ${amount}`,
    `${yearLabel}: ${year}`,
    "",
    "Please do not reply. This mailbox is not monitored.",
    "If this message is in Junk, mark it as Not spam.",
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
      <p style="margin:0 0 16px;"><strong>${escapeHtml(yearLabel)}:</strong> ${escapeHtml(year)}</p>
      <p style="margin:0 0 8px;padding:12px 14px;background:#faf6ef;border-radius:8px;font-size:14px;">
        Please do not reply. This mailbox is not monitored.
      </p>
      <p style="margin:0;font-size:14px;">If this message is in Junk, mark it as Not spam.</p>
    </td></tr>
  </table>
</body></html>`;

  return sendSiteMail({
    to: email,
    subject,
    text,
    html,
    replyTo: fromEmail,
    mailerHeader: "CHCS Temple Membership",
  });
}

/** Tell the Temple inbox that a membership or donation payment has been confirmed. */
export async function sendTemplePaymentNoticeEmail(
  row: PaidIntentForEmail & { phone?: string | null },
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isContactEmailConfigured()) {
    return { ok: false, error: "Email is not configured on the server." };
  }
  const { inbox, replyTo } = getSiteMailAddresses();
  const what = kindLabel(row.kind);
  const amount = amountLine(row);
  const payer = row.email.trim() || "No email address given";
  const phone = row.phone?.trim() || "No phone given";
  const subject = `${brand.appName}: ${what} payment received`;
  const text = [
    `A ${what.toLowerCase()} payment has been confirmed on SumUp.`,
    "",
    `Name: ${row.fullName}`,
    `Amount: ${amount}`,
    `Email: ${payer}`,
    `Phone: ${phone}`,
    "",
    "This was sent automatically after SumUp marked the payment as paid.",
  ].join("\n");
  const html = `<!DOCTYPE html>
<html lang="en"><body style="margin:0;padding:24px;background:#e8e0d4;font-family:Georgia,serif;color:#5c4a3d;">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #b8860b;border-radius:12px;">
    <tr><td style="background:#3a241b;padding:20px 24px;color:#faf6ef;">
      <p style="margin:0;font-size:13px;letter-spacing:.06em;text-transform:uppercase;">${escapeHtml(brand.appName)}</p>
      <h1 style="margin:8px 0 0;font-size:22px;">Payment received</h1>
    </td></tr>
    <tr><td style="padding:24px;font-size:16px;line-height:1.55;">
      <p style="margin:0 0 16px;">A <strong>${escapeHtml(what.toLowerCase())}</strong> payment has been confirmed on SumUp.</p>
      <p style="margin:0 0 8px;"><strong>Name:</strong> ${escapeHtml(row.fullName)}</p>
      <p style="margin:0 0 8px;"><strong>Amount:</strong> ${escapeHtml(amount)}</p>
      <p style="margin:0 0 8px;"><strong>Email:</strong> ${escapeHtml(payer)}</p>
      <p style="margin:0;"><strong>Phone:</strong> ${escapeHtml(phone)}</p>
    </td></tr>
  </table>
</body></html>`;
  return sendSiteMail({
    to: inbox,
    subject,
    text,
    html,
    replyTo: row.email.trim() || replyTo,
    mailerHeader: "CHCS Temple Membership",
  });
}
