export interface FabAndSpeedDialWithLabelsAndFab2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FabAndSpeedDialWithLabelsAndFab2({ text = "M", className }: FabAndSpeedDialWithLabelsAndFab2Props) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="fab">
        {/* a focusable div with tabindex is necessary to work on all browsers. role="button" is necessary for accessibility */}
        <div tabIndex={0} role="button" className="btn btn-lg btn-circle btn-primary">F</div>
        {/* Main Action button replaces the original button when FAB is open */}
        <div className="fab-main-action">
          Main Action{" "}
          <button className="btn btn-circle btn-secondary btn-lg">{text}</button>
        </div>
        {/* buttons that show up when FAB is open */}
        <div>Label A <button className="btn btn-lg btn-circle">A</button></div>
        <div>Label B <button className="btn btn-lg btn-circle">B</button></div>
        <div>Label C <button className="btn btn-lg btn-circle">C</button></div>
      </div>
    </div>
  )
}
