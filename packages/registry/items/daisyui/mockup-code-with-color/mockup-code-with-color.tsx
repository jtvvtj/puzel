export interface MockupCodeWithColorProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeWithColor({ className }: MockupCodeWithColorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code bg-primary text-primary-content w-full">
        <pre><code>{"can be any color!"}</code></pre>
      </div>
    </div>
  )
}
