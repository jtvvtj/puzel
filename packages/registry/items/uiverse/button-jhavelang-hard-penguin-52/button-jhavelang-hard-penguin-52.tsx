export interface ButtonJhavelangHardPenguin52Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJhavelangHardPenguin52({ text = "Enter", className }: ButtonJhavelangHardPenguin52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-jhavelang-hard-penguin-52 " + className : "puzel-uiverse-button-jhavelang-hard-penguin-52"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
