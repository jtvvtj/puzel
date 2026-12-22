export interface LinkPrimaryColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkPrimaryColor({ text = "Click me", className }: LinkPrimaryColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <a className="link link-primary">{text}</a>
    </div>
  )
}
