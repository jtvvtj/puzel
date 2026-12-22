export interface AuraGlowProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AuraGlow({ text = "This card has glow aura", className }: AuraGlowProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura aura-glow">
        <div className="card bg-base-100"><div className="card-body"><p>{text}</p></div></div>
      </div>
    </div>
  )
}
