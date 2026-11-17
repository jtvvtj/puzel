export interface LinkSuccessColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkSuccessColor({ text = "Click me", className }: LinkSuccessColorProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <a className="link link-success">{text}</a>
    </div>
  )
}
