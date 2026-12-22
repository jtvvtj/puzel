export interface CollapseWithArrowIconProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CollapseWithArrowIcon({ text = "Click the \"Sign Up\" button in the top right corner and follow the registration process.", className }: CollapseWithArrowIconProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div tabIndex={0} className="collapse collapse-arrow bg-base-100 border-base-300 border">
        <div className="collapse-title font-semibold">How do I create an account?</div>
        <div className="collapse-content text-sm">{text}</div>
      </div>
    </div>
  )
}
