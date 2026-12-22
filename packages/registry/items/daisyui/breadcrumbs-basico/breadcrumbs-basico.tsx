export interface BreadcrumbsBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BreadcrumbsBasico({ text = "Documents", className }: BreadcrumbsBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="breadcrumbs text-sm">
        <ul><li><a>Home</a></li><li><a>{text}</a></li><li>Add Document</li></ul>
      </div>
    </div>
  )
}
