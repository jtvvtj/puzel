export interface TextRotateCustomLineHeightProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRotateCustomLineHeight({ text = "🔧 MAINTAIN", className }: TextRotateCustomLineHeightProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="text-rotate text-7xl leading-[2]">
        <span className="justify-items-center">
          <span>📐 DESIGN</span>
          {" "}
          <span>⌨️ DEVELOP</span>
          {" "}
          <span>🌎 DEPLOY</span>
          {" "}
          <span>🌱 SCALE</span>
          {" "}
          <span>{text}</span>
          {" "}
          <span>♻️ REPEAT</span>
        </span>
      </span>
    </div>
  )
}
