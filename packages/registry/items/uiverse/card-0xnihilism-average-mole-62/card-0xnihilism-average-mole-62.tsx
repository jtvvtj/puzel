export interface Card0xnihilismAverageMole62Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Card0xnihilismAverageMole62({ text = "Sign up", className }: Card0xnihilismAverageMole62Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-0xnihilism-average-mole-62 " + className : "puzel-uiverse-card-0xnihilism-average-mole-62"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="banner">
          <span className="banner-text">SUBSCRIBE</span>
          {" "}
          <span className="banner-text">JOIN US</span>
        </div>
        <span className="card__title">Nihilism</span>
        <p className="card__subtitle">Get fresh void to your inbox every week.</p>
        <form onSubmit={(e) => e.preventDefault()} className="card__form">
          <input placeholder="Your Email" type="email" required />
          {" "}
          <button className="sign-up">{text}</button>
        </form>
      </div>
    </div>
  )
}
