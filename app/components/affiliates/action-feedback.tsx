type ActionFeedbackProps = {
  actionData?: {
    ok: boolean;
    message: string;
  };
};

export function ActionFeedback({ actionData }: ActionFeedbackProps) {
  if (!actionData) {
    return null;
  }

  return (
    <s-section heading="Last operation">
      <div className={`ae-feedback ${actionData.ok ? "ae-feedback--ok" : "ae-feedback--error"}`}>
        <p className="ae-feedback-title">
          {actionData.ok ? "Operation completed" : "Action needs attention"}
        </p>
        <p className="ae-feedback-text">{actionData.message}</p>
      </div>
    </s-section>
  );
}
