export interface SkeletonTextAnimatedGradientTextProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SkeletonTextAnimatedGradientText({ text = "AI is thinking harder...", className }: SkeletonTextAnimatedGradientTextProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="skeleton skeleton-text">{text}</span>
    </div>
  )
}
