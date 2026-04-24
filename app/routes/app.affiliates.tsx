import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useActionData, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import {
  getAffiliatesViewModel,
  handleAffiliateAction,
} from "../services/affiliate-admin.server";
import { CreateAffiliateForm } from "../components/affiliates/create-affiliate-form";
import { ActionFeedback } from "../components/affiliates/action-feedback";
import { AffiliatesTable } from "../components/affiliates/affiliates-table";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  return getAffiliatesViewModel(session.shop);
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  return handleAffiliateAction({
    shop: session.shop,
    formData,
  });
};

export default function AffiliatesPage() {
  const { shop, affiliates } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <s-page className="ae-page" heading="Affiliate Management">
      <div className="ae-page-intro">
        <p className="ae-page-intro-title">Partner Configuration</p>
        <p className="ae-page-intro-text">
          Create and maintain affiliate profiles for <strong>{shop}</strong>, including
          individual commission rates and active status.
        </p>
      </div>
      <CreateAffiliateForm shop={shop} />
      <ActionFeedback actionData={actionData} />
      <AffiliatesTable affiliates={affiliates} />
    </s-page>
  );
}
