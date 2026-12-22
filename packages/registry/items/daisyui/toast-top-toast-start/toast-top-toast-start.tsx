export interface ToastTopToastStartProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastTopToastStart({ text = "Message sent successfully.", className }: ToastTopToastStartProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast toast-top toast-start">
        <div className="alert alert-info"><span>New mail arrived.</span></div>
        <div className="alert alert-success"><span>{text}</span></div>
      </div>
    </div>
  )
}
