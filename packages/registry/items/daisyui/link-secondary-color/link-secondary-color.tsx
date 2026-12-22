export interface LinkSecondaryColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkSecondaryColor({ text = "Click me", className }: LinkSecondaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <a className="link link-secondary">{text}</a>
    </div>
  )
}
