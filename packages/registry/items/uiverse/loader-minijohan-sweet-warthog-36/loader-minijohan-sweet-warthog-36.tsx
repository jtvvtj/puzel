export interface LoaderMinijohanSweetWarthog36Props {
  /** Clase CSS */
  className?: string
}

export function LoaderMinijohanSweetWarthog36({ className }: LoaderMinijohanSweetWarthog36Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-minijohan-sweet-warthog-36 " + className : "puzel-uiverse-loader-minijohan-sweet-warthog-36"}
      style={{ display: "contents" }}
    >
      <div className="coin"><span className="engraving">$</span></div>
    </div>
  )
}
