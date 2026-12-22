export interface CollapseWithCheckboxAndCloseOnProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CollapseWithCheckboxAndCloseOn({ text = "Click the \"Sign Up\" button in the top right corner and follow the registration process.", className }: CollapseWithCheckboxAndCloseOnProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="collapse bg-base-100 border border-base-300">
        <input id="collapse-1-toggle" type="checkbox" className="peer" />
        {" "}
        <label htmlFor="collapse-1-toggle" className="fixed inset-0 hidden peer-checked:block" />
        <div className="collapse-title font-semibold">How do I create an account?</div>
        <div className="collapse-content text-sm z-1">{text}</div>
      </div>
    </div>
  )
}
