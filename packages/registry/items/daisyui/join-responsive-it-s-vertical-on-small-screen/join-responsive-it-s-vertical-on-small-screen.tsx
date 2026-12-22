export interface JoinResponsiveItSVerticalOnSmallScreenProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function JoinResponsiveItSVerticalOnSmallScreen({ buttonText = "Button", className }: JoinResponsiveItSVerticalOnSmallScreenProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join join-vertical lg:join-horizontal">
        <button className="btn join-item">{buttonText}</button>
        {" "}
        <button className="btn join-item">Button</button>
        {" "}
        <button className="btn join-item">Button</button>
      </div>
    </div>
  )
}
