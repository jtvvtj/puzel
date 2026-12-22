export interface FabAndSpeedDialWithLabelsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FabAndSpeedDialWithLabels({ text = "A", className }: FabAndSpeedDialWithLabelsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="fab">
        {/* a focusable div with tabindex is necessary to work on all browsers. role="button" is necessary for accessibility */}
        <div tabIndex={0} role="button" className="btn btn-lg btn-circle btn-success">F</div>
        {/* buttons that show up when FAB is open */}
        <div>Label B <button className="btn btn-lg btn-circle">{text}</button></div>
        <div>Label C <button className="btn btn-lg btn-circle">B</button></div>
        <div>Label D <button className="btn btn-lg btn-circle">C</button></div>
      </div>
    </div>
  )
}
