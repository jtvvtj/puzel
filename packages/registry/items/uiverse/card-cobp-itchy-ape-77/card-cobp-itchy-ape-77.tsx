export interface CardCobpItchyApe77Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardCobpItchyApe77({ text = "Access the list (Topic)", className }: CardCobpItchyApe77Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-cobp-itchy-ape-77 " + className : "puzel-uiverse-card-cobp-itchy-ape-77"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card_form"><span>(Topic)</span></div>
        <div className="card_data">
          <div style={{ display: "flex" }} className="data">
            <div className="text">
              <label className="text_m">Main Title</label>
              <div className="cube text_s">
                <label className="side front">{text}</label>
                {" "}
                <label className="side top">Username-id</label>
              </div>
            </div>
          </div>
          <span title="Acceder a la lista (Temas)">Access</span>
        </div>
      </div>
    </div>
  )
}
