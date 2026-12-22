export interface DropdownAlignsToEndOfButtonProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DropdownAlignsToEndOfButton({ text = "Item 1", className }: DropdownAlignsToEndOfButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="dropdown dropdown-end">
        <div tabIndex={0} role="button" className="btn m-1">Click ⬇️</div>
        <ul
          tabIndex={-1}
          className="dropdown-content menu bg-base-100 rounded-box z-1 w-52 p-2 shadow-sm"
        >
          <li><a>{text}</a></li>
          <li><a>Item 2</a></li>
        </ul>
      </div>
    </div>
  )
}
