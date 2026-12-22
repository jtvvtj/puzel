export interface ToastCenterToastMiddleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastCenterToastMiddle({ text = "Message sent successfully.", className }: ToastCenterToastMiddleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast toast-center toast-middle">
        <div className="alert alert-info"><span>New mail arrived.</span></div>
        <div className="alert alert-success"><span>{text}</span></div>
      </div>
    </div>
  )
}
