export interface CardGharsh11032000HeavySnake69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardGharsh11032000HeavySnake69({ text = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Modi laboriosam at voluptas minus culpa deserunt delectus sapiente inventore pariatur", className }: CardGharsh11032000HeavySnake69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-gharsh11032000-heavy-snake-69 " + className : "puzel-uiverse-card-gharsh11032000-heavy-snake-69"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="content"><p className="heading">Card</p><p className="para">{text}</p></div>
      </div>
    </div>
  )
}
