export interface AuraAroundAButtonProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function AuraAroundAButton({ buttonText = "button with aura", className }: AuraAroundAButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura"><button className="btn">{buttonText}</button></div>
    </div>
  )
}
