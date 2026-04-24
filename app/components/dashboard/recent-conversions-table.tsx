import { Link } from "react-router";

type RecentConversion = {
  id: string;
  orderId: string;
  orderName: string | null;
  affiliateCode: string;
  orderTotal: number;
  appFeeAmount: number;
  affiliateCommissionAmount: number;
  billingStatus: string;
  currencyCode: string;
};

type RecentConversionsTableProps = {
  recentConversions: RecentConversion[];
};

function billingBadgeClass(status: string) {
  const normalized = status.toLowerCase();
  if (normalized === "charged") return "ae-pill ae-pill--charged";
  if (normalized === "failed") return "ae-pill ae-pill--failed";
  if (normalized === "skipped") return "ae-pill ae-pill--skipped";
  return "ae-pill";
}

export function RecentConversionsTable({ recentConversions }: RecentConversionsTableProps) {
  return (
    <s-section heading="Recent Referred Orders">
      {recentConversions.length === 0 ? (
        <p className="ae-empty">
          No tracked conversions yet. Create affiliates in{" "}
          <Link to="/app/affiliates">Affiliates</Link> and trigger a checkout through the
          pixel flow.
        </p>
      ) : (
        <div className="ae-table-shell">
          <table className="ae-table">
            <thead>
              <tr>
                <th align="left">Order</th>
                <th align="left">Affiliate</th>
                <th align="right">Order total</th>
                <th align="right">App fee</th>
                <th align="right">Affiliate fee</th>
                <th align="left">Billing</th>
              </tr>
            </thead>
            <tbody>
              {recentConversions.map((conversion) => (
                <tr key={conversion.id}>
                  <td>
                    <span className="ae-code">{conversion.orderName || conversion.orderId}</span>
                  </td>
                  <td>
                    <span className="ae-code">{conversion.affiliateCode}</span>
                  </td>
                  <td className="ae-number" align="right">
                    {`${conversion.orderTotal.toFixed(2)} ${conversion.currencyCode}`}
                  </td>
                  <td className="ae-number" align="right">
                    {`${conversion.appFeeAmount.toFixed(2)} ${conversion.currencyCode}`}
                  </td>
                  <td align="right">
                    {`${conversion.affiliateCommissionAmount.toFixed(2)} ${conversion.currencyCode}`}
                  </td>
                  <td>
                    <span className={billingBadgeClass(conversion.billingStatus)}>
                      {conversion.billingStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </s-section>
  );
}
