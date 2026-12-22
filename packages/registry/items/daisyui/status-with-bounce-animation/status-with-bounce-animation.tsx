export interface StatusWithBounceAnimationProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StatusWithBounceAnimation({ text = "Unread messages", className }: StatusWithBounceAnimationProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="status status-info animate-bounce" />
      {text}
    </div>
  )
}
