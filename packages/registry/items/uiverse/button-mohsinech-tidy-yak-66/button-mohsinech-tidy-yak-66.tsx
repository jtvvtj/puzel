export interface ButtonMohsinechTidyYak66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMohsinechTidyYak66({ text = "Click me", className }: ButtonMohsinechTidyYak66Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mohsinech-tidy-yak-66 " + className : "puzel-uiverse-button-mohsinech-tidy-yak-66"}
      style={{ display: "contents" }}
    >
      <div className="btn"><span data-text="Click me">{text}</span></div>
    </div>
  )
}
