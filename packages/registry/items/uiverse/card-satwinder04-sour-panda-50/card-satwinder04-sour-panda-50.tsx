export interface CardSatwinder04SourPanda50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSatwinder04SourPanda50({ text = "Card description goes here.", className }: CardSatwinder04SourPanda50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-satwinder04-sour-panda-50 " + className : "puzel-uiverse-card-satwinder04-sour-panda-50"}
      style={{ display: "contents" }}
    >
      <div className="card5">
        <div className="card5-content"><span>Card Title</span><p>{text}</p></div>
      </div>
    </div>
  )
}
