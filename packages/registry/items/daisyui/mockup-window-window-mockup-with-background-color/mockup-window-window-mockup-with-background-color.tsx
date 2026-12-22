export interface MockupWindowWindowMockupWithBackgroundColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MockupWindowWindowMockupWithBackgroundColor({ text = "Hello!", className }: MockupWindowWindowMockupWithBackgroundColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-window bg-base-100 border border-base-300">
        <div className="grid place-content-center h-80">{text}</div>
      </div>
    </div>
  )
}
