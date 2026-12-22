export interface CardVd232004OrangeCougar84Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardVd232004OrangeCougar84({ text = "More info", className }: CardVd232004OrangeCougar84Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-vd232004-orange-cougar-84 " + className : "puzel-uiverse-card-vd232004-orange-cougar-84"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card-details">
          <p className="text-title">Card Title</p>
          <p className="text-body">Card Details</p>
        </div>
        <a className="card-button" href="#link">{text}</a>
      </div>
    </div>
  )
}
