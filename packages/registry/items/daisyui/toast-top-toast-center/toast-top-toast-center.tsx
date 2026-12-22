export interface ToastTopToastCenterProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastTopToastCenter({ text = "Message sent successfully.", className }: ToastTopToastCenterProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast toast-top toast-center">
        <div className="alert alert-info"><span>New mail arrived.</span></div>
        <div className="alert alert-success"><span>{text}</span></div>
      </div>
    </div>
  )
}
