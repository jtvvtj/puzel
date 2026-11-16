export interface TextRotateBasicoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRotateBasico({ text = "THREE", className }: TextRotateBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="text-rotate">
        <span><span>ONE</span> <span>TWO</span> <span>{text}</span></span>
      </span>
    </div>
  )
}
