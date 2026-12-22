export interface CollapseWithCheckboxProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CollapseWithCheckbox({ text = "Click the \"Sign Up\" button in the top right corner and follow the registration process.", className }: CollapseWithCheckboxProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="collapse bg-base-100 border border-base-300">
        <input type="checkbox" />
        <div className="collapse-title font-semibold">How do I create an account?</div>
        <div className="collapse-content text-sm">{text}</div>
      </div>
    </div>
  )
}
