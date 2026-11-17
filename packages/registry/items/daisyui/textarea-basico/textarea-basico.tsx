export interface TextareaBasicoProps {
  /** Clase CSS */
  className?: string
}

export function TextareaBasico({ className }: TextareaBasicoProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea" placeholder="Bio" />
    </div>
  )
}
