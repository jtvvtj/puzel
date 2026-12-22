export interface ButtonR7chardghShaggyOctopus89Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonR7chardghShaggyOctopus89({ text = "glitch", className }: ButtonR7chardghShaggyOctopus89Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-r7chardgh-shaggy-octopus-89 " + className : "puzel-uiverse-button-r7chardgh-shaggy-octopus-89"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
