export interface Card0xnihilismNastyHusky13Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Card0xnihilismNastyHusky13({ text = "Click me", className }: Card0xnihilismNastyHusky13Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-0xnihilism-nasty-husky-13 " + className : "puzel-uiverse-card-0xnihilism-nasty-husky-13"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <span className="card__title">Newsletter</span>
        <p className="card__content">
          Get existential crisis delivered straight to your inbox every week.
        </p>
        <form onSubmit={(e) => e.preventDefault()} className="card__form">
          <input required type="email" placeholder="Your life" />
          {" "}
          <button className="card__button">{text}</button>
        </form>
      </div>
    </div>
  )
}
