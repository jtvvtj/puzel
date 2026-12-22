export interface ButtonAdamgieblSmartMoth68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAdamgieblSmartMoth68({ text = "Send", className }: ButtonAdamgieblSmartMoth68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-adamgiebl-smart-moth-68 " + className : "puzel-uiverse-button-adamgiebl-smart-moth-68"}
      style={{ display: "contents" }}
    >
      <button>
        <div className="svg-wrapper-1">
          <div className="svg-wrapper">
            <svg height="24" width="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M0 0h24v24H0z" fill="none" />
              <path
                d="M1.946 9.315c-.522-.174-.527-.455.01-.634l19.087-6.362c.529-.176.832.12.684.638l-5.454 19.086c-.15.529-.455.547-.679.045L12 14l6-8-8 6-8.054-2.685z"
                fill="currentColor"
              />
            </svg>
          </div>
        </div>
        <span>{text}</span>
      </button>
    </div>
  )
}
