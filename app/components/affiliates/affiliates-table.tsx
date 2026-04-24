import type { Affiliate } from "@prisma/client";
import { Form } from "react-router";

type AffiliatesTableProps = {
  affiliates: Affiliate[];
};

export function AffiliatesTable({ affiliates }: AffiliatesTableProps) {
  if (affiliates.length === 0) {
    return (
      <s-section heading="Affiliates">
        <p className="ae-empty">No affiliates yet.</p>
      </s-section>
    );
  }

  return (
    <s-section heading="Affiliates">
      <div className="ae-table-shell">
        <table className="ae-table">
          <thead>
            <tr>
              <th align="left">Code</th>
              <th align="left">Profile</th>
              <th align="right">Commission %</th>
              <th align="left">Status</th>
              <th align="left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {affiliates.map((affiliate) => (
              <tr key={affiliate.id}>
                <td>
                  <span className="ae-code">{affiliate.code}</span>
                </td>
                <td>
                  <Form className="ae-inline-form" method="post">
                    <input type="hidden" name="intent" value="update" />
                    <input type="hidden" name="affiliateId" value={affiliate.id} />
                    <div className="ae-affiliate-edit-grid">
                      <input
                        className="ae-input"
                        name="name"
                        defaultValue={affiliate.name || ""}
                        placeholder="Display name"
                      />
                      <input
                        className="ae-input"
                        name="commissionPercent"
                        type="number"
                        min={0.01}
                        max={99.99}
                        step={0.01}
                        defaultValue={Number((affiliate.commissionRate * 100).toFixed(2))}
                      />
                      <label className="ae-checkbox-wrap">
                        <input
                          className="ae-checkbox"
                          name="isActive"
                          type="checkbox"
                          defaultChecked={affiliate.isActive}
                        />
                        Active
                      </label>
                      <button className="ae-button ae-button--ghost" type="submit">
                        Save
                      </button>
                    </div>
                  </Form>
                </td>
                <td className="ae-number" align="right">
                  {Number((affiliate.commissionRate * 100).toFixed(2))}
                </td>
                <td>
                  <span className={`ae-pill ${affiliate.isActive ? "ae-pill--charged" : "ae-pill--failed"}`}>
                    {affiliate.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>
                  <Form className="ae-inline-form" method="post">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="affiliateId" value={affiliate.id} />
                    <button className="ae-button ae-button--danger" type="submit">
                      Delete
                    </button>
                  </Form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </s-section>
  );
}
