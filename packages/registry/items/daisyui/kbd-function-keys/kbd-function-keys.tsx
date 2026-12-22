export interface KbdFunctionKeysProps {
  /** Clase CSS */
  className?: string
}

export function KbdFunctionKeys({ className }: KbdFunctionKeysProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <kbd className="kbd">⌘</kbd>
      <kbd className="kbd">⌥</kbd>
      <kbd className="kbd">⇧</kbd>
      <kbd className="kbd">⌃</kbd>
    </div>
  )
}
