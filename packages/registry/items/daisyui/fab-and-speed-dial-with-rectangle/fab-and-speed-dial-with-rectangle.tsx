export interface FabAndSpeedDialWithRectangleProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function FabAndSpeedDialWithRectangle({ buttonText = "Button A", className }: FabAndSpeedDialWithRectangleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="fab">
        {/* a focusable div with tabindex is necessary to work on all browsers. role="button" is necessary for accessibility */}
        <div tabIndex={0} role="button" className="btn btn-lg btn-circle btn-success">F</div>
        {/* buttons that show up when FAB is open */}
        {" "}
        <button className="btn btn-lg">{buttonText}</button>
        {" "}
        <button className="btn btn-lg">Button B</button>
        {" "}
        <button className="btn btn-lg">Button C</button>
      </div>
    </div>
  )
}
