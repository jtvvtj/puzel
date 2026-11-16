export interface StatusWithBounceAnimationProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StatusWithBounceAnimation({ text = "Unread messages", className }: StatusWithBounceAnimationProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="status status-info animate-bounce" />
      {text}
    </div>
  )
}
