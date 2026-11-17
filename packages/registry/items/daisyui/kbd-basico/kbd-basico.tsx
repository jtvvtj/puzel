export interface KbdBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function KbdBasico({ text = "K", className }: KbdBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <kbd className="kbd">{text}</kbd>
    </div>
  )
}
