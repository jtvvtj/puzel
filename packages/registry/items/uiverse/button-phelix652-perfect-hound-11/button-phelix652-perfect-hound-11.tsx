export interface ButtonPhelix652PerfectHound11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPhelix652PerfectHound11({ text = "Button", className }: ButtonPhelix652PerfectHound11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-phelix652-perfect-hound-11 " + className : "puzel-uiverse-button-phelix652-perfect-hound-11"}
      style={{ display: "contents" }}
    >
      <button className="btn btn--primary">
        <span className="btn-inner"><span className="btn-label">{text}</span></span>
      </button>
    </div>
  )
}
