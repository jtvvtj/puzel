export interface ToastWithAlertInsideProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastWithAlertInside({ text = "New message arrived.", className }: ToastWithAlertInsideProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="toast"><div className="alert alert-info"><span>{text}</span></div></div>
    </div>
  )
}
