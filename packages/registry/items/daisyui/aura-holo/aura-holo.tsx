export interface AuraHoloProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AuraHolo({ text = "This card has holo aura", className }: AuraHoloProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="aura aura-holo">
        <div className="card bg-base-100"><div className="card-body"><p>{text}</p></div></div>
      </div>
    </div>
  )
}
