export interface ButtonNiat786PerfectWarthog57Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonNiat786PerfectWarthog57({ text = "Button", className }: ButtonNiat786PerfectWarthog57Props) {
  return (
    <div
      className={className ? "tgh-uiverse-button-niat786-perfect-warthog-57 " + className : "tgh-uiverse-button-niat786-perfect-warthog-57"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
