export interface ButtonSeyedMohsenMousaviCuddlyNewt70Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSeyedMohsenMousaviCuddlyNewt70({ text = "Hover Me", className }: ButtonSeyedMohsenMousaviCuddlyNewt70Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-seyed-mohsen-mousavi-cuddly-newt-70 " + className : "tgh-uiverse-button-seyed-mohsen-mousavi-cuddly-newt-70"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
