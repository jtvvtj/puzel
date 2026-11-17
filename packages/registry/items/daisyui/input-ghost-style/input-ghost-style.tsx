export interface InputGhostStyleProps {
  /** Clase CSS */
  className?: string
}

export function InputGhostStyle({ className }: InputGhostStyleProps) {
  return (
    <div
      className={className ? "tgh-daisyui " + className : "tgh-daisyui"}
      style={{ display: "contents" }}
    >
      <input type="text" placeholder="Type here" className="input input-ghost" />
    </div>
  )
}
