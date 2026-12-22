export interface CardJkhugerDullImpala9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardJkhugerDullImpala9({ text = "Hi, put your text here", className }: CardJkhugerDullImpala9Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-jkhuger-dull-impala-9 " + className : "puzel-uiverse-card-jkhuger-dull-impala-9"}
      style={{ display: "contents" }}
    >
      <div className="cardBox">
        <div className="card">
          <span className="text">Hover Me</span>
          <div className="content"><p>{text}</p></div>
        </div>
      </div>
    </div>
  )
}
