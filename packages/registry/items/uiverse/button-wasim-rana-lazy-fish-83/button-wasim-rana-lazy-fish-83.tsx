export interface ButtonWasimRanaLazyFish83Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonWasimRanaLazyFish83({ text = "click me", className }: ButtonWasimRanaLazyFish83Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-wasim-rana-lazy-fish-83 " + className : "puzel-uiverse-button-wasim-rana-lazy-fish-83"}
      style={{ display: "contents" }}
    >
      <div className="btn-container">
        <button className="glowing-button">{text} <span className="arrow">➔</span></button>
      </div>
    </div>
  )
}
