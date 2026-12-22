export interface CardSouravbandyopadhyayGiantSquid24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSouravbandyopadhyayGiantSquid24({ text = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Quaerat veritatis nobis saepe itaque rerum nostrum aliquid obcaecati odio officia deleniti. Expedita iste et illum, quaerat pariatur consequatur eum nihil itaque!", className }: CardSouravbandyopadhyayGiantSquid24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-souravbandyopadhyay-giant-squid-24 " + className : "puzel-uiverse-card-souravbandyopadhyay-giant-squid-24"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <p className="card-title">Product Name</p>
        <p className="small-desc">{text}</p>
        <div className="go-corner"><div className="go-arrow">→</div></div>
      </div>
    </div>
  )
}
