export interface CardDavidMohseniBlackBobcat14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardDavidMohseniBlackBobcat14({ text = "Front", className }: CardDavidMohseniBlackBobcat14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-david-mohseni-black-bobcat-14 " + className : "puzel-uiverse-card-david-mohseni-black-bobcat-14"}
      style={{ display: "contents" }}
    >
      <div className="flip">
        <div className="content">
          <div className="front"><h2>{text}</h2><p>Front Description</p></div>
          <div className="back"><h2>Back</h2><p>Back Description</p></div>
        </div>
      </div>
    </div>
  )
}
