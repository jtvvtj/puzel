export interface ButtonVashongRottenFrog52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonVashongRottenFrog52({ text = "Play Now", className }: ButtonVashongRottenFrog52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-vashong-rotten-frog-52 " + className : "puzel-uiverse-button-vashong-rotten-frog-52"}
      style={{ display: "contents" }}
    >
      <button className="neo-pop-tilted-button"><span>{text}</span></button>
    </div>
  )
}
