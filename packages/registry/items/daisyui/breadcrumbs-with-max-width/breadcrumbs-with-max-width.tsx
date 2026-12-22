export interface BreadcrumbsWithMaxWidthProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BreadcrumbsWithMaxWidth({ text = "Long text 1", className }: BreadcrumbsWithMaxWidthProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="breadcrumbs max-w-xs text-sm">
        <ul>
          <li>{text}</li>
          <li>Long text 2</li>
          <li>Long text 3</li>
          <li>Long text 4</li>
          <li>Long text 5</li>
        </ul>
      </div>
    </div>
  )
}
