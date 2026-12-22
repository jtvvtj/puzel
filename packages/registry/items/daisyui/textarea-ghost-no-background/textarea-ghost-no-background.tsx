export interface TextareaGhostNoBackgroundProps {
  /** Clase CSS */
  className?: string
}

export function TextareaGhostNoBackground({ className }: TextareaGhostNoBackgroundProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <textarea className="textarea textarea-ghost" placeholder="Bio" />
    </div>
  )
}
