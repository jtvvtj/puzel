export interface CardAnthonypreiteTinyShrimp10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAnthonypreiteTinyShrimp10({ text = "Get Started", className }: CardAnthonypreiteTinyShrimp10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-anthonypreite-tiny-shrimp-10 " + className : "puzel-uiverse-card-anthonypreite-tiny-shrimp-10"}
      style={{ display: "contents" }}
    >
      <div className="cards__inner">
        <div className="cards__card card">
          <p className="card__heading">Free Plan</p>
          <p className="card__price">$0/month</p>
          <ul className="card_bullets flow" role="list">
            <li>Access to all features</li>
            <li>Unlimited storage</li>
            <li>No ads</li>
          </ul>
          <a className="card__cta cta" href="#basic">{text}</a>
        </div>
        <div className="overlay cards__inner" />
      </div>
    </div>
  )
}
