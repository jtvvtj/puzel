export interface StatusWithPingAnimationProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StatusWithPingAnimation({ text = "Server is down", className }: StatusWithPingAnimationProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="inline-grid *:[grid-area:1/1]">
        <div className="status status-error animate-ping" />
        <div className="status status-error" />
      </div>
      {text}
    </div>
  )
}
