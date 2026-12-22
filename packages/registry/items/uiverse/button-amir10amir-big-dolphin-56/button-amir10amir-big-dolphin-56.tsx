export interface ButtonAmir10amirBigDolphin56Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAmir10amirBigDolphin56({ text = "Hover!", className }: ButtonAmir10amirBigDolphin56Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-amir10amir-big-dolphin-56 " + className : "puzel-uiverse-button-amir10amir-big-dolphin-56"}
      style={{ display: "contents" }}
    >
      <button className="bn">{text}</button>
    </div>
  )
}
