export interface MockupWindowWindowMockupWithBorderProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MockupWindowWindowMockupWithBorder({ text = "Hello!", className }: MockupWindowWindowMockupWithBorderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-window border border-base-300 w-full">
        <div className="grid place-content-center border-t border-base-300 h-80">{text}</div>
      </div>
    </div>
  )
}
