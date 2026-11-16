export interface MockupCodeWithoutPrefixProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeWithoutPrefix({ className }: MockupCodeWithoutPrefixProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code w-full"><pre><code>{"without prefix"}</code></pre></div>
    </div>
  )
}
