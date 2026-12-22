export interface MockupCodeWithLinePrefixProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeWithLinePrefix({ className }: MockupCodeWithLinePrefixProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code w-full">
        <pre data-prefix="$"><code>{"npm i daisyui"}</code></pre>
      </div>
    </div>
  )
}
