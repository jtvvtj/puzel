export interface SwapTextProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwapText({ text = "OFF", className }: SwapTextProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="swap">
        <input type="checkbox" />
        <div className="swap-on">ON</div>
        <div className="swap-off">{text}</div>
      </label>
    </div>
  )
}
