export interface TextRotateRotating3WordsWithCustomDurationProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRotateRotating3WordsWithCustomDuration({ text = "FAST ▶︎▶︎", className }: TextRotateRotating3WordsWithCustomDurationProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span className="text-rotate text-7xl duration-6000">
        <span className="justify-items-center">
          <span>BLAZING</span>
          {" "}
          <span className="font-bold italic px-2">{text}</span>
        </span>
      </span>
    </div>
  )
}
