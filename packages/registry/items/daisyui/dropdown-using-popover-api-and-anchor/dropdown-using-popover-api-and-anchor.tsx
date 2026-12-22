export interface DropdownUsingPopoverApiAndAnchorProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function DropdownUsingPopoverApiAndAnchor({ buttonText = "Button", className }: DropdownUsingPopoverApiAndAnchorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* change popover-1 and --anchor-1 names. Use unique names for each dropdown */}
      <button className="btn" popoverTarget="popover-1" style={{ anchorName: "--anchor-1" }}>
        {buttonText}
      </button>
      <ul
        className="dropdown menu w-52 rounded-box bg-base-100 shadow-sm"
        popover=""
        id="popover-1"
        style={{ positionAnchor: "--anchor-1" }}
      >
        <li><a>Item 1</a></li>
        <li><a>Item 2</a></li>
      </ul>
    </div>
  )
}
