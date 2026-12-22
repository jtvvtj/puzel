export interface ButtonSpacious74PlasticBulldog78Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSpacious74PlasticBulldog78({ text = "Send Message", className }: ButtonSpacious74PlasticBulldog78Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-spacious74-plastic-bulldog-78 " + className : "puzel-uiverse-button-spacious74-plastic-bulldog-78"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="inner">
          <div className="roundInner">
            <svg
              className="svg"
              xmlns="http://www.w3.org/2000/svg"
              width="1.3em"
              height="1.3em"
              viewBox="0 0 24 24"
            >
              <path
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="m5 12l-.604-5.437C4.223 5.007 5.825 3.864 7.24 4.535l11.944 5.658c1.525.722 1.525 2.892 0 3.614L7.24 19.466c-1.415.67-3.017-.472-2.844-2.028zm0 0h7"
              />
            </svg>
            {" "}
            {text}
          </div>
        </div>
      </button>
    </div>
  )
}
