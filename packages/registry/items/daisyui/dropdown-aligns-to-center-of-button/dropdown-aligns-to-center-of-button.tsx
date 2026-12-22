export interface DropdownAlignsToCenterOfButtonProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DropdownAlignsToCenterOfButton({ text = "Item 1", className }: DropdownAlignsToCenterOfButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="dropdown dropdown-center">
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
