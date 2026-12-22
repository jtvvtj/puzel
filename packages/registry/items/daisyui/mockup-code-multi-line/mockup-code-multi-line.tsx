export interface MockupCodeMultiLineProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeMultiLine({ className }: MockupCodeMultiLineProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code w-full">
        <pre data-prefix="$"><code>{"npm i daisyui"}</code></pre>
        <pre data-prefix=">" className="text-warning"><code>{"installing..."}</code></pre>
        <pre data-prefix=">" className="text-success"><code>{"Done!"}</code></pre>
      </div>
    </div>
  )
}
