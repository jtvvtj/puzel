export interface ButtonMrhyddennStaleCheetah42Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMrhyddennStaleCheetah42({ text = "Button", className }: ButtonMrhyddennStaleCheetah42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mrhyddenn-stale-cheetah-42 " + className : "puzel-uiverse-button-mrhyddenn-stale-cheetah-42"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
