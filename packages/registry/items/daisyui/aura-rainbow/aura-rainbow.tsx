export interface AuraRainbowProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AuraRainbow({ text = "This card has rainbow aura", className }: AuraRainbowProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura aura-rainbow">
        <div className="card bg-base-100"><div className="card-body"><p>{text}</p></div></div>
      </div>
    </div>
  )
}
