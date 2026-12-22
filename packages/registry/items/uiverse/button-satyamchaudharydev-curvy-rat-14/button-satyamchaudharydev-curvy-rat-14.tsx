export interface ButtonSatyamchaudharydevCurvyRat14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSatyamchaudharydevCurvyRat14({ text = "Join now", className }: ButtonSatyamchaudharydevCurvyRat14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-satyamchaudharydev-curvy-rat-14 " + className : "puzel-uiverse-button-satyamchaudharydev-curvy-rat-14"}
      style={{ display: "contents" }}
    >
      <button>{text}</button>
    </div>
  )
}
