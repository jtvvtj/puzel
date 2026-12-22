export interface ButtonHecktorviegasGreenCow45Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonHecktorviegasGreenCow45({ text = "Join Today", className }: ButtonHecktorviegasGreenCow45Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-hecktorviegas-green-cow-45 " + className : "puzel-uiverse-button-hecktorviegas-green-cow-45"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <span>{text}</span>
        {" "}
        <svg
          className="icon"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
        </svg>
      </button>
    </div>
  )
}
