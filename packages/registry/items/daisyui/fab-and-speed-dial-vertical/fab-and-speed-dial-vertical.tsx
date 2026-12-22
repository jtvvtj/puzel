export interface FabAndSpeedDialVerticalProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FabAndSpeedDialVertical({ text = "A", className }: FabAndSpeedDialVerticalProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="fab">
        {/* a focusable div with tabindex is necessary to work on all browsers. role="button" is necessary for accessibility */}
        <div tabIndex={0} role="button" className="btn btn-lg btn-circle btn-primary">F</div>
        {/* buttons that show up when FAB is open */}
        {" "}
        <button className="btn btn-lg btn-circle">{text}</button>
        {" "}
        <button className="btn btn-lg btn-circle">B</button>
        {" "}
        <button className="btn btn-lg btn-circle">C</button>
      </div>
    </div>
  )
}
