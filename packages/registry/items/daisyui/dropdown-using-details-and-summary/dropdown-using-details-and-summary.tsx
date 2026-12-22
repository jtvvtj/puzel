export interface DropdownUsingDetailsAndSummaryProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DropdownUsingDetailsAndSummary({ text = "open or close", className }: DropdownUsingDetailsAndSummaryProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <details className="dropdown">
        <summary className="btn m-1">{text}</summary>
        <ul className="menu dropdown-content bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm">
          <li><a>Item 1</a></li>
          <li><a>Item 2</a></li>
        </ul>
      </details>
    </div>
  )
}
