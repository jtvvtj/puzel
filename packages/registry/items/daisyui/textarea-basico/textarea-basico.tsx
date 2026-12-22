export interface TextareaBasicoProps {
  /** Clase CSS */
  className?: string
}

export function TextareaBasico({ className }: TextareaBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea" placeholder="Bio" />
    </div>
  )
}
