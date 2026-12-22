export interface JoinCustomBorderRadiusProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function JoinCustomBorderRadius({ buttonText = "Subscribe", className }: JoinCustomBorderRadiusProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <input className="input join-item" placeholder="Email" />
        {" "}
        <button className="btn join-item rounded-r-full">{buttonText}</button>
      </div>
    </div>
  )
}
