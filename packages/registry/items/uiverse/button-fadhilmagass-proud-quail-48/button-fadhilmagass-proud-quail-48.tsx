export interface ButtonFadhilmagassProudQuail48Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonFadhilmagassProudQuail48({ text = "Explore Space", className }: ButtonFadhilmagassProudQuail48Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-fadhilmagass-proud-quail-48 " + className : "puzel-uiverse-button-fadhilmagass-proud-quail-48"}
      style={{ display: "contents" }}
    >
      <button className="space-button">
        <span className="space-button-text">{text}</span>
        {" "}
        <svg className="space-button-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path
            fill="currentColor"
            d="M12 0C8.411 0 5.418 2.993 5.418 6.582c0 3.153 2.443 5.792 5.595 6.473v2.526c0 .748.603 1.352 1.352 1.352s1.352-.604 1.352-1.352V13.05c3.152-.68 5.595-3.32 5.595-6.473C18.582 2.993 15.589 0 12 0zm0 9.288a3.706 3.706 0 1 1 0-7.412 3.706 3.706 0 0 1 0 7.412zM7.292 6.582c0-2.129 1.733-3.862 3.862-3.862s3.862 1.733 3.862 3.862c0 2.129-1.733 3.862-3.862 3.862s-3.862-1.733-3.862-3.862z"
          />
        </svg>
      </button>
    </div>
  )
}
