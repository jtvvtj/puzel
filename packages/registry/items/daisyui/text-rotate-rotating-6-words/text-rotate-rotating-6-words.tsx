export interface TextRotateRotating6WordsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRotateRotating6Words({ text = "MAINTAIN", className }: TextRotateRotating6WordsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="text-rotate text-7xl">
        <span className="justify-items-center">
          <span>DESIGN</span>
          {" "}
          <span>DEVELOP</span>
          {" "}
          <span>DEPLOY</span>
          {" "}
          <span>SCALE</span>
          {" "}
          <span>{text}</span>
          {" "}
          <span>REPEAT</span>
        </span>
      </span>
    </div>
  )
}
