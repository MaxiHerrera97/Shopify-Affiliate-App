import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getDashboardViewModel } from "../services/dashboard.server";
import { PerformanceSummary } from "../components/dashboard/performance-summary";
import { RecentConversionsTable } from "../components/dashboard/recent-conversions-table";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  return getDashboardViewModel(session.shop);
};

export default function DashboardPage() {
  const { shop, metrics, recentConversions } = useLoaderData<typeof loader>();

  return (
    <s-page className="ae-page" heading="Affiliate Dashboard">
      <div className="ae-page-intro">
        <p className="ae-page-intro-title">Performance Overview</p>
        <p className="ae-page-intro-text">
          Track referred revenue, partner payouts, and billing outcomes for{" "}
          <strong>{shop}</strong>.
        </p>
      </div>
      <PerformanceSummary shop={shop} metrics={metrics} />
      <RecentConversionsTable recentConversions={recentConversions} />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
