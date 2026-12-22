export interface CardAryan81RareRattlesnake22Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAryan81RareRattlesnake22({ text = "More Info", className }: CardAryan81RareRattlesnake22Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-aryan-81-rare-rattlesnake-22 " + className : "puzel-uiverse-card-aryan-81-rare-rattlesnake-22"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div><p className="heading">Popular this month</p><p>Powered By</p><p>Uiverse</p></div>
        <button className="card-button">{text}</button>
      </div>
    </div>
  )
}
