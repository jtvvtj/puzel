export interface KbdBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdBasico({ text = "K", className }: KbdBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <kbd className="kbd">{text}</kbd>
    </div>
  )
}
