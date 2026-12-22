export interface CardJoeWatsonSbfHonestBullfrog6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardJoeWatsonSbfHonestBullfrog6({ text = "0000 000 000 0000", className }: CardJoeWatsonSbfHonestBullfrog6Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-joe-watson-sbf-honest-bullfrog-6 " + className : "puzel-uiverse-card-joe-watson-sbf-honest-bullfrog-6"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="box">
          <span className="title">GLASS EFFECT</span>
          <div><strong>JOE WATSON SBF</strong><p>{text}</p><span>VALID</span> <span>01/28</span></div>
        </div>
      </div>
    </div>
  )
}
