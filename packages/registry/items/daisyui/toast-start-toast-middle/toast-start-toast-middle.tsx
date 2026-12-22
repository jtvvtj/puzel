export interface ToastStartToastMiddleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastStartToastMiddle({ text = "Message sent successfully.", className }: ToastStartToastMiddleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast toast-start toast-middle">
        <div className="alert alert-info"><span>New mail arrived.</span></div>
        <div className="alert alert-success"><span>{text}</span></div>
      </div>
    </div>
  )
}
