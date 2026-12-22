export interface AuraDualProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AuraDual({ text = "This card has dual aura", className }: AuraDualProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura aura-dual">
        <div className="card bg-base-100"><div className="card-body"><p>{text}</p></div></div>
      </div>
    </div>
  )
}
