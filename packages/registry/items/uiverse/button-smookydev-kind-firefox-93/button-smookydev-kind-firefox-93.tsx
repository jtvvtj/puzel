export interface ButtonSmookydevKindFirefox93Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSmookydevKindFirefox93({ text = "UIVERSE", className }: ButtonSmookydevKindFirefox93Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-smookydev-kind-firefox-93 " + className : "puzel-uiverse-button-smookydev-kind-firefox-93"}
      style={{ display: "contents" }}
    >
      <a href="#"><span>{text}</span></a>
    </div>
  )
}
