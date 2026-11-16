export interface TextareaGhostNoBackgroundProps {
  /** Clase CSS */
  className?: string
}

export function TextareaGhostNoBackground({ className }: TextareaGhostNoBackgroundProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea textarea-ghost" placeholder="Bio" />
    </div>
  )
}
