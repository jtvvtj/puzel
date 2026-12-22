export interface AuraBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AuraBasico({ text = "This card has aura", className }: AuraBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura">
        <div className="card bg-base-100"><div className="card-body"><p>{text}</p></div></div>
      </div>
    </div>
  )
}
