export interface MegamenuWithoutArrowsProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function MegamenuWithoutArrows({ buttonText = "One", className }: MegamenuWithoutArrowsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="megamenu p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button className="after:content-none" popoverTarget="e1">{buttonText}</button>
        <div id="e1" popover=""><div className="p-4">Content for the first item</div></div>
        <button className="after:content-none" popoverTarget="e2">Two</button>
        <div id="e2" popover=""><div className="p-4">Content for the second item</div></div>
      </div>
    </div>
  )
}
