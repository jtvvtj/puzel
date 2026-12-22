export interface ButtonSizesProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSizes({ buttonText = "Xsmall", className }: ButtonSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <button className="btn btn-xs">{buttonText}</button>
      <button className="btn btn-sm">Small</button>
      <button className="btn">Medium</button>
      <button className="btn btn-lg">Large</button>
      <button className="btn btn-xl">Xlarge</button>
    </div>
  )
}
