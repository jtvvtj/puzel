export interface KbdKeyCombinationProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdKeyCombination({ text = "shift", className }: KbdKeyCombinationProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <kbd className="kbd">ctrl</kbd>
      {" "}+{" "}
      <kbd className="kbd">{text}</kbd>
      {" "}+{" "}
      <kbd className="kbd">del</kbd>
    </div>
  )
}
