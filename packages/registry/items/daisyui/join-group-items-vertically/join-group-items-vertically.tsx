export interface JoinGroupItemsVerticallyProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function JoinGroupItemsVertically({ buttonText = "Button", className }: JoinGroupItemsVerticallyProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join join-vertical">
        <button className="btn join-item">{buttonText}</button>
        {" "}
        <button className="btn join-item">Button</button>
        {" "}
        <button className="btn join-item">Button</button>
      </div>
    </div>
  )
}
