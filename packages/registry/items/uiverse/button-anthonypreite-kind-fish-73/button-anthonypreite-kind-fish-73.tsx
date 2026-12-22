export interface ButtonAnthonypreiteKindFish73Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAnthonypreiteKindFish73({ text = "I'm a Button", className }: ButtonAnthonypreiteKindFish73Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-anthonypreite-kind-fish-73 " + className : "puzel-uiverse-button-anthonypreite-kind-fish-73"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
