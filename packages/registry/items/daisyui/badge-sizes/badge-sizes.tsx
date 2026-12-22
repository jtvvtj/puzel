export interface BadgeSizesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function BadgeSizes({ text = "Xsmall", className }: BadgeSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="badge badge-xs">{text}</div>
      <div className="badge badge-sm">Small</div>
      <div className="badge badge-md">Medium</div>
      <div className="badge badge-lg">Large</div>
      <div className="badge badge-xl">Xlarge</div>
    </div>
  )
}
