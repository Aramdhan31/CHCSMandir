import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";
import { confirmMembershipPayment } from "@/lib/memberships/confirmPaidIntent";
import { paymentKindLabel } from "@/lib/memberships/sumupPayment";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Payment",
  description: `Payment confirmation for ${site.nameFull}.`,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function money(amount: number) {
  return `£${amount.toFixed(2)}`;
}

export default async function MembershipPaidPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const receiptToken = token?.trim() ?? "";
  let result: Awaited<ReturnType<typeof confirmMembershipPayment>> = {
    state: "missing",
    retry: false,
    receipt: null,
  };
  if (receiptToken) {
    try {
      result = await confirmMembershipPayment({ receiptToken });
    } catch {
      result = { state: "pending", retry: true, receipt: null };
    }
  }

  const paid = result.state === "paid" && result.receipt;
  const title = paid
    ? "Thank you — payment received"
    : result.state === "failed" || result.state === "expired"
      ? "Payment not completed"
      : result.state === "review"
        ? "Payment needs a check"
        : receiptToken
          ? "We are checking your payment"
          : "Payment not found";

  return (
    <LegalPageShell title={title} eyebrow="Membership & donations">
      {paid ? (
        <>
          <p>SumUp has confirmed this payment. Thank you for supporting the Temple.</p>
          <p className="mt-3 text-sm text-earth">
            If you asked for an email and it is not in your inbox, check Junk.
          </p>
          <dl className="mt-4 space-y-2 text-base">
            <div>
              <dt className="font-semibold text-deep">Name</dt>
              <dd>{paid.fullName}</dd>
            </div>
            {paid.membershipAmountGbp > 0 ? (
              <div>
                <dt className="font-semibold text-deep">Membership</dt>
                <dd>{money(paid.membershipAmountGbp)}</dd>
              </div>
            ) : null}
            {paid.donationAmountGbp > 0 ? (
              <div>
                <dt className="font-semibold text-deep">Donation</dt>
                <dd>{money(paid.donationAmountGbp)}</dd>
              </div>
            ) : null}
            <div>
              <dt className="font-semibold text-deep">Total paid</dt>
              <dd>{money(paid.totalGbp)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-deep">Payment</dt>
              <dd>{paymentKindLabel(paid.kind)}</dd>
            </div>
            <div>
              <dt className="font-semibold text-deep">Payment reference</dt>
              <dd className="break-all">{paid.reference}</dd>
            </div>
            {paid.transactionCode ? (
              <div>
                <dt className="font-semibold text-deep">SumUp transaction</dt>
                <dd>{paid.transactionCode}</dd>
              </div>
            ) : null}
          </dl>
        </>
      ) : result.state === "failed" || result.state === "expired" ? (
        <p>
          SumUp did not confirm a completed payment. You can return to the membership form and try
          again. If money has left your account, email om@chcstemple.org and include the time of the
          payment.
        </p>
      ) : result.state === "review" ? (
        <p>
          SumUp reported a payment, but the amount or reference did not match this form. The Temple
          will check it before treating it as paid.
        </p>
      ) : (
        <p>
          This page only confirms a payment after SumUp has verified it. Opening the page, or coming
          back from SumUp, is not enough on its own.
        </p>
      )}
      <p>
        <Link
          href="/#membership"
          className="font-semibold text-gold-dim underline underline-offset-4 hover:text-deep"
        >
          Back to membership and donations
        </Link>
      </p>
    </LegalPageShell>
  );
}
