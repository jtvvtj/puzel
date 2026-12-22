export interface KbdInTextProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdInText({ text = "to pay respects.", className }: KbdInTextProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      Press{" "}
      <kbd className="kbd kbd-sm">F</kbd>
      {" "}
      {text}
    </div>
  )
}
