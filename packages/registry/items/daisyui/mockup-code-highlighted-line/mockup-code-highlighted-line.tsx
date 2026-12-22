export interface MockupCodeHighlightedLineProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeHighlightedLine({ className }: MockupCodeHighlightedLineProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code w-full">
        <pre data-prefix="1"><code>{"npm i daisyui"}</code></pre>
        <pre data-prefix="2"><code>{"installing..."}</code></pre>
        <pre data-prefix="3" className="bg-warning text-warning-content"><code>{"Error!"}</code></pre>
      </div>
    </div>
  )
}
