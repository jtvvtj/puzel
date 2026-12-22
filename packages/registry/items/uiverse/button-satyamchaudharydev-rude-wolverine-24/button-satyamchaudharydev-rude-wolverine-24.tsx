export interface ButtonSatyamchaudharydevRudeWolverine24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSatyamchaudharydevRudeWolverine24({ text = "Apply Now", className }: ButtonSatyamchaudharydevRudeWolverine24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-satyamchaudharydev-rude-wolverine-24 " + className : "puzel-uiverse-button-satyamchaudharydev-rude-wolverine-24"}
      style={{ display: "contents" }}
    >
      <button className="button">
        {text}
        {" "}
        <svg fill="currentColor" viewBox="0 0 24 24" className="icon">
          <path
            clipRule="evenodd"
            d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm4.28 10.28a.75.75 0 000-1.06l-3-3a.75.75 0 10-1.06 1.06l1.72 1.72H8.25a.75.75 0 000 1.5h5.69l-1.72 1.72a.75.75 0 101.06 1.06l3-3z"
            fillRule="evenodd"
          />
        </svg>
      </button>
    </div>
  )
}
