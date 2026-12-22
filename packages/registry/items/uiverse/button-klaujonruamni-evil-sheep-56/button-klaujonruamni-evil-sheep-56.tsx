export interface ButtonKlaujonruamniEvilSheep56Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonKlaujonruamniEvilSheep56({ text = "Click me!", className }: ButtonKlaujonruamniEvilSheep56Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-klaujonruamni-evil-sheep-56 " + className : "puzel-uiverse-button-klaujonruamni-evil-sheep-56"}
      style={{ display: "contents" }}
    >
      <button className="beautiful-button">{text}</button>
    </div>
  )
}
