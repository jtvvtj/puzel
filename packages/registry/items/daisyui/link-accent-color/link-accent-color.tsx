export interface LinkAccentColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkAccentColor({ text = "Click me", className }: LinkAccentColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <a className="link link-accent">{text}</a>
    </div>
  )
}
