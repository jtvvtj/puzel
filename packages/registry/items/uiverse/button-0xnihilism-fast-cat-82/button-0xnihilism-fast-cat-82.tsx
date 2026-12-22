export interface Button0xnihilismFastCat82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Button0xnihilismFastCat82({ text = "Get it from", className }: Button0xnihilismFastCat82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-0xnihilism-fast-cat-82 " + className : "puzel-uiverse-button-0xnihilism-fast-cat-82"}
      style={{ display: "contents" }}
    >
      <a className="brutalist-button" href="/">
        <div className="ms-logo">
          <div className="ms-logo-square" />
          <div className="ms-logo-square" />
          <div className="ms-logo-square" />
          <div className="ms-logo-square" />
        </div>
        <div className="button-text"><span>{text}</span> <span>Microsoft</span></div>
      </a>
    </div>
  )
}
