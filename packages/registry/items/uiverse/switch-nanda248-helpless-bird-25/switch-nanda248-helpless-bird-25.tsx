export interface SwitchNanda248HelplessBird25Props {
  /** Clase CSS */
  className?: string
}

export function SwitchNanda248HelplessBird25({ className }: SwitchNanda248HelplessBird25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-switch-nanda248-helpless-bird-25 " + className : "puzel-uiverse-switch-nanda248-helpless-bird-25"}
      style={{ display: "contents" }}
    >
      <label className="switch">
        <input type="checkbox" />
        {" "}
        <span className="slider"><div className="circle"><div className="divider" /></div></span>
      </label>
    </div>
  )
}
