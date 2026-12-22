export interface ButtonAsgardopLightShrimp73Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAsgardopLightShrimp73({ text = "Send Message", className }: ButtonAsgardopLightShrimp73Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-asgardop-light-shrimp-73 " + className : "puzel-uiverse-button-asgardop-light-shrimp-73"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            height="24"
            width="24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-6 h-6 text-gray-800 dark:text-white"
          >
            <path
              d="m12 18-7 3 7-18 7 18-7-3Zm0 0v-5"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              stroke="currentColor"
            />
          </svg>
          {" "}
          {text}
        </div>
      </button>
    </div>
  )
}
