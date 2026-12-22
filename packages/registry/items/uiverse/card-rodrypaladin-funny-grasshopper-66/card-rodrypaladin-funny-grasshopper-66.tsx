export interface CardRodrypaladinFunnyGrasshopper66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardRodrypaladinFunnyGrasshopper66({ text = "Show", className }: CardRodrypaladinFunnyGrasshopper66Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-rodrypaladin-funny-grasshopper-66 " + className : "puzel-uiverse-card-rodrypaladin-funny-grasshopper-66"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card__corner" />
        <div className="card__img"><span className="card__span">Category</span></div>
        <div className="card-int">
          <p className="card-int__title">This is the article title</p>
          <p className="excerpt">
            Lorem ipsum dolor sit amet consectetur adipiscing elit, donec suspendisse vulputate dictumst enim per mus imperdiet, platea non massa dictum tempus sapien.
          </p>
          <button className="card-int__button">{text}</button>
        </div>
      </div>
    </div>
  )
}
