export interface MockupBrowserBrowserMockupWithBorderProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MockupBrowserBrowserMockupWithBorder({ text = "https://daisyui.com", className }: MockupBrowserBrowserMockupWithBorderProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-browser border border-base-300 w-full">
        <div className="mockup-browser-toolbar"><div className="input">{text}</div></div>
        <div className="grid place-content-center border-t border-base-300 h-80">Hello!</div>
      </div>
    </div>
  )
}
