export interface CollapseUsingDetailsAndSummaryTagProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CollapseUsingDetailsAndSummaryTag({ text = "How do I create an account?", className }: CollapseUsingDetailsAndSummaryTagProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <details className="collapse bg-base-100 border-base-300 border">
        <summary className="collapse-title font-semibold">{text}</summary>
        <div className="collapse-content text-sm">
          Click the "Sign Up" button in the top right corner and follow the registration process.
        </div>
      </details>
    </div>
  )
}
