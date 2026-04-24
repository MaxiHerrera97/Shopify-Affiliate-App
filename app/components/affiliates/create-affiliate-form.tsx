import { Form } from "react-router";

type CreateAffiliateFormProps = {
  shop: string;
};

export function CreateAffiliateForm({ shop }: CreateAffiliateFormProps) {
  return (
    <s-section heading="Create Affiliate">
      <div className="ae-form-shell">
        <p className="ae-meta">
          This shop is <s-text>{shop}</s-text>. Affiliate links must use the code format
          `?ref=YOUR_CODE`.
        </p>

        <Form method="post">
          <input type="hidden" name="intent" value="create" />
          <div className="ae-form-grid">
            <label className="ae-field">
              <span className="ae-field-label">Code</span>
              <input
                className="ae-input"
                name="code"
                required
                placeholder="TIENDASMART2026"
              />
            </label>
            <label className="ae-field">
              <span className="ae-field-label">Display name</span>
              <input className="ae-input" name="name" placeholder="Tienda Smart" />
            </label>
            <label className="ae-field">
              <span className="ae-field-label">Commission (%)</span>
              <input
                className="ae-input"
                name="commissionPercent"
                type="number"
                required
                min={0.01}
                max={99.99}
                step={0.01}
                defaultValue={10}
              />
            </label>
          </div>
          <div className="ae-actions-row" style={{ marginTop: 14 }}>
            <button className="ae-button" type="submit">
              Create affiliate
            </button>
          </div>
        </Form>
      </div>
    </s-section>
  );
}
