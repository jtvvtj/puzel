export interface ButtonSimontheonlyoneOrdinaryStarfish54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSimontheonlyoneOrdinaryStarfish54({ text = "I love it", className }: ButtonSimontheonlyoneOrdinaryStarfish54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-simontheonlyone-ordinary-starfish-54 " + className : "puzel-uiverse-button-simontheonlyone-ordinary-starfish-54"}
      style={{ display: "contents" }}
    >
      <button className="container">
        <span className="effect orange_effect" />
        {" "}
        <span className="effect white_effect" />
        <div className="heart heart_left" />
        <div className="heart heart_right" />
        <div className="like">{text}</div>
      </button>
    </div>
  )
}
