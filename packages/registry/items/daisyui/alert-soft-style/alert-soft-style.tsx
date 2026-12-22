export interface AlertSoftStyleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AlertSoftStyle({ text = "Your purchase has been confirmed!", className }: AlertSoftStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div role="alert" className="alert alert-info alert-soft">
        <span>12 unread messages. Tap to see.</span>
      </div>
      <div role="alert" className="alert alert-success alert-soft"><span>{text}</span></div>
      <div role="alert" className="alert alert-warning alert-soft">
        <span>Warning: Invalid email address!</span>
      </div>
      <div role="alert" className="alert alert-error alert-soft">
        <span>Error! Task failed successfully.</span>
      </div>
    </div>
  )
}
