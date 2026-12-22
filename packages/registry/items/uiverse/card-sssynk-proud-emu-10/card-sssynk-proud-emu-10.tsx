export interface CardSssynkProudEmu10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSssynkProudEmu10({ text = "Select This Plan", className }: CardSssynkProudEmu10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-sssynk-proud-emu-10 " + className : "puzel-uiverse-card-sssynk-proud-emu-10"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <p className="title">Standard</p>
        <div className="pricecontainer">
          <p className="price">$2.99</p>
          <p className="pricedescriptor">/month</p>
        </div>
        <p className="includes">This Plan Includes:</p>
        <ul className="benefitlist"><li>Awesome Benefits</li><li>10% Discount</li></ul>
        <div className="btncontainer"><button>{text}</button></div>
      </div>
    </div>
  )
}
