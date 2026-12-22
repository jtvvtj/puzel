export interface ButtonCssbuttonsIoPurpleGecko91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonCssbuttonsIoPurpleGecko91({ text = "Button", className }: ButtonCssbuttonsIoPurpleGecko91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-cssbuttons-io-purple-gecko-91 " + className : "puzel-uiverse-button-cssbuttons-io-purple-gecko-91"}
      style={{ display: "contents" }}
    >
      <div className="wrapper"><button>{text}</button></div>
    </div>
  )
}
