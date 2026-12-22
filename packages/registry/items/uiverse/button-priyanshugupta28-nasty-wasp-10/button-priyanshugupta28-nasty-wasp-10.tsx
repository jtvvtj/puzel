export interface ButtonPriyanshugupta28NastyWasp10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPriyanshugupta28NastyWasp10({ text = "Click Me", className }: ButtonPriyanshugupta28NastyWasp10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-priyanshugupta28-nasty-wasp-10 " + className : "puzel-uiverse-button-priyanshugupta28-nasty-wasp-10"}
      style={{ display: "contents" }}
    >
      <button className="custom-button">{text}</button>
    </div>
  )
}
