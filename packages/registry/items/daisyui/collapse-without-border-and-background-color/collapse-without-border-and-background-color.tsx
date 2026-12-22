export interface CollapseWithoutBorderAndBackgroundColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CollapseWithoutBorderAndBackgroundColor({ text = "Click the \"Sign Up\" button in the top right corner and follow the registration process.", className }: CollapseWithoutBorderAndBackgroundColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div tabIndex={0} className="collapse">
        <div className="collapse-title font-semibold">How do I create an account?</div>
        <div className="collapse-content text-sm">{text}</div>
      </div>
    </div>
  )
}
