export interface ToastTopToastEndProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastTopToastEnd({ text = "Message sent successfully.", className }: ToastTopToastEndProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast toast-top toast-end">
        <div className="alert alert-info"><span>New mail arrived.</span></div>
        <div className="alert alert-success"><span>{text}</span></div>
      </div>
    </div>
  )
}
