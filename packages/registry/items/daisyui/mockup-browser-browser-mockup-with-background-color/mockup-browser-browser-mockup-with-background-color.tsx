export interface MockupBrowserBrowserMockupWithBackgroundColorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MockupBrowserBrowserMockupWithBackgroundColor({ text = "https://daisyui.com", className }: MockupBrowserBrowserMockupWithBackgroundColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-browser bg-base-100 w-full border border-base-300">
        <div className="mockup-browser-toolbar"><div className="input">{text}</div></div>
        <div className="grid place-content-center h-80">Hello!</div>
      </div>
    </div>
  )
}
