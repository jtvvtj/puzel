export interface ButtonKhaledmatalkahOddGecko75Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKhaledmatalkahOddGecko75({ text = "HOVER ME!", className }: ButtonKhaledmatalkahOddGecko75Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-khaledmatalkah-odd-gecko-75 " + className : "puzel-uiverse-button-khaledmatalkah-odd-gecko-75"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
