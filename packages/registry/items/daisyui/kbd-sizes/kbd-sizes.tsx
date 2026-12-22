export interface KbdSizesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdSizes({ text = "Xsmall", className }: KbdSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <kbd className="kbd kbd-xs">{text}</kbd>
      <kbd className="kbd kbd-sm">Small</kbd>
      <kbd className="kbd kbd-md">Medium</kbd>
      <kbd className="kbd kbd-lg">Large</kbd>
      <kbd className="kbd kbd-xl">Xlarge</kbd>
    </div>
  )
}
