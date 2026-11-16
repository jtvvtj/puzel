export interface TextareaDisabledProps {
  /** Clase CSS */
  className?: string
}

export function TextareaDisabled({ className }: TextareaDisabledProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea" placeholder="Bio" disabled />
    </div>
  )
}
