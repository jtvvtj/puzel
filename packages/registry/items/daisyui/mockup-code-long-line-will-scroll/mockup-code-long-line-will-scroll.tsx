export interface MockupCodeLongLineWillScrollProps {
  /** Clase CSS */
  className?: string
}

export function MockupCodeLongLineWillScroll({ className }: MockupCodeLongLineWillScrollProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="mockup-code w-full">
        <pre data-prefix="~">
          <code>
            {"Magnam dolore beatae necessitatibus nemopsum itaque sit. Et porro quae qui et et dolore ratione."}
          </code>
        </pre>
      </div>
    </div>
  )
}
