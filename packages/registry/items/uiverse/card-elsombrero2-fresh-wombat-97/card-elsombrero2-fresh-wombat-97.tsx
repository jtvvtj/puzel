export interface CardElsombrero2FreshWombat97Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardElsombrero2FreshWombat97({ text = "HOVER ME", className }: CardElsombrero2FreshWombat97Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-elsombrero2-fresh-wombat-97 " + className : "puzel-uiverse-card-elsombrero2-fresh-wombat-97"}
      style={{ display: "contents" }}
    >
      <div id="card" className="card"><div className="content"><span>{text}</span></div></div>
    </div>
  )
}
